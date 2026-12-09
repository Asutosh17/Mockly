"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { getCurrentProfile, getInterviewerProfile } from "@/lib/auth";
import { getBookingDetails } from "@/lib/bookings";
import { sendEmail } from "@/lib/email";
import { formatDateTime, istInputToIso, siteUrl } from "@/lib/format";
import { TRACKS, trackLabel } from "@/lib/constants";

type FormState = { error?: string; ok?: string } | null;

const trackIds = TRACKS.map((t) => t.id) as [string, ...string[]];

const profileSchema = z.object({
  headline: z.string().trim().min(5, "Add a short headline, e.g. “SDE-2 at a fintech startup”").max(90),
  company: z.string().trim().max(80).optional(),
  years_exp: z.coerce.number().int().min(0).max(40),
  bio: z.string().trim().max(1200).optional().default(""),
  tracks: z.array(z.enum(trackIds)).min(1, "Pick at least one round you can take"),
  price_inr: z.coerce.number().int().min(0).max(10000, "Keep the price under ₹10,000"),
  meeting_link: z.string().trim().url("Enter a full link starting with https://").optional().or(z.literal("")),
  linkedin_url: z.string().trim().url("Enter a full LinkedIn link starting with https://").optional().or(z.literal("")),
});

function readProfileForm(formData: FormData) {
  return profileSchema.safeParse({
    headline: formData.get("headline"),
    company: formData.get("company") || undefined,
    years_exp: formData.get("years_exp"),
    bio: formData.get("bio") ?? "",
    tracks: formData.getAll("tracks"),
    price_inr: formData.get("price_inr"),
    meeting_link: formData.get("meeting_link") ?? "",
    linkedin_url: formData.get("linkedin_url") ?? "",
  });
}

export async function applyAsInterviewer(_: FormState, formData: FormData): Promise<FormState> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/become-an-interviewer");
  if (await getInterviewerProfile(profile.id)) redirect("/interviewer");

  const parsed = readProfileForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;

  const { error } = await db().from("interviewer_profiles").insert({
    id: profile.id,
    headline: d.headline,
    company: d.company ?? null,
    years_exp: d.years_exp,
    bio: d.bio,
    tracks: d.tracks,
    price_inr: d.price_inr,
    meeting_link: d.meeting_link || null,
    linkedin_url: d.linkedin_url || null,
    status: "pending",
  });
  if (error) return { error: "Could not submit your application. Please try again." };

  if (process.env.ADMIN_EMAIL) {
    await sendEmail({
      to: process.env.ADMIN_EMAIL,
      subject: `New interviewer application: ${profile.full_name}`,
      text: `${profile.full_name} (${profile.email}) applied to interview on Mockly.\n\n${d.headline}\nRounds: ${d.tracks.map(trackLabel).join(", ")}\n\nReview it: ${siteUrl()}/admin`,
    });
  }
  redirect("/interviewer");
}

export async function updateInterviewerProfile(_: FormState, formData: FormData): Promise<FormState> {
  const profile = await getCurrentProfile();
  if (!profile || !(await getInterviewerProfile(profile.id))) return { error: "Not allowed." };

  const parsed = readProfileForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;

  const { error } = await db()
    .from("interviewer_profiles")
    .update({
      headline: d.headline,
      company: d.company ?? null,
      years_exp: d.years_exp,
      bio: d.bio,
      tracks: d.tracks,
      price_inr: d.price_inr,
      meeting_link: d.meeting_link || null,
      linkedin_url: d.linkedin_url || null,
    })
    .eq("id", profile.id);
  if (error) return { error: "Could not save. Please try again." };
  revalidatePath("/interviewer");
  return { ok: "Profile saved." };
}

const slotSchema = z.object({
  starts_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a date and time"),
  duration_min: z.coerce.number().int().refine((v) => [30, 45, 60, 90].includes(v), "Pick a length"),
  repeat_weeks: z.coerce.number().int().min(1).max(8),
});

