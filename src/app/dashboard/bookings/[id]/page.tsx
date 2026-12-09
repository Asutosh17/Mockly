import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { getBookingDetails } from "@/lib/bookings";
import { cancelBooking } from "@/app/actions/booking";
import { CANCEL_CUTOFF_HOURS, trackLabel } from "@/lib/constants";
import { formatDateTime, inr } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { ReportView } from "@/components/ReportView";
import { Avatar } from "@/components/InterviewerCard";
import { SubmitButton } from "@/components/SubmitButton";
import { FormSuccess } from "@/components/FormMessage";
import type { FeedbackReport } from "@/lib/types";

export const metadata: Metadata = { title: "Interview details" };
export const dynamic = "force-dynamic";

export default async function BookingPage({ params, searchParams }: { params: { id: string }; searchParams: { booked?: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const profile = await requireProfile(`/dashboard/bookings/${params.id}`);
  const b = await getBookingDetails(params.id);
  if (!b || (b.student_id !== profile.id && profile.role !== "admin")) notFound();

  const { data: report } = await db().from("feedback_reports").select("*").eq("booking_id", b.id).maybeSingle();

  const start = new Date(b.slot.starts_at).getTime();
  const hoursLeft = (start - Date.now()) / 36e5;
  const canJoin = b.status === "confirmed" && hoursLeft < 0.25 && hoursLeft > -(b.slot.duration_min / 60);
  const canCancel = b.status === "confirmed" && hoursLeft >= CANCEL_CUTOFF_HOURS;

  return (
    <div className="container-page flex justify-center py-14">
      <div className="w-full max-w-2xl">
        <Link href="/dashboard" className="text-sm font-medium text-ink-muted hover:text-ink">← My interviews</Link>

        {searchParams.booked && b.status === "confirmed" && (
          <div className="mt-4">
            <FormSuccess message="You're booked! We've emailed you the details and the video link." />
          </div>
        )}

        <div className="card mt-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={b.interviewer.profile.full_name} />
              <div>
                <h1 className="text-2xl font-bold">{trackLabel(b.track)} mock</h1>
                <p className="text-ink-soft">with {b.interviewer.profile.full_name} · {b.interviewer.headline}</p>
              </div>
            </div>
            <StatusBadge status={b.status} />
          </div>

          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-paper p-4">
              <dt className="text-sm text-ink-muted">When (IST)</dt>
              <dd className="font-semibold">{formatDateTime(b.slot.starts_at)}</dd>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <dt className="text-sm text-ink-muted">Length</dt>
              <dd className="font-semibold">{b.slot.duration_min} minutes</dd>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <dt className="text-sm text-ink-muted">Paid</dt>
              <dd className="font-semibold">{b.amount_inr === 0 ? "Free" : inr(b.amount_inr)}</dd>
            </div>
          </dl>

          {b.status === "confirmed" && b.meeting_link && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/30 bg-brand-soft p-5">
              <div>
                <div className="font-semibold text-brand-dark">Video call link</div>
                <div className="text-sm text-brand-dark/80">
                  {canJoin ? "Your interview is starting. Join now." : "The button works anytime; join 5 minutes early."}
                </div>
              </div>
              <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" className="btn-primary">Join call ↗</a>
            </div>
          )}

          {b.status === "pending_payment" && (
            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              We haven&apos;t received your payment yet. If money was deducted, this page updates automatically within a few minutes.
              Otherwise, <Link href={`/book/${b.slot_id}`} className="font-semibold underline">try paying again</Link>.
            </p>
          )}

          {(b.status === "refund_pending" || b.status === "refunded") && b.amount_inr > 0 && (
            <p className="mt-6 rounded-xl bg-paper p-4 text-sm text-ink-soft">
              {b.status === "refunded"
                ? "Your refund has been issued. It usually reaches your account in 5–7 working days."
                : "Your refund is being processed. It usually reaches your account in 5–7 working days."}
            </p>
          )}

          {canCancel && (
            <form action={cancelBooking} className="mt-6 border-t border-line pt-6">
              <input type="hidden" name="bookingId" value={b.id} />
              <p className="mb-3 text-sm text-ink-soft">Can&apos;t make it? Cancel now for a full refund.</p>
              <SubmitButton className="btn-danger btn-sm" pendingText="Cancelling…">Cancel and refund</SubmitButton>
            </form>
          )}
          {b.status === "confirmed" && !canCancel && hoursLeft > 0 && (
            <p className="mt-6 border-t border-line pt-6 text-sm text-ink-muted">
              It&apos;s less than {CANCEL_CUTOFF_HOURS} hours to your interview, so it can no longer be cancelled online. If something
              urgent comes up, <Link href="/contact" className="underline">contact us</Link>.
            </p>
          )}
        </div>

        {report ? (
          <div className="card mt-6 p-6 sm:p-8">
            <ReportView report={report as FeedbackReport} />
          </div>
        ) : (
          b.status === "completed" && (
            <p className="card mt-6 p-6 text-ink-soft">Your interviewer is writing your report. We&apos;ll email you when it&apos;s ready.</p>
          )
        )}
        {b.status === "confirmed" && hoursLeft < 0 && !report && (
          <p className="card mt-6 p-6 text-ink-soft">Your report will appear here once your interviewer submits it.</p>
        )}
      </div>
    </div>
  );
}
