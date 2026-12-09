"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
import { confirmBooking, getBookingDetails, refundBooking } from "@/lib/bookings";
import { demoPayments, paymentsConfigured, razorpay, verifyCheckoutSignature } from "@/lib/razorpay";
import { CANCEL_CUTOFF_HOURS, HOLD_MINUTES, TRACKS } from "@/lib/constants";
import { sendEmail } from "@/lib/email";
import { formatDateTime } from "@/lib/format";

export type StartBookingResult =
  | { error: string }
  | { confirmed: true; bookingId: string }
  | {
      checkout: {
        bookingId: string;
        orderId: string;
        amountPaise: number;
        keyId: string;
        name: string;
        email: string;
        phone: string;
        description: string;
      };
    };

const startSchema = z.object({
  slotId: z.string().uuid(),
  track: z.enum(TRACKS.map((t) => t.id) as [string, ...string[]]),
  notes: z.string().max(500).optional().default(""),
});

const HOLD_ERRORS: Record<string, string> = {
  SLOT_TAKEN: "Someone just booked this slot. Please pick another time.",
  SLOT_TOO_SOON: "This slot starts too soon to book. Please pick a later time.",
  SLOT_NOT_FOUND: "This slot no longer exists.",
  OWN_SLOT: "You can't book your own slot.",
  INTERVIEWER_UNAVAILABLE: "This interviewer isn't taking bookings right now.",
};

export async function startBooking(input: { slotId: string; track: string; notes?: string }): Promise<StartBookingResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Please log in again." };
  if (!profile.full_name || !profile.phone) return { error: "Please complete your profile first." };

  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { error: "Please choose a round." };

  const supabase = db();
  const { data: booking, error } = await supabase.rpc("hold_slot", {
    p_slot_id: parsed.data.slotId,
    p_student_id: profile.id,
    p_track: parsed.data.track,
    p_notes: parsed.data.notes,
    p_hold_minutes: HOLD_MINUTES,
  });
  if (error || !booking) {
    const code = Object.keys(HOLD_ERRORS).find((k) => error?.message?.includes(k));
    return { error: code ? HOLD_ERRORS[code] : "Could not reserve this slot. Please try again." };
  }

  // Free sessions, and DEMO_PAYMENTS for local testing, skip Razorpay.
  if (booking.amount_inr === 0 || (demoPayments() && !paymentsConfigured())) {
    const res = await confirmBooking({ bookingId: booking.id });
    if (!res.ok) return { error: "Could not confirm the booking. Please try again." };
    revalidatePath("/dashboard");
    return { confirmed: true, bookingId: booking.id };
  }

  if (!paymentsConfigured()) return { error: "Payments aren't set up yet. Please try again later." };

  // Reuse the Razorpay order if the student is retrying the same hold.
  let orderId: string | null = booking.razorpay_order_id;
  if (!orderId) {
    try {
      const order = await razorpay().orders.create({
        amount: booking.amount_inr * 100,
        currency: "INR",
        receipt: booking.id.slice(0, 40),
        notes: { booking_id: booking.id },
      });
      orderId = order.id;
      await supabase.from("bookings").update({ razorpay_order_id: orderId }).eq("id", booking.id);
    } catch (err) {
      console.error("[razorpay] order create failed", err);
      return { error: "Couldn't start the payment. Please try again." };
    }
  }

  return {
    checkout: {
      bookingId: booking.id,
      orderId: orderId!,
      amountPaise: booking.amount_inr * 100,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      description: `${TRACKS.find((t) => t.id === booking.track)?.label ?? "Mock"} interview`,
    },
  };
}

export async function verifyPayment(input: {
  bookingId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{ ok: boolean; status?: string; error?: string }> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "Please log in again." };

  const { data: booking } = await db()
    .from("bookings")
    .select("id, student_id, razorpay_order_id")
    .eq("id", input.bookingId)
    .maybeSingle();
  if (!booking || booking.student_id !== profile.id || booking.razorpay_order_id !== input.razorpay_order_id) {
    return { ok: false, error: "Booking not found." };
  }
  if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    return { ok: false, error: "We couldn't verify this payment. If money was deducted, it will be confirmed or refunded automatically." };
  }

  const res = await confirmBooking({
    bookingId: booking.id,
    razorpayOrderId: input.razorpay_order_id,
    razorpayPaymentId: input.razorpay_payment_id,
  });
  revalidatePath("/dashboard");
  return { ok: res.ok, status: res.status };
}

/** Student cancels. Full refund if more than CANCEL_CUTOFF_HOURS before the start. */
export async function cancelBooking(formData: FormData) {
  const profile = await getCurrentProfile();
  const id = String(formData.get("bookingId") ?? "");
  if (!profile || !z.string().uuid().safeParse(id).success) return;

  const b = await getBookingDetails(id);
  if (!b || b.student_id !== profile.id) return;

  const supabase = db();
  if (b.status === "pending_payment") {
    await supabase.from("bookings").update({ status: "expired", updated_at: new Date().toISOString() }).eq("id", id);
    revalidatePath("/dashboard");
    return;
  }
  if (b.status !== "confirmed") return;

  const hoursLeft = (new Date(b.slot.starts_at).getTime() - Date.now()) / 36e5;
  if (hoursLeft < CANCEL_CUTOFF_HOURS) return; // UI hides the button; this is a server-side guard.

  await supabase.from("bookings").update({ status: "refund_pending", updated_at: new Date().toISOString() }).eq("id", id);
  await refundBooking(id, "Cancelled by student");

  await sendEmail({
    to: b.interviewer.profile.email,
    subject: `Booking cancelled: ${formatDateTime(b.slot.starts_at)}`,
    text: `${b.student.full_name ?? "A student"} cancelled their session on ${formatDateTime(b.slot.starts_at)} IST. The slot is open again for others to book.`,
  });
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/bookings/${id}`);
}
