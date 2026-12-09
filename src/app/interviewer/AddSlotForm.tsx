"use client";

import { useFormState } from "react-dom";
import { addSlots } from "@/app/actions/interviewer";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError, FormSuccess } from "@/components/FormMessage";

export function AddSlotForm() {
  const [state, action] = useFormState(addSlots, null as { error?: string; ok?: string } | null);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_110px_130px]">
        <div>
          <label htmlFor="starts_at" className="label">Start (IST)</label>
          <input id="starts_at" name="starts_at" type="datetime-local" required step={900} className="input" />
        </div>
        <div>
          <label htmlFor="duration_min" className="label">Length</label>
          <select id="duration_min" name="duration_min" defaultValue="45" className="input">
            <option value="30">30 min</option>
            <option value="45">45 min</option>
            <option value="60">60 min</option>
            <option value="90">90 min</option>
          </select>
        </div>
        <div>
          <label htmlFor="repeat_weeks" className="label">Repeat</label>
          <select id="repeat_weeks" name="repeat_weeks" defaultValue="1" className="input">
            <option value="1">Just once</option>
            <option value="2">2 weeks</option>
            <option value="4">4 weeks</option>
            <option value="8">8 weeks</option>
          </select>
        </div>
      </div>
      <FormError message={state?.error} />
      <FormSuccess message={state?.ok} />
      <SubmitButton className="btn-dark btn-sm" pendingText="Adding…">Add slot</SubmitButton>
    </form>
  );
}
