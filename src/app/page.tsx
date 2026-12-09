import Link from "next/link";
import { TRACKS } from "@/lib/constants";
import { listInterviewers } from "@/lib/queries";
import { InterviewerCard } from "@/components/InterviewerCard";

export const revalidate = 60;

const Check = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF9A66" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 9-10" />
  </svg>
);

const STEPS = [
  ["Pick an interviewer", "Browse working engineers, see which rounds they take, and choose a time that suits you."],
  ["Pay and get your link", "Pay securely with UPI, card or net banking. Your video link arrives by email straight away."],
  ["Interview, then improve", "Do a real-feel round, then get a written report with scores and a practice plan."],
];

const FAQ = [
  ["Who are the interviewers?", "Working software engineers who have taken and passed real tech interviews. Every interviewer is reviewed by the Mockly team before they can take bookings."],
  ["How does the call happen?", "Over video in your browser. You get the link by email as soon as your booking is confirmed. Use a laptop with a working mic and camera."],
  ["Can I cancel or reschedule?", "Cancel from your dashboard up to 24 hours before the start and you get a full refund. See the refund policy for details."],
  ["When do I get my feedback?", "Your interviewer writes your report right after the session. You'll get an email when it's ready, usually the same day."],
];

export default async function HomePage() {
  const interviewers = (await listInterviewers().catch(() => [])).slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="container-page flex flex-wrap items-center gap-14 pb-24 pt-14">
        <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6">
          <span className="self-start rounded-full bg-brand-soft px-3.5 py-2 text-[13px] font-semibold uppercase tracking-wider text-brand-dark">
            For college freshers going into tech
          </span>
          <h1 className="text-5xl font-bold leading-[1.04] sm:text-[64px]">Practice the interview before the interview.</h1>
          <p className="max-w-xl text-lg leading-relaxed text-ink-soft sm:text-[19px]">
            Book a 1:1 mock interview with a working software engineer: coding, CS fundamentals or HR. Get a written report on
            exactly what to fix before the real one.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/interviewers" className="btn-primary px-6 py-4 text-base">Find an interviewer</Link>
            <Link href="#how" className="btn-outline px-6 py-4 text-base">See how it works</Link>
          </div>
          <p className="text-sm text-ink-muted">Pay per session · UPI accepted · Full refund up to 24h before</p>
        </div>

        {/* product visual */}
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-3.5 rounded-3xl bg-ink p-5 shadow-[0_30px_60px_-30px_rgba(18,20,23,0.45)]">
          <div className="flex items-center justify-between text-[13px] text-[#C9CDD4]">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ember" />Live · Technical round</span>
            <span className="font-display text-[15px] text-white">18:42</span>
          </div>
          <div className="flex flex-wrap gap-3.5">
            <div className="flex flex-[1_1_200px] flex-col gap-2.5 rounded-2xl bg-[#1E2128] p-[18px]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8FA6FF]">Your interviewer</span>
              <p className="text-[15px] leading-relaxed text-white">
                Given an array of integers, return the indices of two numbers that add up to a target. Talk me through your approach first.
              </p>
            </div>
            <pre className="flex-[1_1_200px] overflow-x-auto rounded-2xl bg-[#0B0D10] p-[18px] font-mono text-[13px] leading-[1.7] text-[#C9CDD4]">
{`def two_sum(nums, t):
  seen = {}
  for i, n in enumerate(nums):
    if t - n in seen:
      return [seen[t-n], i]
    seen[n] = i`}
            </pre>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-paper p-[18px]">
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold">Your feedback report</span>
              <span className="text-xs text-ink-muted">Sample</span>
            </div>
            {[
              ["Problem solving", 82],
              ["Communication", 64],
              ["Code quality", 74],
            ].map(([label, pct]) => (
              <div key={label} className="flex items-center gap-3 text-sm">
                <span className="w-36 shrink-0">{label}</span>
                <span className="h-2 flex-1 rounded bg-[#DADCE0]">
                  <span className="block h-2 rounded bg-brand" style={{ width: `${pct}%` }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="border-y border-line bg-white">
        <div className="container-page flex flex-col gap-12 py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-4xl font-bold leading-tight sm:text-[44px]">From nervous to interview-ready in three steps.</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <div key={title} className="flex flex-col gap-3.5 rounded-2xl border border-line p-7">
                <span className="font-display text-4xl font-bold text-brand">0{i + 1}</span>
                <h3 className="text-[22px] font-semibold">{title}</h3>
                <p className="leading-relaxed text-ink-soft">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRACKS */}
      <section className="container-page flex flex-col gap-12 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">Interview tracks</p>
            <h2 className="mt-3 text-4xl font-bold leading-tight sm:text-[44px]">Every round a fresher actually faces.</h2>
          </div>
          <Link href="/interviewers" className="btn-outline">Browse interviewers</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TRACKS.map((t) => (
            <Link key={t.id} href={`/interviewers?track=${t.id}`} className="card flex flex-col gap-3 p-6 transition hover:border-ink">
              <h3 className="text-xl font-semibold">{t.label}</h3>
              <p className="text-[15px] leading-relaxed text-ink-soft">{t.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* INTERVIEWERS */}
      {interviewers.length > 0 && (
        <section className="container-page flex flex-col gap-10 pb-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="eyebrow">Meet the interviewers</p>
              <h2 className="mt-3 text-4xl font-bold leading-tight sm:text-[44px]">Real engineers, real rounds.</h2>
            </div>
            <Link href="/interviewers" className="btn-outline">See all</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {interviewers.map((i) => (
              <InterviewerCard key={i.id} interviewer={i} />
            ))}
          </div>
        </section>
      )}

      {/* REPORT */}
      <section className="bg-ink text-white">
        <div className="container-page flex flex-wrap items-center gap-14 py-24">
          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-5">
            <p className="text-sm font-semibold text-[#8FA6FF]">Your feedback report</p>
            <h2 className="text-4xl font-bold leading-tight sm:text-[44px]">Know exactly why you&apos;d get the offer, or not.</h2>
            <p className="text-lg leading-relaxed text-[#C9CDD4]">
              After every mock your interviewer writes you a report: scores per skill, what went well, what hurt you, and what to
              practise before your next round.
            </p>
            <ul className="flex flex-col gap-3 text-[#E8EAEE]">
              <li className="flex items-center gap-3"><Check />Scores for problem solving, communication, code and CS basics</li>
              <li className="flex items-center gap-3"><Check />An honest hire / no-hire verdict</li>
              <li className="flex items-center gap-3"><Check />A short practice plan built from your weak spots</li>
            </ul>
          </div>
          <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5 rounded-3xl bg-white p-7 text-ink">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-display text-xl font-semibold">Sample · DSA &amp; coding</div>
                <div className="text-sm text-ink-muted">45 minutes · Verdict: Hire</div>
              </div>
              <div className="text-right">
                <div className="font-display text-4xl font-bold leading-none text-brand">7.4</div>
                <div className="text-[13px] text-ink-muted">out of 10</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Problem solving", "8"],
                ["Communication", "6"],
                ["Code quality", "8"],
                ["CS concepts", "7"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-paper p-3.5">
                  <div className="text-[13px] text-ink-muted">{k}</div>
                  <div className="font-display text-2xl font-semibold">{v}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl border border-[#FFD2BC] bg-ember-soft p-4">
              <span className="text-[13px] font-semibold text-ember-dark">To improve</span>
              <span className="text-[15px] leading-normal">You jumped into code before stating the time complexity. Say your approach and its Big-O out loud first.</span>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page grid gap-12 py-24 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="eyebrow">Questions</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight sm:text-[44px]">Good to know.</h2>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                {q}
                <span className="text-2xl text-ink-muted transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-24">
        <div className="flex flex-wrap items-center justify-between gap-8 rounded-[28px] bg-brand px-8 py-14 text-white sm:px-12">
          <div className="flex flex-[1_1_480px] flex-col gap-3">
            <h2 className="text-4xl font-bold leading-tight sm:text-[44px]">Your placement season starts with one mock.</h2>
            <p className="text-lg text-brand-soft">Book a session today and find out where you stand.</p>
          </div>
          <Link href="/interviewers" className="btn bg-white px-7 py-4 text-base text-ink hover:bg-paper">Book a mock interview</Link>
        </div>
      </section>
    </>
  );
}
