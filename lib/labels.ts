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

/** Statuses an employer can set. WITHDRAWN is set only by the candidate. */
export const EMPLOYER_APPLICATION_STATUSES = ["APPLIED", "SHORTLISTED", "REJECTED", "HIRED"] as const;

export const APPLICATION_STATUS: Record<string, { label: string; className: string; studentHint: string }> = {
  APPLIED: {
    label: "Applied",
    className: "bg-slate-100 text-slate-600",
    studentHint: "Sent. The company hasn't reviewed it yet.",
  },
  SHORTLISTED: {
    label: "Shortlisted",
    className: "bg-brand-blue/10 text-brand-blue",
    studentHint: "Good news: the company is interested.",
  },
  REJECTED: {
    label: "Not selected",
    className: "bg-brand-red/10 text-brand-red",
    studentHint: "The company went with other candidates.",
  },
  HIRED: {
    label: "Hired",
    className: "bg-brand-green/15 text-brand-green",
    studentHint: "Congratulations!",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-slate-100 text-slate-400",
    studentHint: "You withdrew this application.",
  },
};

export function statusInfo(status: string) {
  return APPLICATION_STATUS[status] ?? { label: status, className: "bg-slate-100 text-slate-600", studentHint: "" };
}

export const JOB_STATUS: Record<string, { label: string; className: string }> = {
  OPEN: { label: "Open", className: "bg-brand-green/15 text-brand-green" },
  CLOSED: { label: "Closed", className: "bg-slate-100 text-slate-500" },
  DRAFT: { label: "Draft", className: "bg-brand-gold/15 text-brand-gold" },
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
  ];
  const done = checks.filter((c) => c.done).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter((c) => !c.done).map((c) => c.label) };
}
