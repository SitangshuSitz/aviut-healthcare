import Link from "next/link";
import { SaveJobButton } from "@/components/SaveJobButton";
import { ApplicationBadge } from "@/components/ui";
import { employmentTypeLabel, formatSalary, shiftLabel } from "@/lib/labels";

export type JobListItemData = {
  id: string;
  title: string;
  specialty: string;
  location: string;
  employmentType: string;
  freshersWelcome: boolean;
  department?: string | null;
  shift?: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  status: string;
  createdAt: Date;
  employer: { companyName: string };
};

function postedAgo(date: Date) {
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${date.toLocaleDateString("en-IN")}`;
}

/** One job row. Save button and "applied" badge are only shown to logged-in students. */
export function JobListItem({
  job,
  saved,
  applicationStatus,
  showStudentActions,
}: {
  job: JobListItemData;
  saved?: boolean;
  applicationStatus?: string | null;
  showStudentActions?: boolean;
}) {
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  return (
    <div className="panel flex flex-wrap items-center justify-between gap-3 transition hover:border-brand-blue">
      <Link href={`/jobs/${job.id}`} className="min-w-0 flex-1">
        <p className="font-semibold text-brand-navy">
          {job.title}
          {job.status !== "OPEN" && <span className="badge ml-2 bg-slate-100 text-slate-500">Closed</span>}
        </p>
        <p className="text-sm text-slate-500">
          {job.employer.companyName} · {job.location}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="badge bg-slate-100 text-slate-600">{employmentTypeLabel(job.employmentType)}</span>
          <span className="badge bg-slate-100 text-slate-600">{job.specialty}</span>
          {job.department && <span className="badge bg-slate-100 text-slate-600">{job.department}</span>}
          {shiftLabel(job.shift) && <span className="badge bg-slate-100 text-slate-600">{shiftLabel(job.shift)}</span>}
          {job.freshersWelcome && <span className="badge bg-brand-green/15 text-brand-green">Freshers welcome</span>}
          {salary && <span className="font-medium text-brand-blue">{salary}</span>}
          <span className="text-slate-400">· {postedAgo(job.createdAt)}</span>
        </div>
      </Link>
      {showStudentActions && (
        <div className="flex items-center gap-2">
          {applicationStatus && <ApplicationBadge status={applicationStatus} />}
          <SaveJobButton jobId={job.id} initialSaved={!!saved} compact />
        </div>
      )}
    </div>
  );
}
