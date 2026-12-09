import "server-only";
import { Resend } from "resend";

type Mail = { to: string | string[]; subject: string; text: string };

/**
 * Sends a plain-text email through Resend. Without RESEND_API_KEY the email is
 * printed to the server log instead, so local development works without setup.
 * Email failures never break the booking flow.
 */
export async function sendEmail({ to, subject, text }: Mail) {
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (recipients.length === 0) return;

  if (!process.env.RESEND_API_KEY) {
    console.log(`[email:dev] to=${recipients.join(",")} subject="${subject}"\n${text}`);
    return;
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.EMAIL_FROM ?? "Mockly <onboarding@resend.dev>",
      to: recipients,
      subject,
      text,
    });
  } catch (err) {
    console.error("[email] failed", err);
  }
}
