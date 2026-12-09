import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase/admin";
import { getFreeSlots } from "@/lib/queries";
import { trackLabel } from "@/lib/constants";
import { formatTime, groupByDay, inr } from "@/lib/format";
import { Avatar } from "@/components/InterviewerCard";
import type { InterviewerProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

async function load(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = db();
  const { data: ip } = await supabase.from("interviewer_profiles").select("*").eq("id", id).eq("status", "approved").maybeSingle();
  if (!ip) return null;
  const { data: p } = await supabase.from("profiles").select("full_name").eq("id", id).single();
  return { ip: ip as InterviewerProfile, name: p?.full_name ?? "Mockly interviewer" };
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const data = await load(params.id);
  return { title: data ? `Mock interview with ${data.name}` : "Interviewer" };
}

export default async function InterviewerPage({ params }: { params: { id: string } }) {
  const data = await load(params.id);
  if (!data) notFound();
  const { ip, name } = data;
  const slots = await getFreeSlots([ip.id], 21);
  const days = groupByDay(slots);

  return (
    <div className="container-page grid gap-10 py-14 lg:grid-cols-[1fr_1.2fr]">
      <section className="flex flex-col gap-6">
        <Link href="/interviewers" className="text-sm font-medium text-ink-muted hover:text-ink">← All interviewers</Link>
        <div className="flex items-center gap-5">
          <Avatar name={name} size={72} />
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">{name}</h1>
            <p className="mt-1 text-lg text-ink-soft">{ip.headline}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="card p-4">
            <dt className="text-sm text-ink-muted">Price per session</dt>
            <dd className="font-display text-2xl font-bold">{ip.price_inr === 0 ? "Free" : inr(ip.price_inr)}</dd>
          </div>
          <div className="card p-4">
            <dt className="text-sm text-ink-muted">Experience</dt>
            <dd className="font-display text-2xl font-bold">{ip.years_exp} yr{ip.years_exp === 1 ? "" : "s"}</dd>
          </div>
        </dl>
        <div>
          <h2 className="text-sm font-semibold text-ink-muted">Rounds they take</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {ip.tracks.map((t) => (
              <span key={t} className="chip">{trackLabel(t)}</span>
            ))}
          </div>
        </div>
        {ip.bio && (
          <div>
            <h2 className="text-sm font-semibold text-ink-muted">About</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{ip.bio}</p>
          </div>
        )}
        {ip.linkedin_url && (
          <a href={ip.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand hover:underline">
            View LinkedIn profile ↗
          </a>
        )}
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="text-2xl font-bold">Pick a time</h2>
        <p className="mt-1 text-sm text-ink-muted">All times are in IST. Each session is a 1:1 video call.</p>
        {days.length === 0 ? (
          <p className="mt-8 rounded-xl bg-paper p-6 text-center text-ink-soft">No open slots in the next 3 weeks. Check back soon.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {days.map(([day, daySlots]) => (
              <div key={day}>
                <h3 className="text-sm font-semibold">{day}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {daySlots.map((s) => (
                    <Link
                      key={s.id}
                      href={`/book/${s.id}`}
                      className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-brand hover:bg-brand-soft hover:text-brand-dark"
                    >
                      {formatTime(s.starts_at)} <span className="font-normal text-ink-muted">· {s.duration_min}m</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