export async function addSlots(_: FormState, formData: FormData): Promise<FormState> {
  const profile = await getCurrentProfile();
  const ip = profile ? await getInterviewerProfile(profile.id) : null;
  if (!profile || !ip) return { error: "Not allowed." };

  const parsed = slotSchema.safeParse({
    starts_at: formData.get("starts_at"),
    duration_min: formData.get("duration_min"),
    repeat_weeks: formData.get("repeat_weeks") ?? 1,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const first = new Date(istInputToIso(parsed.data.starts_at));
  if (first.getTime() < Date.now() + 60 * 60 * 1000) return { error: "Slots must start at least 1 hour from now." };

  const rows = Array.from({ length: parsed.data.repeat_weeks }, (_, i) => ({
    interviewer_id: profile.id,
    starts_at: new Date(first.getTime() + i * 7 * 24 * 60 * 60 * 1000).toISOString(),
    duration_min: parsed.data.duration_min,
  }));

  const { error } = await db().from("slots").upsert(rows, { onConflict: "interviewer_id,starts_at", ignoreDuplicates: true });
  if (error) return { error: "Could not add the slot. Please try again." };
  revalidatePath("/interviewer");
  return { ok: rows.length === 1 ? "Slot added." : `${rows.length} weekly slots added.` };
}

export async function deleteSlot(formData: FormData) {
  const profile = await getCurrentProfile();
  const id = String(formData.get("slotId") ?? "");
  if (!profile || !z.string().uuid().safeParse(id).success) return;

  const supabase = db();
  // Only delete slots that never had a booking (bookings keep their slot for history).
  const { count } = await supabase.from("bookings").select("id", { count: "exact", head: true }).eq("slot_id", id);
  if (count && count > 0) return;
  await supabase.from("slots").delete().eq("id", id).eq("interviewer_id", profile.id);
  revalidatePath("/interviewer");
}

const feedbackSchema = z.object({
  bookingId: z.string().uuid(),
  problem_solving: z.coerce.number().int().min(1).max(10),
  communication: z.coerce.number().int().min(1).max(10),
  code_quality: z.coerce.number().int().min(1).max(10),
  cs_fundamentals: z.coerce.number().int().min(1).max(10),
  verdict: z.enum(["strong_hire", "hire", "lean_no", "no_hire"]),
  strengths: z.string().trim().min(20, "Write at least a sentence or two on what went well").max(3000),
  improvements: z.string().trim().min(20, "Write at least a sentence or two on what to improve").max(3000),
  action_plan: z.string().trim().min(20, "Give them a short practice plan").max(3000),
});

export async function submitFeedback(_: FormState, formData: FormData): Promise<FormState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Please log in again." };

  const parsed = feedbackSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;

  const b = await getBookingDetails(d.bookingId);
  if (!b || b.interviewer_id !== profile.id) return { error: "Not allowed." };
  if (!["confirmed", "completed"].includes(b.status)) return { error: "Feedback can only be given for confirmed sessions." };
  if (new Date(b.slot.starts_at).getTime() > Date.now()) return { error: "You can submit feedback once the session has started." };

  const overall = Math.round(((d.problem_solving + d.communication + d.code_quality + d.cs_fundamentals) / 4) * 10) / 10;
  const supabase = db();
  const { error } = await supabase.from("feedback_reports").upsert(
    {
      booking_id: b.id,
      interviewer_id: profile.id,
      student_id: b.student_id,
      problem_solving: d.problem_solving,
      communication: d.communication,
      code_quality: d.code_quality,
      cs_fundamentals: d.cs_fundamentals,
      overall,
      verdict: d.verdict,
      strengths: d.strengths,
      improvements: d.improvements,
      action_plan: d.action_plan,
    },
    { onConflict: "booking_id" }
  );
  if (error) return { error: "Could not save the report. Please try again." };

  const firstTime = b.status !== "completed";
  await supabase.from("bookings").update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", b.id);

  if (firstTime) {
    await sendEmail({
      to: b.student.email,
      subject: "Your Mockly feedback report is ready",
      text: `Hi ${b.student.full_name ?? "there"},\n\n${b.interviewer.profile.full_name} has written your report for the ${trackLabel(b.track)} mock on ${formatDateTime(b.slot.starts_at)}.\n\nOverall score: ${overall}/10\n\nRead it here: ${siteUrl()}/dashboard/bookings/${b.id}\n\nTeam Mockly`,
    });
  }
  revalidatePath("/interviewer");
  revalidatePath(`/interviewer/sessions/${b.id}`);
  return { ok: firstTime ? "Report sent to the student." : "Report updated." };
}

export async function markNoShow(formData: FormData) {
  const profile = await getCurrentProfile();
  const id = String(formData.get("bookingId") ?? "");
  if (!profile || !z.string().uuid().safeParse(id).success) return;
  const b = await getBookingDetails(id);
  if (!b || b.interviewer_id !== profile.id || b.status !== "confirmed") return;
  // Only after the start time + 10 minutes.
  if (Date.now() < new Date(b.slot.starts_at).getTime() + 10 * 60 * 1000) return;

  await db().from("bookings").update({ status: "no_show", updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/interviewer/sessions/${id}`);
  revalidatePath("/interviewer");
}
