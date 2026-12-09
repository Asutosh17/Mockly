import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LEGAL_ADDRESS, LEGAL_NAME, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of service" };

// A starting template. Have it reviewed by a lawyer before launch.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 2026">
      <p>
        Mockly (&quot;we&quot;, &quot;us&quot;) is operated by {LEGAL_NAME}, {LEGAL_ADDRESS}. By using Mockly you agree to these terms.
      </p>
      <h2>What Mockly is</h2>
      <p>
        Mockly connects students with independent interviewers for practice (mock) interviews. Sessions are for practice only. Mockly does not
        offer jobs, guarantee placements, or act on behalf of any employer.
      </p>
      <h2>Accounts</h2>
      <ul>
        <li>You must give accurate details and keep your login secure.</li>
        <li>You must be at least 18, or have a parent or guardian&apos;s permission to use Mockly.</li>
      </ul>
      <h2>Bookings and payments</h2>
      <ul>
        <li>Prices are set by each interviewer and shown in Indian Rupees before you pay.</li>
        <li>Payments are processed by Razorpay. We don&apos;t store your card or bank details.</li>
        <li>Cancellations and refunds follow our <Link href="/refund-policy" className="underline">refund policy</Link>.</li>
      </ul>
      <h2>Conduct</h2>
      <ul>
        <li>Be respectful. Harassment, discrimination or abuse leads to account removal.</li>
        <li>Don&apos;t record a session without the other person&apos;s consent.</li>
        <li>Don&apos;t share or ask for confidential questions from real company interviews.</li>
      </ul>
      <h2>Interviewers</h2>
      <p>
        Interviewers are independent and not employees of Mockly. They must give honest, constructive feedback and attend sessions they accept.
        Interviewer earnings are paid out as described when they join.
      </p>
      <h2>Liability</h2>
      <p>
        Feedback is the personal opinion of the interviewer. To the extent the law allows, our total liability for any claim is limited to the
        amount you paid for the session concerned.
      </p>
      <h2>Changes and contact</h2>
      <p>We may update these terms; the date above shows the latest version. Questions: {CONTACT_EMAIL}.</p>
    </LegalPage>
  );
}
