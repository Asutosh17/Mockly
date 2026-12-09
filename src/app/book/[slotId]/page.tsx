import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { getFreeSlots } from "@/lib/queries";
import { formatDateTime, inr } from "@/lib/format";
import { CANCEL_CUTOFF_HOURS, HOLD_MINUTES, TRACKS } from "@/lib/constants";
import { Avatar } from "@/components/InterviewerCard";
import { BookingForm } from "./BookingForm";
import type { InterviewerProfile, Slot } from "@/lib/types";

export const metadata: Metadata = { title: "Confirm your booking" };
export const dynamic = "force-dynamic";

export default async function BookPage({ params }: { params: { slotId: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.slotId)) notFound();
  await requireProfile(`/book/${params.slotId}`);

  const supabase = db();
  const { data: slot } = await supabase.from("slots").select("*").eq("id", params.slotId).maybeSingle();
  if (!slot) notFound();
  const [{ data: ip }, { data: p }] = await Promise.all([
    supabase.from("interviewer_profiles").select("*").eq("id", slot.interviewer_id).single(),
    supabase.from("profiles").select("full_name").eq("id", slot.interviewer_id).single(),
  ]);
  const interviewer = ip as InterviewerProfile;
  const name = p?.full_name ?? "Mockly interviewer";

  const free = await getFreeSlots([slot.interviewer_id]);
  const available = interviewer?.status === "approved" && free.some((s) => s.id === slot.id);

  const tracks = TRACKS.filter((t) => interviewer.tracks.includes(t.id)).map((t) => ({ id: t.id, label: t.label }));

  return (
    <div className="container-page flex justify-center py-14">
      <div className="w-full max-w-xl">
        <Link href={`/interviewers/${slot.interviewer_id}`} className="text-sm font-medium text-ink-muted hover:text-ink">
          ← Back to {name}
        </Link>
        <div className="card mt-4 p-6 sm:p-8">
          <h1 className="text-3xl font-bold">Confirm your mock interview</h1>

          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-paper p-4">
            <Avatar name={name} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{name}</div>
              <div className="text-sm text-ink-soft">{formatDateTime((slot as Slot).starts_at)} IST · {slot.duration_min} min</div>
            </div>
            <div className="font-display text-xl font-bold">{interviewer.price_inr === 0 ? "Free" : inr(interviewer.price_inr)}</div>
          </div>

          {available ? (
            <BookingForm slotId={slot.id} tracks={tracks} price={interviewer.price_inr} />
          ) : (
            <div className="mt-6 rounded-xl bg-ember-soft p-5">
              <p className="font-semibold text-ember-dark">This slot is no longer available.</p>
              <Link href={`/interviewers/${slot.interviewer_id}`} className="btn-dark btn-sm mt-3">Pick another time</Link>
            </div>
          )}

          <p className="mt-6 text-xs leading-relaxed text-ink-muted">
            We hold this slot for {HOLD_MINUTES} minutes while you pay. Cancel up to {CANCEL_CUTOFF_HOURS} hours before the start for a
            full refund. See our <Link href="/refund-policy" className="underline">refund policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
