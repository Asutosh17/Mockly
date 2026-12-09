import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { interviewerShare } from "@/lib/queries";
import { markRefunded, recordPayout, retryRefund, setInterviewerStatus } from "@/app/actions/admin";
import { trackLabel } from "@/lib/constants";
import { formatDateTime, inr } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import type { Booking, InterviewerProfile, Profile, Slot } from "@/lib/types";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: { status?: string } }) {
  await requireRole(["admin"], "/admin");
  const supabase = db();

  const statusFilter = searchParams.status;
  let bookingsQuery = supabase.from("bookings").select("*").order("created_at", { ascending: false }).limit(100);
  if (statusFilter) bookingsQuery = bookingsQuery.eq("status", statusFilter);
  else bookingsQuery = bookingsQuery.neq("status", "expired");

  const [{ data: ips }, { data: profiles }, { data: bookings }, { data: completed }, { data: payouts }, { count: studentCount }] = await Promise.all([
    supabase.from("interviewer_profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("profiles").select("*"),
    bookingsQuery,
    supabase.from("bookings").select("interviewer_id, amount_inr").eq("status", "completed"),
    supabase.from("payouts").select("interviewer_id, amount_inr"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
  ]);

  const people = new Map(((profiles ?? []) as Profile[]).map((p) => [p.id, p]));
  const list = (bookings ?? []) as Booking[];
  const { data: slots } = list.length
    ? await supabase.from("slots").select("*").in("id", list.map((b) => b.slot_id))
    : { data: [] as Slot[] };
  const slotMap = new Map(((slots ?? []) as Slot[]).map((s) => [s.id, s]));

  const interviewers = (ips ?? []) as InterviewerProfile[];
  const pending = interviewers.filter((i) => i.status === "pending");
  const refunds = list.filter((b) => b.status === "refund_pending");

  const revenue = (completed ?? []).reduce((s, b) => s + b.amount_inr, 0);
  const earnings = interviewers.map((i) => {
    const earned = (completed ?? []).filter((b) => b.interviewer_id === i.id).reduce((s, b) => s + interviewerShare(b.amount_inr), 0);
    const paid = (payouts ?? []).filter((p) => p.interviewer_id === i.id).reduce((s, p) => s + p.amount_inr, 0);
    return { i, earned, paid, due: Math.max(0, earned - paid) };
  });
  const platformCut = revenue - earnings.reduce((s, e) => s + e.earned, 0);

  return (
    <div className="container-page py-14">
      <h1 className="text-4xl font-bold">Admin</h1>

      <dl className="mt-8 grid gap-3 sm:grid-cols-4">
        {[
          ["Students", String(studentCount ?? 0)],
          ["Approved interviewers", String(interviewers.filter((i) => i.status === "approved").length)],
          ["Completed revenue", inr(revenue)],
          ["Mockly's share", inr(platformCut)],
        ].map(([k, v]) => (
          <div key={k} className="card p-5">
            <dt className="text-sm text-ink-muted">{k}</dt>
            <dd className="font-display text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      {/* Applications */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">Interviewer applications ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="mt-3 text-ink-muted">No pending applications.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {pending.map((i) => {
              const p = people.get(i.id);
              return (
                <li key={i.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0 max-w-2xl">
                    <div className="font-semibold">{p?.full_name} <span className="font-normal text-ink-muted">· {p?.email} · {p?.phone}</span></div>
                    <div className="text-sm">{i.headline}{i.company ? ` · ${i.company}` : ""} · {i.years_exp} yrs · {inr(i.price_inr)}</div>
                    <div className="mt-1 text-sm text-ink-soft">{i.tracks.map(trackLabel).join(", ")}</div>
                    {i.bio && <p className="mt-2 text-sm text-ink-soft">{i.bio}</p>}
                    {i.linkedin_url && <a href={i.linkedin_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-semibold text-brand">LinkedIn ↗</a>}
                  </div>
                  <div className="flex gap-2">
                    <StatusForm id={i.id} status="approved" label="Approve" className="btn-primary btn-sm" />
                    <StatusForm id={i.id} status="rejected" label="Reject" className="btn-danger btn-sm" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Refunds */}
      {refunds.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Refunds needing attention ({refunds.length})</h2>
          <ul className="mt-4 grid gap-3">
            {refunds.map((b) => (
              <li key={b.id} className="card flex flex-wrap items-center justify-between gap-4 border-amber-300 p-5">
                <span>{people.get(b.student_id)?.full_name} · {inr(b.amount_inr)} · order {b.razorpay_order_id ?? "-"}</span>
                <div className="flex gap-2">
                  <form action={retryRefund}><input type="hidden" name="bookingId" value={b.id} /><button className="btn-dark btn-sm">Retry Razorpay refund</button></form>
                  <form action={markRefunded}><input type="hidden" name="bookingId" value={b.id} /><button className="btn-outline btn-sm">Mark refunded manually</button></form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Interviewers & payouts */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">Interviewers &amp; payouts</h2>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-ink-muted">
              <tr>
                <th className="p-4 font-medium">Interviewer</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Earned</th>
                <th className="p-4 font-medium">Paid</th>
                <th className="p-4 font-medium">Due</th>
                <th className="p-4 font-medium">Record payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {earnings.filter((e) => e.i.status !== "pending").map(({ i, earned, paid, due }) => (
                <tr key={i.id}>
                  <td className="p-4">
                    <div className="font-semibold">{people.get(i.id)?.full_name}</div>
                    <div className="text-ink-muted">{people.get(i.id)?.email}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col items-start gap-2">
                      <span className="capitalize">{i.status}</span>
                      {i.status === "approved" ? (
                        <StatusForm id={i.id} status="paused" label="Pause" className="text-xs font-semibold text-red-700 hover:underline" />
                      ) : (
                        <StatusForm id={i.id} status="approved" label="Re-activate" className="text-xs font-semibold text-brand hover:underline" />
                      )}
                    </div>
                  </td>
                  <td className="p-4">{inr(earned)}</td>
                  <td className="p-4">{inr(paid)}</td>
                  <td className="p-4 font-semibold">{inr(due)}</td>
                  <td className="p-4">
                    <form action={recordPayout} className="flex gap-2">
                      <input type="hidden" name="interviewer_id" value={i.id} />
                      <label className="sr-only" htmlFor={`amt-${i.id}`}>Amount</label>
                      <input id={`amt-${i.id}`} name="amount_inr" type="number" min={1} defaultValue={due || ""} className="input w-24 px-3 py-2" required />
                      <label className="sr-only" htmlFor={`ref-${i.id}`}>UPI reference</label>
                      <input id={`ref-${i.id}`} name="reference" placeholder="UPI ref" className="input w-28 px-3 py-2" />
                      <button className="btn-dark btn-sm">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bookings */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Recent bookings</h2>
          <nav className="flex flex-wrap gap-2 text-sm">
            {["", "confirmed", "completed", "pending_payment", "no_show", "refunded", "expired"].map((s) => (
              <Link key={s} href={s ? `/admin?status=${s}` : "/admin"} className={`rounded-full px-3 py-1.5 ${statusFilter === s || (!statusFilter && !s) ? "bg-ink text-white" : "border border-line bg-white"}`}>
                {s ? s.replace("_", " ") : "All"}
              </Link>
            ))}
          </nav>
        </div>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-ink-muted">
              <tr>
                <th className="p-4 font-medium">When</th>
                <th className="p-4 font-medium">Student</th>
                <th className="p-4 font-medium">Interviewer</th>
                <th className="p-4 font-medium">Round</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((b) => {
                const slot = slotMap.get(b.slot_id);
                return (
                  <tr key={b.id}>
                    <td className="p-4">{slot ? formatDateTime(slot.starts_at) : "-"}</td>
                    <td className="p-4">{people.get(b.student_id)?.full_name}</td>
                    <td className="p-4">{people.get(b.interviewer_id)?.full_name}</td>
                    <td className="p-4">{trackLabel(b.track)}</td>
                    <td className="p-4">{inr(b.amount_inr)}</td>
                    <td className="p-4"><Link href={`/dashboard/bookings/${b.id}`}><StatusBadge status={b.status} /></Link></td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-ink-muted">No bookings.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatusForm({ id, status, label, className }: { id: string; status: string; label: string; className: string }) {
  return (
    <form action={setInterviewerStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={className}>{label}</button>
    </form>
  );
}
