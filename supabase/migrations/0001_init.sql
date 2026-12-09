-- Mockly database schema
-- Run this once in Supabase: Dashboard → SQL Editor → paste → Run.
--
-- Security model: Row Level Security is ON for every table and no policies are
-- added, so the public (anon) key can read or write nothing directly. All data
-- access goes through the Next.js server, which checks the logged-in user and
-- their role before using the service-role key.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  phone       text,
  college     text,
  grad_year   int,
  role        text not null default 'student'
              check (role in ('student', 'interviewer', 'admin')),
  created_at  timestamptz not null default now()
);

-- Create a profile row automatically for every new sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Interviewers
-- ---------------------------------------------------------------------------
create table public.interviewer_profiles (
  id            uuid primary key references public.profiles (id) on delete cascade,
  headline      text not null,                 -- e.g. "SDE-2 at a product company"
  bio           text not null default '',
  company       text,
  years_exp     int not null default 0,
  tracks        text[] not null default '{}',  -- see src/lib/constants.ts
  price_inr     int not null check (price_inr >= 0),
  meeting_link  text,                          -- optional personal Meet/Zoom link
  linkedin_url  text,
  status        text not null default 'pending'
                check (status in ('pending', 'approved', 'rejected', 'paused')),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Availability slots
-- ---------------------------------------------------------------------------
create table public.slots (
  id              uuid primary key default gen_random_uuid(),
  interviewer_id  uuid not null references public.interviewer_profiles (id) on delete cascade,
  starts_at       timestamptz not null,
  duration_min    int not null default 45 check (duration_min between 15 and 180),
  created_at      timestamptz not null default now(),
  unique (interviewer_id, starts_at)
);
create index slots_upcoming_idx on public.slots (interviewer_id, starts_at);

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------
-- pending_payment → confirmed → completed
--                 ↘ expired (hold ran out)    confirmed → cancelled / no_show
-- refund_pending: paid but needs a refund (cancelled, or paid after the slot was taken)
create table public.bookings (
  id                 uuid primary key default gen_random_uuid(),
  slot_id            uuid not null references public.slots (id) on delete restrict,
  student_id         uuid not null references public.profiles (id) on delete cascade,
  interviewer_id     uuid not null references public.interviewer_profiles (id) on delete cascade,
  track              text not null,
  notes              text not null default '',
  status             text not null default 'pending_payment'
                     check (status in ('pending_payment', 'confirmed', 'completed', 'cancelled',
                                       'no_show', 'expired', 'refund_pending', 'refunded')),
  amount_inr         int not null,
  hold_expires_at    timestamptz not null,
  meeting_link       text,
  razorpay_order_id  text unique,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index bookings_student_idx on public.bookings (student_id, created_at desc);
create index bookings_interviewer_idx on public.bookings (interviewer_id, created_at desc);

-- At most ONE active booking per slot. This is what makes double-booking impossible.
create unique index bookings_one_active_per_slot
  on public.bookings (slot_id)
  where status in ('pending_payment', 'confirmed', 'completed', 'no_show');

-- Atomically hold a slot for a student. Expired holds are released first.
create or replace function public.hold_slot(
  p_slot_id uuid, p_student_id uuid, p_track text, p_notes text, p_hold_minutes int default 10
) returns public.bookings
language plpgsql
security definer set search_path = public
as $$
declare
  v_slot   public.slots;
  v_ip     public.interviewer_profiles;
  v_row    public.bookings;
begin
  select * into v_slot from public.slots where id = p_slot_id for update;
  if not found then raise exception 'SLOT_NOT_FOUND'; end if;
  if v_slot.starts_at < now() + interval '1 hour' then raise exception 'SLOT_TOO_SOON'; end if;
  if v_slot.interviewer_id = p_student_id then raise exception 'OWN_SLOT'; end if;

  select * into v_ip from public.interviewer_profiles where id = v_slot.interviewer_id;
  if v_ip.status <> 'approved' then raise exception 'INTERVIEWER_UNAVAILABLE'; end if;

  -- Release this slot's hold if it has run out.
  update public.bookings
     set status = 'expired', updated_at = now()
   where slot_id = p_slot_id and status = 'pending_payment' and hold_expires_at < now();

  -- Let the same student retry payment on their own live hold.
  select * into v_row from public.bookings
   where slot_id = p_slot_id and student_id = p_student_id and status = 'pending_payment';
  if found then
    update public.bookings
       set track = p_track, notes = coalesce(p_notes, ''),
           hold_expires_at = now() + make_interval(mins => p_hold_minutes), updated_at = now()
     where id = v_row.id
     returning * into v_row;
    return v_row;
  end if;

  begin
    insert into public.bookings (slot_id, student_id, interviewer_id, track, notes, amount_inr, hold_expires_at)
    values (p_slot_id, p_student_id, v_slot.interviewer_id, p_track, coalesce(p_notes, ''),
            v_ip.price_inr, now() + make_interval(mins => p_hold_minutes))
    returning * into v_row;
  exception when unique_violation then
    raise exception 'SLOT_TAKEN';
  end;
  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Payments (one row per Razorpay payment we have seen)
-- ---------------------------------------------------------------------------
create table public.payments (
  id                   uuid primary key default gen_random_uuid(),
  booking_id           uuid not null references public.bookings (id) on delete cascade,
  razorpay_order_id    text not null,
  razorpay_payment_id  text not null unique,
  amount_inr           int not null,
  status               text not null default 'captured'
                       check (status in ('captured', 'refunded', 'refund_failed')),
  razorpay_refund_id   text,
  created_at           timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Feedback reports (written by the interviewer after the session)
-- ---------------------------------------------------------------------------
create table public.feedback_reports (
  id                uuid primary key default gen_random_uuid(),
  booking_id        uuid not null unique references public.bookings (id) on delete cascade,
  interviewer_id    uuid not null references public.interviewer_profiles (id) on delete cascade,
  student_id        uuid not null references public.profiles (id) on delete cascade,
  problem_solving   int not null check (problem_solving between 1 and 10),
  communication     int not null check (communication between 1 and 10),
  code_quality      int not null check (code_quality between 1 and 10),
  cs_fundamentals   int not null check (cs_fundamentals between 1 and 10),
  overall           numeric(3,1) not null,
  verdict           text not null check (verdict in ('strong_hire', 'hire', 'lean_no', 'no_hire')),
  strengths         text not null,
  improvements      text not null,
  action_plan       text not null,
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Payouts to interviewers (recorded by an admin after paying them)
-- ---------------------------------------------------------------------------
create table public.payouts (
  id              uuid primary key default gen_random_uuid(),
  interviewer_id  uuid not null references public.interviewer_profiles (id) on delete cascade,
  amount_inr      int not null check (amount_inr > 0),
  reference       text,            -- UPI ref / bank transfer id
  paid_at         timestamptz not null default now(),
  created_by      uuid references public.profiles (id)
);

-- ---------------------------------------------------------------------------
-- Lock everything down: RLS on, no policies → anon/auth keys get nothing.
-- ---------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.interviewer_profiles enable row level security;
alter table public.slots                enable row level security;
alter table public.bookings             enable row level security;
alter table public.payments             enable row level security;
alter table public.feedback_reports     enable row level security;
alter table public.payouts              enable row level security;

revoke execute on function public.hold_slot(uuid, uuid, text, text, int) from public, anon, authenticated;
