import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile, getInterviewerProfile } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { deleteSlot, updateInterviewerProfile } from "@/app/actions/interviewer";
import { interviewerShare } from "@/lib/queries";
import { trackLabel } from "@/lib/constants";
import { formatDateTime, formatTime, groupByDay, inr } from "@/lib/format";
import { InterviewerProfileForm } from "@/components/InterviewerProfileForm";
import { StatusBadge } from "@/components/StatusBadge";
import { AddSlotForm } from "./AddSlotForm";
import type { Booking, Slot } from "@/lib/types";

export const metadata: Metadata = { title: "Interviewer dashboard" };
export const dynamic = "force-dynamic";

export default async function InterviewerDashboard() {
  const profile = await requireProfile("/interviewer");
  const ip = await getInterviewerProfile(profile.id);
  if (!ip) redirect("/become-an-interviewer");

  if (ip.status !== "approved") {
    return (
      <div className="container-page flex justify-center py-16">
        <div className="card w-full max-w-xl p-8">
          <StatusBadge status={ip.status} />
          <h1 className="mt-4 text-3xl font-bold">
            {ip.status === "pending" && "Thanks! Your application is in review."}
            {ip.status === "rejected" && "Your application wasn't approved this time."}
            {ip.status === "paused" && "Your interviewer profile is paused."}
          </h1>
          <p className="mt-3 text-ink-soft">
            {ip.status === "pending"
              ? "We'll email you as soon as you're approved. Then you can add your available slots here."
              : "If you think this is a mistake, please get in touch."}
          </p>
          <Link href="/contact" className="btn-outline btn-sm mt-6">Contact us</Link>
        </div>
      </div>
    );
  }

  const supabase = db();
  const nowIso = new Date().toISOString();
  const [{ data: slots }, { data: bookings }, { data: payouts }] = await Promise.all([
    supabase.from("slots").select("*").eq("interviewer_id", ip.id).gte("starts_at", nowIso).order("starts_at"),
    supabase.from("bookings").select("*").eq("interviewer_id", ip.id).in("status", ["confirmed", "completed", "no_show"]).order("created_at", { ascending: false }),
    supabase.from("payouts").select("amount_inr").eq("interviewer_id", ip.id),
  ]);

  const allBookings = (bookings ?? []) as Booking[];
  const bookingSlotIds = allBookings.map((b) => b.slot_id);
  const studentIds = Array.from(new Set(allBookings.map((b) => b.student_id)));
  const [{ data: bSlots }, { data: students }] = await Promise.all([
    bookingSlotIds.length ? supabase.from("slots").select("*").in("id", bookingSlotIds) : Promise.resolve({ data: [] as Slot[] }),
    studentIds.length ? supabase.from("profiles").select("id, full_name").in("id", studentIds) : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
  ]);

  const sessions = allBookings
    .map((b) => ({
      ...b,
      slot: (bSlots ?? []).find((s) => s.id === b.slot_id) as Slot,
      student_name: students?.find((s) => s.id === b.student_id)?.full_name ?? "Student",
    }))
    .filter((s) => s.slot)
    .sort((a, b) => a.slot.starts_at.localeCompare(b.slot.starts_at));

  const now = Date.now();
  const upcoming = sessions.filter((s) => s.status === "confirmed" && new Date(s.slot.starts_at).getTime() + s.slot.duration_min * 60000 > now);
  const needsFeedback = sessions.filter((s) => s.status === "confirmed" && new Date(s.slot.starts_at).getTime() + s.slot.duration_min * 60000 <= now);
  const bookedSlotIds = new Set(sessions.map((s) => s.slot_id));

  const earned = sessions.filter((s) => s.status === "completed").reduce((sum, s) => sum + interviewerShare(s.amount_inr), 0);
  const paid = (payouts ?? []).reduce((sum, p) => sum + p.amount_inr, 0);

  return (
    <div className="container-page py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Interviewer dashboard</h1>
          <p className="mt-2 text-ink-soft">Manage your slots, sessions and feedback.</p>
        </div>
        <Link href={`/interviewers/${ip.id}`} className="btn-outline btn-sm">View public profile</Link>
      </div>

      <dl className="mt-8 grid gap-3 sm:grid-cols-4">
        {[
          ["Upcoming sessions", String(upcoming.length)],
          ["Feedback due", String(needsFeedback.length)],
          ["Earned", inr(earned)],
          ["Due to you", inr(Math.max(0, earned - paid))],
        ].map(([k, v]) => (
          <div key={k} className="card p-5">
            <dt className="text-sm text-ink-muted">{k}</dt>
            <dd className="font-display text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      {needsFeedback.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Write feedback</h2>
          <ul className="mt-4 grid gap-3">
            {needsFeedback.map((s) => (
              <li key={s.id}>
                <Link href={`/interviewer/sessions/${s.id}`} className="card flex flex-wrap items-center justify-between gap-3 border-ember/40 bg-ember-soft p-5 hover:border-ember">
                  <span><span className="font-semibold">{s.student_name}</span> · {trackLabel(s.track)} · {formatDateTime(s.slot.starts_at)}</span>
                  <span className="text-sm font-semibold text-ember-dark">Write report →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold">Upcoming sessions</h2>
          {upcoming.length === 0 ? (
            <p className="card mt-4 p-6 text-ink-soft">No sessions booked yet. Add slots so students can book you.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <Link href={`/interviewer/sessions/${s.id}`} className="card flex items-center justify-between gap-3 p-5 hover:border-ink">
                    <div>
                      <div className="font-semibold">{s.student_name}</div>
                      <div className="text-sm text-ink-soft">{trackLabel(s.track)} · {formatDateTime(s.slot.starts_at)}</div>
                    </div>
                    <StatusBadge status={s.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold">Your available slots</h2>
          <div className="card mt-4 p-5">
            <AddSlotForm />
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {groupByDay((slots ?? []) as Slot[]).map(([day, daySlots]) => (
              <div key={day}>
                <h3 className="text-sm font-semibold text-ink-muted">{day}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {daySlots.map((s) => (
                    <li key={s.id} className="flex items-center gap-1 rounded-xl border border-line bg-white py-1.5 pl-3.5 pr-1.5 text-sm">
                      <span className="font-semibold">{formatTime(s.starts_at)}</span>
                      <span className="text-ink-muted">· {s.duration_min}m</span>
                      {bookedSlotIds.has(s.id) ? (
                        <span className="ml-1 rounded-lg bg-brand-soft px-2 py-1 text-xs font-semibold text-brand-dark">Booked</span>
                      ) : (
                        <form action={deleteSlot}>
                          <input type="hidden" name="slotId" value={s.id} />
                          <button type="submit" aria-label={`Remove slot at ${formatTime(s.starts_at)}`} className="rounded-lg px-2 py-1 text-ink-muted hover:bg-red-50 hover:text-red-700">
                            ✕
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-12">
        <details className="card p-6">
          <summary className="cursor-pointer text-xl font-semibold">Edit your profile</summary>
          <div className="mt-6">
            <InterviewerProfileForm action={updateInterviewerProfile} initial={ip} submitLabel="Save profile" />
          </div>
        </details>
      </section>
    </div>
  );
}
