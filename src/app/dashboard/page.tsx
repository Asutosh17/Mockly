import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { trackLabel } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import type { Booking, Slot } from "@/lib/types";

export const metadata: Metadata = { title: "My interviews" };
export const dynamic = "force-dynamic";

type Row = Booking & { slot: Slot; interviewer_name: string; has_report: boolean };

export default async function DashboardPage() {
  const profile = await requireProfile("/dashboard");
  const supabase = db();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .eq("student_id", profile.id)
    .neq("status", "expired")
    .order("created_at", { ascending: false });

  const list = (bookings ?? []) as Booking[];
  const slotIds = list.map((b) => b.slot_id);
  const ivIds = Array.from(new Set(list.map((b) => b.interviewer_id)));
  const [{ data: slots }, { data: names }, { data: reports }] = await Promise.all([
    slotIds.length ? supabase.from("slots").select("*").in("id", slotIds) : Promise.resolve({ data: [] as Slot[] }),
    ivIds.length ? supabase.from("profiles").select("id, full_name").in("id", ivIds) : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
    list.length ? supabase.from("feedback_reports").select("booking_id").in("booking_id", list.map((b) => b.id)) : Promise.resolve({ data: [] as { booking_id: string }[] }),
  ]);

  const rows: Row[] = list
    .map((b) => ({
      ...b,
      slot: (slots ?? []).find((s) => s.id === b.slot_id) as Slot,
      interviewer_name: names?.find((n) => n.id === b.interviewer_id)?.full_name ?? "Interviewer",
      has_report: Boolean(reports?.some((r) => r.booking_id === b.id)),
    }))
    .filter((r) => r.slot);

  const now = Date.now();
  const upcoming = rows
    .filter((r) => ["confirmed", "pending_payment"].includes(r.status) && new Date(r.slot.starts_at).getTime() + r.slot.duration_min * 60000 > now)
    .sort((a, b) => a.slot.starts_at.localeCompare(b.slot.starts_at));
  const past = rows.filter((r) => !upcoming.includes(r));

  return (
    <div className="container-page py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Hi {profile.full_name?.split(" ")[0]}</h1>
          <p className="mt-2 text-ink-soft">Your mock interviews and feedback reports.</p>
        </div>
        <Link href="/interviewers" className="btn-primary">Book a new mock</Link>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Upcoming</h2>
        {upcoming.length === 0 ? (
          <div className="card mt-4 p-8 text-center text-ink-soft">
            No upcoming interviews. <Link href="/interviewers" className="font-semibold text-brand hover:underline">Find an interviewer</Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {upcoming.map((r) => (
              <BookingRow key={r.id} row={r} />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Past</h2>
          <ul className="mt-4 grid gap-3">
            {past.map((r) => (
              <BookingRow key={r.id} row={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BookingRow({ row }: { row: Row }) {
  return (
    <li>
      <Link href={`/dashboard/bookings/${row.id}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:border-ink">
        <div>
          <div className="font-semibold">{trackLabel(row.track)} with {row.interviewer_name}</div>
          <div className="text-sm text-ink-soft">{formatDateTime(row.slot.starts_at)} IST · {row.slot.duration_min} min</div>
        </div>
        <div className="flex items-center gap-3">
          {row.has_report && <span className="chip">Report ready</span>}
          <StatusBadge status={row.status} />
        </div>
      </Link>
    </li>
  );
}
