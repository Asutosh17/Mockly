"use client";

import { useFormState } from "react-dom";
import { TRACKS } from "@/lib/constants";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError, FormSuccess } from "@/components/FormMessage";
import type { InterviewerProfile } from "@/lib/types";

type State = { error?: string; ok?: string } | null;

export function InterviewerProfileForm({
  action,
  initial,
  submitLabel,
}: {
  action: (state: State, formData: FormData) => Promise<State>;
  initial?: InterviewerProfile | null;
  submitLabel: string;
}) {
  const [state, formAction] = useFormState(action, null as State);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="headline" className="label">Headline</label>
        <input id="headline" name="headline" required defaultValue={initial?.headline} className="input" placeholder="SDE-2 at a fintech startup" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <div>
          <label htmlFor="company" className="label">Company <span className="font-normal text-ink-muted">(optional, only you and admins see it)</span></label>
          <input id="company" name="company" defaultValue={initial?.company ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="years_exp" className="label">Years of experience</label>
          <input id="years_exp" name="years_exp" type="number" min={0} max={40} required defaultValue={initial?.years_exp ?? 1} className="input" />
        </div>
      </div>
      <fieldset>
        <legend className="label">Rounds you can take</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {TRACKS.map((t) => (
            <label key={t.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-sm font-medium has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
              <input type="checkbox" name="tracks" value={t.id} defaultChecked={initial?.tracks.includes(t.id)} className="accent-brand" />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="bio" className="label">About you</label>
        <textarea id="bio" name="bio" rows={4} maxLength={1200} defaultValue={initial?.bio} className="input" placeholder="Where you've worked, what you interview for, how you run a mock." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="price_inr" className="label">Price per session (₹)</label>
          <input id="price_inr" name="price_inr" type="number" min={0} max={10000} step={1} required defaultValue={initial?.price_inr ?? ""} className="input" placeholder="0 for free" />
        </div>
        <div>
          <label htmlFor="linkedin_url" className="label">LinkedIn <span className="font-normal text-ink-muted">(optional)</span></label>
          <input id="linkedin_url" name="linkedin_url" type="url" defaultValue={initial?.linkedin_url ?? ""} className="input" placeholder="https://linkedin.com/in/…" />
        </div>
      </div>
      <div>
        <label htmlFor="meeting_link" className="label">Your own video link <span className="font-normal text-ink-muted">(optional)</span></label>
        <input id="meeting_link" name="meeting_link" type="url" defaultValue={initial?.meeting_link ?? ""} className="input" placeholder="https://meet.google.com/…" />
        <p className="mt-1.5 text-xs text-ink-muted">Leave empty and we&apos;ll create a free private video room for each session.</p>
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.ok} />
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
