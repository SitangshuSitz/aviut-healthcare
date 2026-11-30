// Display labels and badge colours shared by the student and company views.

export const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "CONTRACT", label: "Contract" },
  { value: "LOCUM", label: "Locum" },
  { value: "PER_DIEM", label: "Per Diem" },
] as const;

export const EMPLOYMENT_TYPE_VALUES = EMPLOYMENT_TYPES.map((t) => t.value) as [string, ...string[]];

export function employmentTypeLabel(value: string) {
  return EMPLOYMENT_TYPES.find((t) => t.value === value)?.label ?? value.replace("_", " ");
}

/** Hiring pipeline, in order. */
export const PIPELINE = ["APPLIED", "SCREENING", "INTERVIEW", "OFFERED", "HIRED"] as const;
/** Statuses where the candidate is still in the process. */
export const ACTIVE_STATUSES = ["APPLIED", "SCREENING", "INTERVIEW", "OFFERED"];
/**
 * Status changes a company can make by hand, from each stage. The pipeline is strict:
 * - INTERVIEW is reached only by scheduling an interview (allowed from SCREENING),
 * - OFFERED only by sending an offer (allowed after an interview is marked done),
 * - HIRED by the candidate accepting, or the company confirming from OFFERED.
 */
export const EMPLOYER_MOVES: Record<string, string[]> = {
  APPLIED: ["SCREENING", "REJECTED"],
  SCREENING: ["APPLIED", "REJECTED"],
  INTERVIEW: ["SCREENING", "REJECTED"],
  OFFERED: ["HIRED", "REJECTED"],
  REJECTED: ["SCREENING"],
  HIRED: [],
  WITHDRAWN: [],
  DECLINED: [],
};

/** Wording for each manual move in the status dropdown. */
export const MOVE_LABEL: Record<string, string> = {
  APPLIED: "Back to Applied",
  SCREENING: "Move to Screening",
  REJECTED: "Not selected",
  HIRED: "Mark as hired",
};
/** Statuses where the candidate can still withdraw. */
export const WITHDRAWABLE_STATUSES = ["APPLIED", "SCREENING", "INTERVIEW"];

export const APPLICATION_STATUS: Record<string, { label: string; className: string; studentHint: string }> = {
  APPLIED: {
    label: "Applied",
    className: "bg-slate-100 text-slate-700 border-slate-300",
    studentHint: "Sent. The company hasn't reviewed it yet.",
  },
  SCREENING: {
    label: "Screening",
    className: "bg-sky-50 text-sky-800 border-sky-300",
    studentHint: "The company is reviewing your profile.",
  },
  INTERVIEW: {
    label: "Interview",
    className: "bg-indigo-50 text-indigo-800 border-indigo-300",
    studentHint: "You're invited to interview.",
  },
  OFFERED: {
    label: "Offer",
    className: "bg-amber-50 text-amber-800 border-amber-300",
    studentHint: "You have a job offer. Please respond.",
  },
  HIRED: {
    label: "Hired",
    className: "bg-emerald-50 text-emerald-800 border-emerald-300",
    studentHint: "Congratulations!",
  },
  REJECTED: {
    label: "Not selected",
    className: "bg-slate-100 text-slate-500",
    studentHint: "The company went with other candidates.",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-slate-100 text-slate-400",
    studentHint: "You withdrew this application.",
  },
  DECLINED: {
    label: "Offer declined",
    className: "bg-slate-100 text-slate-500",
    studentHint: "You declined the offer.",
  },
};

export function statusInfo(status: string) {
  return APPLICATION_STATUS[status] ?? { label: status, className: "bg-slate-100 text-slate-600", studentHint: "" };
}

export const JOB_STATUS: Record<string, { label: string; className: string }> = {
  OPEN: { label: "Open", className: "bg-emerald-50 text-emerald-800" },
  CLOSED: { label: "Closed", className: "bg-slate-100 text-slate-500" },
  DRAFT: { label: "Draft", className: "bg-amber-50 text-amber-800" },
};

export function formatSalary(min: number | null, max: number | null) {
  const f = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  if (min && max) return `${f(min)} – ${f(max)}/mo`;
  if (min) return `From ${f(min)}/mo`;
  if (max) return `Up to ${f(max)}/mo`;
  return null;
}

