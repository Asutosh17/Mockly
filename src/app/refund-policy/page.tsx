import type { Metadata } from "next";
import { CONTACT_EMAIL, LegalPage } from "@/components/LegalPage";
import { CANCEL_CUTOFF_HOURS } from "@/lib/constants";

export const metadata: Metadata = { title: "Refund & cancellation policy" };

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Refund & cancellation policy" updated="December 2026">
      <p>Mockly sells 1:1 mock interview sessions. This policy explains when you can cancel and how refunds work.</p>
      <h2>Cancelling a session</h2>
      <ul>
        <li>You can cancel from your dashboard up to <strong>{CANCEL_CUTOFF_HOURS} hours</strong> before the session starts for a <strong>full refund</strong>.</li>
        <li>Within {CANCEL_CUTOFF_HOURS} hours of the start, sessions can&apos;t be cancelled online and are not refundable, except as described below.</li>
        <li>If you don&apos;t join within 10 minutes of the start time, the session is marked as a no-show and is not refundable.</li>
      </ul>
      <h2>If the interviewer cancels or doesn&apos;t show up</h2>
      <p>If your interviewer cancels or doesn&apos;t join, you get a full refund, or a free rebooking if you prefer. Write to {CONTACT_EMAIL} and we&apos;ll sort it out within 2 working days.</p>
      <h2>Payment problems</h2>
      <p>If money was deducted but your booking wasn&apos;t confirmed (for example, because the slot was taken while you were paying), the amount is refunded automatically.</p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back to the original payment method through our payment partner, Razorpay. They usually reach you within 5–7 working days, depending on your bank.</p>
      <h2>Contact</h2>
      <p>Questions about a refund? Email {CONTACT_EMAIL} with your registered email address and the session date.</p>
    </LegalPage>
  );
}
