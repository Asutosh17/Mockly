"use client";

import { useFormState } from "react-dom";
import { saveOnboarding } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/FormMessage";
import type { Profile } from "@/lib/types";

export function OnboardingForm({ profile, next }: { profile: Profile; next: string }) {
  const [state, action] = useFormState(saveOnboarding, null as null | { error?: string });

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="full_name" className="label">Full name</label>
        <input id="full_name" name="full_name" required defaultValue={profile.full_name ?? ""} className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Mobile number</label>
        <input id="phone" name="phone" required defaultValue={profile.phone ?? ""} className="input" inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div>
          <label htmlFor="college" className="label">College <span className="font-normal text-ink-muted">(optional)</span></label>
          <input id="college" name="college" defaultValue={profile.college ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="grad_year" className="label">Grad year</label>
          <input id="grad_year" name="grad_year" type="number" min={2015} max={2035} defaultValue={profile.grad_year ?? ""} className="input" />
        </div>
      </div>
      <FormError message={state?.error} />
      <SubmitButton className="btn-primary w-full">Continue</SubmitButton>
    </form>
  );
}
