"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
import { refundBooking } from "@/lib/bookings";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/format";

async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Not allowed");
  return profile;
}

export async function setInterviewerStatus(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const status = z.enum(["approved", "rejected", "paused"]).parse(formData.get("status"));
  const supabase = db();

  await supabase.from("interviewer_profiles").update({ status }).eq("id", id);
  const { data: p } = await supabase.from("profiles").select("email, full_name, role").eq("id", id).single();
  if (p && p.role !== "admin") {
    await supabase.from("profiles").update({ role: status === "approved" ? "interviewer" : "student" }).eq("id", id);
  }
  if (p && status === "approved") {
    await sendEmail({
      to: p.email,
      subject: "You're approved as a Mockly interviewer",
      text: `Hi ${p.full_name ?? "there"},\n\nWelcome aboard! Add the times you're free and students can start booking you:\n${siteUrl()}/interviewer\n\nTeam Mockly`,
    });
  }
  revalidatePath("/admin");
  revalidatePath("/interviewers");
}

export async function retryRefund(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("bookingId"));
  await refundBooking(id, "Retried by admin");
  revalidatePath("/admin");
}

/** For refunds you sent manually (e.g. by UPI) outside Razorpay. */
export async function markRefunded(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("bookingId"));
  await db().from("bookings").update({ status: "refunded", updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin");
}

export async function recordPayout(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      interviewer_id: z.string().uuid(),
      amount_inr: z.coerce.number().int().positive(),
      reference: z.string().trim().max(120).optional(),
    })
    .safeParse({
      interviewer_id: formData.get("interviewer_id"),
      amount_inr: formData.get("amount_inr"),
      reference: formData.get("reference") || undefined,
    });
  if (!parsed.success) return;
  await db().from("payouts").insert({ ...parsed.data, created_by: admin.id });
  revalidatePath("/admin");
}
