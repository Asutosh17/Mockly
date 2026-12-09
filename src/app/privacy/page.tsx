import type { Metadata } from "next";
import { CONTACT_EMAIL, LEGAL_NAME, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy policy" };

// A starting template. Have it reviewed before launch.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 2026">
      <p>This policy explains what personal data {LEGAL_NAME} collects through Mockly and how it is used.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> name, email, mobile number, college and graduation year.</li>
        <li><strong>Booking details:</strong> sessions you book or run, notes you add, and feedback reports.</li>
        <li><strong>Payment details:</strong> handled by Razorpay. We only keep payment and order IDs and amounts, never card or bank numbers.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run bookings, send confirmations and reminders, and show feedback reports.</li>
        <li>To share your name, college and booking note with the interviewer you book.</li>
        <li>To handle refunds, support requests and payouts.</li>
      </ul>
      <p>We don&apos;t sell your data or share it with employers.</p>
      <h2>Service providers</h2>
      <p>We use Supabase (database and login), Vercel (hosting), Razorpay (payments) and Resend (email) to run Mockly.</p>
      <h2>Your choices</h2>
      <p>You can ask us to correct or delete your data at any time by writing to {CONTACT_EMAIL}.</p>
    </LegalPage>
  );
}
