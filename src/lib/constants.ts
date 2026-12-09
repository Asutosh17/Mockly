export const TRACKS = [
  { id: "dsa", label: "DSA & coding", blurb: "Arrays, strings, trees, graphs and DP, solved live while you explain your thinking." },
  { id: "cs", label: "CS fundamentals", blurb: "OOP, DBMS, operating systems and networks: the theory questions campus drives love." },
  { id: "hr", label: "HR & behavioural", blurb: "“Tell me about yourself”, project deep-dives and situational questions." },
  { id: "frontend", label: "Frontend", blurb: "JavaScript, React, browser basics and a small UI build." },
  { id: "backend", label: "Backend", blurb: "APIs, databases, caching and the basics of system design." },
  { id: "data", label: "Data analyst", blurb: "SQL, Excel, statistics and case-style questions." },
] as const;

export type TrackId = (typeof TRACKS)[number]["id"];

export const trackLabel = (id: string) => TRACKS.find((t) => t.id === id)?.label ?? id;

export const VERDICTS = {
  strong_hire: "Strong hire",
  hire: "Hire",
  lean_no: "Leaning no",
  no_hire: "Not yet",
} as const;

export const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
  expired: "Expired",
  refund_pending: "Refund in progress",
  refunded: "Refunded",
};

/** Minutes a slot is held while the student pays. */
export const HOLD_MINUTES = 10;
/** Students can cancel for a full refund up to this many hours before the start. */
export const CANCEL_CUTOFF_HOURS = 24;
