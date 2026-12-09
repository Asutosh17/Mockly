import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, getInterviewerProfile } from "@/lib/auth";
import { applyAsInterviewer } from "@/app/actions/interviewer";
import { InterviewerProfileForm } from "@/components/InterviewerProfileForm";

export const metadata: Metadata = { title: "Become an interviewer" };
export const dynamic = "force-dynamic";

export default async function BecomeInterviewerPage() {
  const profile = await getCurrentProfile();
  if (profile && (await getInterviewerProfile(profile.id))) redirect("/interviewer");

  return (
    <div className="container-page grid gap-12 py-14 lg:grid-cols-[1fr_1.3fr]">
      <section className="flex flex-col gap-5">
        <p className="eyebrow">For working engineers</p>
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">Help freshers land their first tech job.</h1>
        <p className="text-lg leading-relaxed text-ink-soft">
          Run 1:1 mock interviews in your free time. You choose your rounds, your price and your hours. We handle bookings,
          payments, reminders and the video link.
        </p>
        <ul className="flex flex-col gap-3 text-ink-soft">
          <li>• Add slots whenever you&apos;re free; students book and pay in advance.</li>
          <li>• After each session, fill in a short feedback form. It becomes the student&apos;s report.</li>
          <li>• Earnings are paid out to you regularly by UPI or bank transfer.</li>
        </ul>
      </section>

      <section className="card p-6 sm:p-8">
        {profile ? (
          !profile.full_name || !profile.phone ? (
            <div>
              <h2 className="text-2xl font-bold">First, your basic details</h2>
              <Link href="/onboarding?next=/become-an-interviewer" className="btn-primary mt-4">Add your details</Link>
            </div>
          ) : (
            <>
              <h2 className="mb-6 text-2xl font-bold">Apply to interview</h2>
              <InterviewerProfileForm action={applyAsInterviewer} submitLabel="Submit application" />
            </>
          )
        ) : (
          <div>
            <h2 className="text-2xl font-bold">Log in to apply</h2>
            <p className="mt-2 text-ink-soft">Use the email or Google account you want to receive bookings on.</p>
            <Link href="/login?next=/become-an-interviewer" className="btn-primary mt-6">Log in or sign up</Link>
          </div>
        )}
      </section>
    </div>
  );
}
