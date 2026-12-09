import { VERDICTS } from "@/lib/constants";
import type { FeedbackReport } from "@/lib/types";

export function ReportView({ report }: { report: FeedbackReport }) {
  const scores: [string, number][] = [
    ["Problem solving", report.problem_solving],
    ["Communication", report.communication],
    ["Code quality", report.code_quality],
    ["CS fundamentals", report.cs_fundamentals],
  ];
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Your feedback report</h2>
          <p className="mt-1 text-sm text-ink-muted">Verdict: <span className="font-semibold text-ink">{VERDICTS[report.verdict]}</span></p>
        </div>
        <div className="text-right">
          <div className="font-display text-5xl font-bold leading-none text-brand">{Number(report.overall).toFixed(1)}</div>
          <div className="text-sm text-ink-muted">out of 10</div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {scores.map(([label, v]) => (
          <div key={label} className="rounded-xl bg-paper p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-ink-soft">{label}</span>
              <span className="font-display text-xl font-semibold">{v}/10</span>
            </div>
            <div className="mt-2 h-2 rounded bg-[#DADCE0]">
              <div className="h-2 rounded bg-brand" style={{ width: `${v * 10}%` }} />
            </div>
          </div>
        ))}
      </div>

      <Section title="What went well" body={report.strengths} />
      <div className="rounded-xl border border-[#FFD2BC] bg-ember-soft p-5">
        <h3 className="text-sm font-semibold text-ember-dark">What to improve</h3>
        <p className="mt-2 whitespace-pre-line leading-relaxed">{report.improvements}</p>
      </div>
      <Section title="Your practice plan" body={report.action_plan} />
    </div>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink-muted">{title}</h3>
      <p className="mt-2 whitespace-pre-line leading-relaxed">{body}</p>
    </div>
  );
}
