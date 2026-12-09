import Link from "next/link";
import { trackLabel } from "@/lib/constants";
import { formatDateTime, initials, inr } from "@/lib/format";
import type { PublicInterviewer } from "@/lib/queries";

export function Avatar({ name, size = 48 }: { name: string | null; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-display font-semibold text-brand-dark"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function InterviewerCard({ interviewer }: { interviewer: PublicInterviewer }) {
  return (
    <Link href={`/interviewers/${interviewer.id}`} className="card group flex flex-col gap-4 p-6 transition hover:border-ink">
      <div className="flex items-center gap-4">
        <Avatar name={interviewer.full_name} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold group-hover:text-brand">{interviewer.full_name}</h3>
          <p className="truncate text-sm text-ink-soft">{interviewer.headline}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {interviewer.tracks.map((t) => (
          <span key={t} className="chip">{trackLabel(t)}</span>
        ))}
      </div>
      <div className="mt-auto flex items-end justify-between gap-4 border-t border-line pt-4 text-sm">
        <div>
          <div className="text-ink-muted">Next available</div>
          <div className="font-medium">{interviewer.next_slot ? formatDateTime(interviewer.next_slot) : "No open slots"}</div>
        </div>
        <div className="text-right">
          <div className="font-display text-xl font-bold">{interviewer.price_inr === 0 ? "Free" : inr(interviewer.price_inr)}</div>
          <div className="text-ink-muted">per session</div>
        </div>
      </div>
    </Link>
  );
}
