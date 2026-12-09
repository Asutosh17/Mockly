import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { OnboardingForm } from "./OnboardingForm";

export const metadata: Metadata = { title: "Your details" };

export default async function OnboardingPage({ searchParams }: { searchParams: { next?: string } }) {
  const profile = await getCurrentProfile();
  const next = searchParams.next ?? "/dashboard";
  if (!profile) redirect(`/login?next=${encodeURIComponent(`/onboarding?next=${next}`)}`);

  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-lg p-8">
        <h1 className="text-3xl font-bold">A few details first</h1>
        <p className="mt-2 text-ink-soft">Your interviewer sees your name and college. Your phone number is only used if we need to reach you about a session.</p>
        <OnboardingForm profile={profile} next={next} />
      </div>
    </div>
  );
}
