export type Role = "student" | "interviewer" | "admin";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  college: string | null;
  grad_year: number | null;
  role: Role;
  created_at: string;
};

export type InterviewerStatus = "pending" | "approved" | "rejected" | "paused";

export type InterviewerProfile = {
  id: string;
  headline: string;
  bio: string;
  company: string | null;
  years_exp: number;
  tracks: string[];
  price_inr: number;
  meeting_link: string | null;
  linkedin_url: string | null;
  status: InterviewerStatus;
  created_at: string;
};

export type Slot = {
  id: string;
  interviewer_id: string;
  starts_at: string;
  duration_min: number;
};

export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show"
  | "expired"
  | "refund_pending"
  | "refunded";

export type Booking = {
  id: string;
  slot_id: string;
  student_id: string;
  interviewer_id: string;
  track: string;
  notes: string;
  status: BookingStatus;
  amount_inr: number;
  hold_expires_at: string;
  meeting_link: string | null;
  razorpay_order_id: string | null;
  created_at: string;
  updated_at: string;
};

export type FeedbackReport = {
  id: string;
  booking_id: string;
  interviewer_id: string;
  student_id: string;
  problem_solving: number;
  communication: number;
  code_quality: number;
  cs_fundamentals: number;
  overall: number;
  verdict: "strong_hire" | "hire" | "lean_no" | "no_hire";
  strengths: string;
  improvements: string;
  action_plan: string;
  created_at: string;
};