export function splitSkills(skills: string | null | undefined) {
  return (skills ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Fields that make up the student profile-completeness score. */
export function profileCompleteness(p: {
  headline: string | null;
  specialty: string | null;
  phone: string | null;
  college: string | null;
  location: string | null;
  skills: string | null;
  about: string | null;
  resumeUrl: string | null;
  credentialCount?: number;
}) {
  const checks = [
    { label: "Headline", done: !!p.headline },
    { label: "Specialty", done: !!p.specialty },
    { label: "Phone number", done: !!p.phone },
    { label: "College / institute", done: !!p.college },
    { label: "Location", done: !!p.location },
    { label: "Skills", done: !!p.skills },
    { label: "About you", done: !!p.about },
    { label: "Résumé link", done: !!p.resumeUrl },
    { label: "Licence / certification", done: (p.credentialCount ?? 0) > 0 },
  ];
  const done = checks.filter((c) => c.done).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter((c) => !c.done).map((c) => c.label) };
}

// ---- Jobs: shift & department ----

export const SHIFTS = [
  { value: "DAY", label: "Day shift" },
  { value: "NIGHT", label: "Night shift" },
  { value: "ROTATIONAL", label: "Rotational" },
  { value: "FLEXIBLE", label: "Flexible" },
] as const;

export function shiftLabel(value: string | null | undefined) {
  return SHIFTS.find((s) => s.value === value)?.label ?? null;
}

/** Suggestions for the department field (free text is also allowed). */
export const DEPARTMENTS = [
  "ICU / Critical Care",
  "Emergency",
  "Operation Theatre",
  "General Ward",
  "OPD",
  "Paediatrics / NICU",
  "Obstetrics & Gynaecology",
  "Cardiology",
  "Oncology",
  "Orthopaedics",
  "Dialysis",
  "Laboratory",
  "Radiology",
  "Pharmacy",
  "Physiotherapy / Rehab",
  "Administration",
];

// ---- Interviews & offers ----

export const INTERVIEW_MODES = [
  { value: "IN_PERSON", label: "In person" },
  { value: "PHONE", label: "Phone" },
  { value: "VIDEO", label: "Video call" },
] as const;

export function interviewModeLabel(value: string) {
  return INTERVIEW_MODES.find((m) => m.value === value)?.label ?? value;
}

export function formatDateTime(d: Date | string) {
  return new Date(d).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

// ---- Credentials ----

export const CREDENTIAL_TYPES = [
  { value: "REGISTRATION", label: "Council registration / licence" },
  { value: "CERTIFICATION", label: "Certification (BLS, ACLS...)" },
  { value: "DEGREE", label: "Degree / diploma" },
] as const;

export function credentialTypeLabel(value: string) {
  return CREDENTIAL_TYPES.find((t) => t.value === value)?.label ?? value;
}

/** Common credentials offered as suggestions. */
export const CREDENTIAL_SUGGESTIONS = [
  "Nursing Council registration",
  "NMC / State Medical Council registration",
  "BLS (Basic Life Support)",
  "ACLS (Advanced Cardiac Life Support)",
  "PALS (Paediatric Advanced Life Support)",
  "NRP (Neonatal Resuscitation)",
  "B.Sc Nursing",
  "GNM",
  "ANM",
  "MBBS",
  "MD / MS",
  "BPT / MPT",
  "DMLT / BMLT",
  "B.Pharm / D.Pharm",
];

export type CredentialState = "VALID" | "EXPIRING" | "EXPIRED";

/** From the expiry date: expired, expiring within 60 days, or valid (including no expiry). */
export function credentialState(c: { expiresAt: Date | string | null }): CredentialState {
  if (!c.expiresAt) return "VALID";
  const ms = new Date(c.expiresAt).getTime() - Date.now();
  if (ms < 0) return "EXPIRED";
  if (ms < 60 * 86_400_000) return "EXPIRING";
  return "VALID";
}

export const CREDENTIAL_STATE: Record<CredentialState, { label: string; className: string }> = {
  VALID: { label: "Valid", className: "bg-slate-100 text-slate-600" },
  EXPIRING: { label: "Expiring soon", className: "bg-amber-50 text-amber-800" },
  EXPIRED: { label: "Expired", className: "bg-red-50 text-red-700" },
};
