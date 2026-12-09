import { NextResponse } from "next/server";
import { db } from "@/lib/supabase/admin";
import { confirmBooking } from "@/lib/bookings";
import { verifyWebhookSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Razorpay webhook: the source of truth for payments, even if the student
 * closes the browser right after paying.
 * In Razorpay → Webhooks, point it at https://YOUR-SITE/api/razorpay/webhook
 * with events: payment.captured, order.paid, refund.processed.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(raw);
  const supabase = db();

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const payment = event.payload?.payment?.entity;
    const orderId: string | undefined = payment?.order_id ?? event.payload?.order?.entity?.id;
    if (orderId) {
      const { data: booking } = await supabase.from("bookings").select("id").eq("razorpay_order_id", orderId).maybeSingle();
      if (booking) {
        await confirmBooking({ bookingId: booking.id, razorpayOrderId: orderId, razorpayPaymentId: payment?.id ?? null });
      }
    }
  }

  if (event.event === "refund.processed") {
    const refund = event.payload?.refund?.entity;
    if (refund?.payment_id) {
      const { data: payment } = await supabase
        .from("payments")
        .update({ status: "refunded", razorpay_refund_id: refund.id })
        .eq("razorpay_payment_id", refund.payment_id)
        .select("booking_id")
        .maybeSingle();
      if (payment) {
        await supabase.from("bookings").update({ status: "refunded", updated_at: new Date().toISOString() }).eq("id", payment.booking_id);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
