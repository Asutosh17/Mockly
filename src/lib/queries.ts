import "server-only";
import { db } from "@/lib/supabase/admin";
import type { InterviewerProfile, Slot } from "@/lib/types";

export type PublicInterviewer = InterviewerProfile & { full_name: string; next_slot: string | null; open_slots: number };

/** Approved interviewers with their next free slot. Never exposes email or phone. */
export async function listInterviewers(track?: string): Promise<PublicInterviewer[]> {
  const supabase = db();
  let query = supabase.from("interviewer_profiles").select("*").eq("status", "approved").order("created_at");
  if (track) query = query.contains("tracks", [track]);
  const { data: ips } = await query;
  if (!ips?.length) return [];

  const ids = ips.map((i) => i.id);
  const [{ data: names }, freeSlots] = await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", ids),
    getFreeSlots(ids),
  ]);

  return (ips as InterviewerProfile[])
    .map((ip) => {
      const mine = freeSlots.filter((s) => s.interviewer_id === ip.id);
      return {
        ...ip,
        meeting_link: null,
        full_name: names?.find((n) => n.id === ip.id)?.full_name ?? "Mockly interviewer",
        next_slot: mine[0]?.starts_at ?? null,
        open_slots: mine.length,
      };
    })
    .sort((a, b) => (a.next_slot ?? "9999").localeCompare(b.next_slot ?? "9999"));
}

/** Upcoming slots (starting 1h+ from now) with no active booking on them. */
export async function getFreeSlots(interviewerIds: string[], days = 30): Promise<Slot[]> {
  if (!interviewerIds.length) return [];
  const supabase = db();
  const from = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const to = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const { data: slots } = await supabase
    .from("slots")
    .select("*")
    .in("interviewer_id", interviewerIds)
    .gte("starts_at", from)
    .lte("starts_at", to)
    .order("starts_at");
  if (!slots?.length) return [];

  const { data: active } = await supabase
    .from("bookings")
    .select("slot_id, status, hold_expires_at")
    .in("slot_id", slots.map((s) => s.id))
    .in("status", ["pending_payment", "confirmed", "completed", "no_show"]);

  const now = Date.now();
  const taken = new Set(
    (active ?? [])
      .filter((b) => b.status !== "pending_payment" || new Date(b.hold_expires_at).getTime() > now)
      .map((b) => b.slot_id)
  );
  return (slots as Slot[]).filter((s) => !taken.has(s.id));
}

export function interviewerShare(amount: number) {
  const pct = Number(process.env.INTERVIEWER_SHARE_PERCENT ?? 80);
  return Math.round((amount * (Number.isFinite(pct) ? pct : 80)) / 100);
}
