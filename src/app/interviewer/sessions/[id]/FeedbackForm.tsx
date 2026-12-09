"use client";

import { useFormState } from "react-dom";
import { submitFeedback } from "@/app/actions/interviewer";
import { VERDICTS } from "@/lib/constants";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError, FormSuccess } from "@/components/FormMessage";
import type { FeedbackReport } from "@/lib/types";

const SCORES = [
  ["problem_solving", "Problem solving"],
  ["communication", "Communication"],
  ["code_quality", "Code quality"],
  ["cs_fundamentals", "CS fundamentals"],
] as const;

export function FeedbackForm({ bookingId, report }: { bookingId: string; report: FeedbackReport | null }) {
  const [state, action] = useFormState(submitFeedback, null as { error?: string; ok?: string } | null);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="bookingId" value={bookingId} />
      <fieldset>
        <legend className="label">Scores (1–10)</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {SCORES.map(([name, label]) => (
            <div key={name}>
              <label htmlFor={name} className="mb-1 block text-sm text-ink-soft">{label}</label>
              <select id={name} name={name} required defaultValue={report?.[name] ?? ""} className="input">
                <option value="" disabled>Choose</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="verdict" className="label">If this were the real interview…</label>
        <select id="verdict" name="verdict" required defaultValue={report?.verdict ?? ""} className="input">
          <option value="" disabled>Choose a verdict</option>
          {Object.entries(VERDICTS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="strengths" className="label">What went well</label>
        <textarea id="strengths" name="strengths" rows={4} required defaultValue={report?.strengths} className="input" />
      </div>
      <div>
        <label htmlFor="improvements" className="label">What to improve</label>
        <textarea id="improvements" name="improvements" rows={4} required defaultValue={report?.improvements} className="input" placeholder="Be specific: the moment, what they did, what a strong candidate would do." />
      </div>
      <div>
        <label htmlFor="action_plan" className="label">Practice plan for the next 1–2 weeks</label>
        <textarea id="action_plan" name="action_plan" rows={4} required defaultValue={report?.action_plan} className="input" placeholder="e.g. 2 graph problems a day; practise explaining Big-O out loud before coding." />
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.ok} />
      <SubmitButton pendingText="Sending…">{report ? "Update report" : "Send report to student"}</SubmitButton>
    </form>
  );
}
