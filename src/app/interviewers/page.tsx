import type { Metadata } from "next";
import Link from "next/link";
import { TRACKS } from "@/lib/constants";
import { listInterviewers } from "@/lib/queries";
import { InterviewerCard } from "@/components/InterviewerCard";

export const metadata: Metadata = { title: "Find an interviewer" };
export const dynamic = "force-dynamic";

export default async function InterviewersPage({ searchParams }: { searchParams: { track?: string } }) {
  const track = TRACKS.some((t) => t.id === searchParams.track) ? searchParams.track : undefined;
  const interviewers = await listInterviewers(track);

  return (
    <div className="container-page py-14">
      <h1 className="text-4xl font-bold sm:text-5xl">Find your interviewer</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Pick the round you want to practise, then choose someone with a time that suits you.</p>

      <nav aria-label="Filter by track" className="mt-8 flex flex-wrap gap-2">
        <Link href="/interviewers" className={`btn-sm btn ${!track ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"}`}>
          All rounds
        </Link>
        {TRACKS.map((t) => (
          <Link
            key={t.id}
            href={`/interviewers?track=${t.id}`}
            className={`btn-sm btn ${track === t.id ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {interviewers.length === 0 ? (
        <div className="card mt-10 p-10 text-center">
          <h2 className="text-2xl font-semibold">No interviewers here yet</h2>
          <p className="mt-2 text-ink-soft">New interviewers join every week. Try another round, or check back soon.</p>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {interviewers.map((i) => (
            <InterviewerCard key={i.id} interviewer={i} />
          ))}
        </div>
      )}
    </div>
  );
}
