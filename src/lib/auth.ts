import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/supabase/admin";
import type { InterviewerProfile, Profile, Role } from "@/lib/types";

/** The logged-in user's profile, or null. */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await db().from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data) return data as Profile;

  // The sign-up trigger normally creates this row; create it if it is missing.
  const { data: created } = await db()
    .from("profiles")
    .upsert({ id: user.id, email: user.email ?? "", full_name: user.user_metadata?.full_name ?? null })
    .select("*")
    .single();
  return (created as Profile) ?? null;
}

/** Redirects to /login when signed out, and to onboarding until the profile is complete. */
export async function requireProfile(next = "/dashboard"): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!profile.full_name || !profile.phone) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return profile;
}

export async function requireRole(roles: Role[], next = "/dashboard"): Promise<Profile> {
  const profile = await requireProfile(next);
  if (!roles.includes(profile.role)) redirect("/dashboard");
  return profile;
}

export async function getInterviewerProfile(id: string): Promise<InterviewerProfile | null> {
  const { data } = await db().from("interviewer_profiles").select("*").eq("id", id).maybeSingle();
  return (data as InterviewerProfile) ?? null;
}
