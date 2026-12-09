import type { Metadata } from "next";
import { CONTACT_EMAIL, LEGAL_ADDRESS, LEGAL_NAME, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  return (
    <LegalPage title="Contact us" updated="December 2026">
      <p>We usually reply within one working day.</p>
      <div className="card space-y-2 p-6 text-ink">
        <p><strong>Email:</strong> <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand underline">{CONTACT_EMAIL}</a></p>
        <p><strong>Operated by:</strong> {LEGAL_NAME}</p>
        <p><strong>Address:</strong> {LEGAL_ADDRESS}</p>
      </div>
      <p>For a refund or a problem with a session, include your registered email and the session date.</p>
    </LegalPage>
  );
}
