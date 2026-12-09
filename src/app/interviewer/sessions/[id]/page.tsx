import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { getBookingDetails } from "@/lib/bookings";
import { markNoShow } from "@/app/actions/interviewer";
import { trackLabel } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmitButton } from "@/components/SubmitButton";
import { FeedbackForm } from "./FeedbackForm";
import type { FeedbackReport } from "@/lib/types";

export const metadata: Metadata = { title: "Session" };
export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const profile = await requireProfile(`/interviewer/sessions/${params.id}`);
  const b = await getBookingDetails(params.id);
  if (!b || (b.interviewer_id !== profile.id && profile.role !== "admin")) notFound();

  const { data: report } = await db().from("feedback_reports").select("*").eq("booking_id", b.id).maybeSingle();
  const startMs = new Date(b.slot.starts_at).getTime();
  const started = Date.now() >= startMs;
  const canNoShow = b.status === "confirmed" && Date.now() >= startMs + 10 * 60 * 1000 && !report;

  return (
    <div className="container-page flex justify-center py-14">
      <div className="w-full max-w-2xl">
        <Link href="/interviewer" className="text-sm font-medium text-ink-muted hover:text-ink">← Interviewer dashboard</Link>
        <div className="card mt-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{b.student.full_name}</h1>
              <p className="text-ink-soft">
                {trackLabel(b.track)} · {formatDateTime(b.slot.starts_at)} IST · {b.slot.duration_min} min
              </p>
            </div>
            <StatusBadge status={b.status} />
          </div>
          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-paper p-4">
              <dt className="text-ink-muted">College</dt>
              <dd className="font-semibold">{b.student.college ?? "Not given"}{b.student.grad_year ? ` · ${b.student.grad_year}` : ""}</dd>
            </div>
            <div className="rounded-xl bg-paper p-4">
              <dt className="text-ink-muted">Their note</dt>
              <dd className="font-semibold">{b.notes || "None"}</dd>
            </div>
          </dl>
          {b.status === "confirmed" && b.meeting_link && (
            <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">Join call ↗</a>
          )}
          {canNoShow && (
            <form action={markNoShow} className="mt-6 border-t border-line pt-6">
              <input type="hidden" name="bookingId" value={b.id} />
              <p className="mb-3 text-sm text-ink-soft">Student didn&apos;t join?</p>
              <SubmitButton className="btn-danger btn-sm" pendingText="Saving…">Mark as no-show</SubmitButton>
            </form>
          )}
        </div>

        {(b.status === "confirmed" || b.status === "completed") && (
          <div className="card mt-6 p-6 sm:p-8">
            <h2 className="text-2xl font-bold">{report ? "Feedback report" : "Write the feedback report"}</h2>
            {started ? (
              <div className="mt-6">
                <FeedbackForm bookingId={b.id} report={(report as FeedbackReport) ?? null} />
              </div>
            ) : (
              <p className="mt-3 text-ink-soft">The form opens when the session starts.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
