import Link from "next/link";
import { ApplicationStatusSelect } from "@/components/ApplicationStatusSelect";
import { CredentialChips, PipelineSteps } from "@/components/pipeline";
import { formatDate, formatDateTime } from "@/lib/labels";
import { Icon } from "@/components/Icon";

export type ApplicantCardData = {
  id: string;
  status: string;
  createdAt: Date;
  job?: { id: string; title: string };
  interviews?: { status: string; scheduledAt: Date | null }[];
  jobSeeker: {
    headline: string | null;
    specialty: string | null;
    yearsExperience: number | null;
    college: string | null;
    graduationYear: number | null;
    location: string | null;
    user: { name: string };
    credentials: {
      id: string;
      type: string;
      name: string;
      expiresAt: Date | null;
    }[];
  };
};

/** Compact row for applicant lists. Full details live on /employer/applications/[id]. */
export function ApplicantCard({ app }: { app: ApplicantCardData }) {
  const s = app.jobSeeker;
  const facts = [
    s.specialty,
    s.yearsExperience ? `${s.yearsExperience} yr${s.yearsExperience === 1 ? "" : "s"} exp.` : "Fresher",
    s.college ? `${s.college}${s.graduationYear ? ` ('${String(s.graduationYear).slice(-2)})` : ""}` : null,
    s.location,
  ].filter(Boolean);
  const nextInterview = app.interviews?.find((i) => i.status === "CONFIRMED" && i.scheduledAt && i.scheduledAt > new Date());
  const waitingForSlot = app.interviews?.some((i) => i.status === "PROPOSED");
  const ended = ["REJECTED", "WITHDRAWN", "DECLINED"].includes(app.status);

  return (
    <div className={`panel ${ended ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {app.job && (
            <Link href={`/employer/jobs/${app.job.id}`} className="text-xs font-bold uppercase tracking-[0.12em] text-brand-red hover:underline">
              {app.job.title}
            </Link>
          )}
          <Link href={`/employer/applications/${app.id}`} className="block font-semibold text-brand-navy hover:text-brand-blue">
            {s.user.name}
          </Link>
          {s.headline && <p className="text-sm text-slate-600">{s.headline}</p>}
          <p className="mt-0.5 text-xs text-slate-500">{facts.join(" · ")}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ApplicationStatusSelect
            applicationId={app.id}
            status={app.status}
            interviewDone={!!app.interviews?.some((i) => i.status === "COMPLETED")}
          />
          <span className="text-xs text-slate-400">Applied {formatDate(app.createdAt)}</span>
        </div>
      </div>

      <div className="mt-3">
        <CredentialChips credentials={s.credentials} />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="w-full max-w-[400px]">
          <PipelineSteps status={app.status} compact />
        </div>
        <div className="flex items-center gap-3 text-xs">
          {nextInterview && <span className="inline-flex items-center gap-1 text-slate-600"><Icon name="calendar" className="h-3.5 w-3.5" /> Interview {formatDateTime(nextInterview.scheduledAt!)}</span>}
          {waitingForSlot && <span className="text-slate-500">Waiting for candidate to pick a time</span>}
          <Link href={`/employer/applications/${app.id}`} className="btn-primary px-3 py-1.5 text-xs">
            Open →
          </Link>
        </div>
      </div>
    </div>
  );
}
