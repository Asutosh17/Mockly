import "server-only";
import crypto from "crypto";
import { db } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { formatDateTime, inr, siteUrl } from "@/lib/format";
import { trackLabel } from "@/lib/constants";
import { razorpay, paymentsConfigured } from "@/lib/razorpay";
import type { Booking, InterviewerProfile, Profile, Slot } from "@/lib/types";

export type BookingDetails = Booking & {
  slot: Slot;
  student: Profile;
  interviewer: InterviewerProfile & { profile: Profile };
};

export async function getBookingDetails(id: string): Promise<BookingDetails | null> {
  const supabase = db();
  const { data: booking } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!booking) return null;
  const [{ data: slot }, { data: student }, { data: ip }, { data: ipProfile }] = await Promise.all([
    supabase.from("slots").select("*").eq("id", booking.slot_id).single(),
    supabase.from("profiles").select("*").eq("id", booking.student_id).single(),
    supabase.from("interviewer_profiles").select("*").eq("id", booking.interviewer_id).single(),
    supabase.from("profiles").select("*").eq("id", booking.interviewer_id).single(),
  ]);
  return { ...(booking as Booking), slot, student, interviewer: { ...ip, profile: ipProfile } } as BookingDetails;
}

function meetingLinkFor(booking: Booking, interviewer: InterviewerProfile) {
  if (interviewer.meeting_link) return interviewer.meeting_link;
  // Free, no-signup video room unique to this booking.
  const token = crypto.randomBytes(6).toString("hex");
  return `https://meet.jit.si/Mockly-${booking.id.slice(0, 8)}-${token}`;
}

/**
 * Marks a booking as paid and confirmed. Safe to call more than once for the same
 * payment: from the browser after checkout AND from the Razorpay webhook.
 */
export async function confirmBooking(opts: {
  bookingId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
}): Promise<{ ok: boolean; status: string }> {
  const supabase = db();
  const details = await getBookingDetails(opts.bookingId);
  if (!details) return { ok: false, status: "not_found" };

  // Record the payment once (unique on razorpay_payment_id).
  if (opts.razorpayPaymentId) {
    await supabase.from("payments").upsert(
      {
        booking_id: details.id,
        razorpay_order_id: opts.razorpayOrderId ?? details.razorpay_order_id ?? "",
        razorpay_payment_id: opts.razorpayPaymentId,
        amount_inr: details.amount_inr,
      },
      { onConflict: "razorpay_payment_id", ignoreDuplicates: true }
    );
  }

  if (["confirmed", "completed", "refund_pending", "refunded"].includes(details.status)) {
    return { ok: details.status === "confirmed" || details.status === "completed", status: details.status };
  }

  if (details.status === "pending_payment" || details.status === "expired") {
    const meeting_link = meetingLinkFor(details, details.interviewer);
    const { error } = await supabase
      .from("bookings")
      .update({ status: "confirmed", meeting_link, updated_at: new Date().toISOString() })
      .eq("id", details.id)
      .in("status", ["pending_payment", "expired"]);

    if (error) {
      // Unique index hit: the hold expired and someone else took the slot meanwhile.
      await supabase
        .from("bookings")
        .update({ status: "refund_pending", updated_at: new Date().toISOString() })
        .eq("id", details.id);
      await refundBooking(details.id, "Slot was taken while payment was processing");
      return { ok: false, status: "refund_pending" };
    }

    await sendConfirmationEmails({ ...details, meeting_link, status: "confirmed" });
    return { ok: true, status: "confirmed" };
  }

  return { ok: false, status: details.status };
}

async function sendConfirmationEmails(b: BookingDetails) {
  const when = `${formatDateTime(b.slot.starts_at)} IST (${b.slot.duration_min} min)`;
  const studentName = b.student.full_name ?? "there";
  const interviewerName = b.interviewer.profile.full_name ?? "your interviewer";

  await sendEmail({
    to: b.student.email,
    subject: `Your Mockly interview is confirmed: ${formatDateTime(b.slot.starts_at)}`,
    text: [
      `Hi ${studentName},`,
      ``,
      `Your ${trackLabel(b.track)} mock interview with ${interviewerName} is confirmed.`,
      ``,
      `When: ${when}`,
      `Join: ${b.meeting_link}`,
      `Amount paid: ${inr(b.amount_inr)}`,
      ``,
      `Join 5 minutes early from a laptop with a working mic and camera.`,
      `Manage your booking: ${siteUrl()}/dashboard`,
      ``,
      `All the best!`,
      `Team Mockly`,
    ].join("\n"),
  });

  await sendEmail({
    to: b.interviewer.profile.email,
    subject: `New Mockly booking: ${formatDateTime(b.slot.starts_at)}`,
    text: [
      `Hi ${interviewerName},`,
      ``,
      `${studentName} booked a ${trackLabel(b.track)} mock interview with you.`,
      ``,
      `When: ${when}`,
      `Join: ${b.meeting_link}`,
      b.student.college ? `College: ${b.student.college}${b.student.grad_year ? ` (${b.student.grad_year})` : ""}` : "",
      b.notes ? `Their note: ${b.notes}` : "",
      ``,
      `After the session, submit feedback here: ${siteUrl()}/interviewer/sessions/${b.id}`,
    ]
      .filter((l) => l !== "")
      .join("\n"),
  });
}

/** Refunds the captured payment for a booking. Falls back to 'refund_pending' for an admin to handle. */
export async function refundBooking(bookingId: string, reason: string): Promise<boolean> {
  const supabase = db();
  const { data: payment } = await supabase
    .from("payments")
    .select("*")
    .eq("booking_id", bookingId)
    .eq("status", "captured")
    .maybeSingle();

  if (!payment || !paymentsConfigured()) {
    // Nothing captured (free or demo booking), or no keys: nothing to send back automatically.
    if (!payment) {
      await supabase.from("bookings").update({ status: "refunded", updated_at: new Date().toISOString() }).eq("id", bookingId);
      return true;
    }
    return false;
  }

  try {
    const refund = await razorpay().payments.refund(payment.razorpay_payment_id, {
      amount: payment.amount_inr * 100,
      notes: { booking_id: bookingId, reason },
    });
    await supabase.from("payments").update({ status: "refunded", razorpay_refund_id: refund.id }).eq("id", payment.id);
    await supabase.from("bookings").update({ status: "refunded", updated_at: new Date().toISOString() }).eq("id", bookingId);
    return true;
  } catch (err) {
    console.error("[refund] failed", err);
    await supabase.from("payments").update({ status: "refund_failed" }).eq("id", payment.id);
    await supabase.from("bookings").update({ status: "refund_pending", updated_at: new Date().toISOString() }).eq("id", bookingId);
    if (process.env.ADMIN_EMAIL) {
      await sendEmail({
        to: process.env.ADMIN_EMAIL,
        subject: "Mockly: a refund needs your attention",
        text: `Automatic refund failed for booking ${bookingId} (${reason}). Open ${siteUrl()}/admin to handle it.`,
      });
    }
    return false;
  }
}
