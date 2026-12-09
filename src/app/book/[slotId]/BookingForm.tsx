"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startBooking, verifyPayment } from "@/app/actions/booking";
import { FormError } from "@/components/FormMessage";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function BookingForm({ slotId, tracks, price }: { slotId: string; tracks: { id: string; label: string }[]; price: number }) {
  const router = useRouter();
  const [track, setTrack] = useState(tracks[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const res = await startBooking({ slotId, track, notes });
    if ("error" in res) {
      setError(res.error);
      setBusy(false);
      return;
    }
    if ("confirmed" in res) {
      router.push(`/dashboard/bookings/${res.bookingId}?booked=1`);
      return;
    }

    const ok = await loadCheckout();
    if (!ok || !window.Razorpay) {
      setError("Couldn't load the payment window. Check your connection and try again.");
      setBusy(false);
      return;
    }

    const { checkout } = res;
    const rzp = new window.Razorpay({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amountPaise,
      currency: "INR",
      name: "Mockly",
      description: checkout.description,
      prefill: { name: checkout.name, email: checkout.email, contact: checkout.phone },
      theme: { color: "#2F55E4" },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        const v = await verifyPayment({ bookingId: checkout.bookingId, ...r });
        if (v.ok) router.push(`/dashboard/bookings/${checkout.bookingId}?booked=1`);
        else router.push(`/dashboard/bookings/${checkout.bookingId}`);
      },
      modal: {
        ondismiss: () => {
          setBusy(false);
          setError("Payment was cancelled. Your slot stays held for a few minutes if you want to try again.");
        },
      },
    });
    rzp.on("payment.failed", () => setError("The payment failed. No money was taken; please try again."));
    rzp.open();
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5">
      <fieldset>
        <legend className="label">Which round do you want to practise?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {tracks.map((t) => (
            <label
              key={t.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                track === t.id ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-white hover:border-ink"
              }`}
            >
              <input type="radio" name="track" value={t.id} checked={track === t.id} onChange={() => setTrack(t.id)} className="accent-brand" />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="notes" className="label">
          Anything your interviewer should know? <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          rows={3}
          className="input"
          placeholder="e.g. Preparing for TCS Digital next week, weak at graphs"
        />
      </div>
      <FormError message={error} />
      <button type="submit" className="btn-primary w-full py-4 text-base" disabled={busy || !track}>
        {busy ? "Please wait…" : price === 0 ? "Confirm booking" : "Pay and confirm"}
      </button>
    </form>
  );
}
