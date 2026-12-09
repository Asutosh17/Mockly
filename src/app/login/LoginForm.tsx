"use client";

import { useFormState } from "react-dom";
import { sendMagicLink } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError, FormSuccess } from "@/components/FormMessage";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useFormState(sendMagicLink, null as null | { error?: string; sent?: string });

  if (state?.sent) {
    return <FormSuccess message={`We've sent a sign-in link to ${state.sent}. Open it on this device to continue.`} />;
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@college.edu" className="input" />
      </div>
      <FormError message={state?.error} />
      <SubmitButton className="btn-primary w-full" pendingText="Sending link…">Email me a sign-in link</SubmitButton>
    </form>
  );
}
