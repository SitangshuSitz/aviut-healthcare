import Link from "next/link";
import { ApplicationStatusSelect } from "@/components/ApplicationStatusSelect";
import { EmployerNote } from "@/components/EmployerNote";
import { splitSkills } from "@/lib/labels";

export type ApplicantCardData = {
  id: string;
  status: string;
  coverNote: string | null;
  employerNote: string | null;
  createdAt: Date;
  job?: { id: string; title: string };
  jobSeeker: {
    headline: string | null;
    specialty: string | null;
    yearsExperience: number | null;
    phone: string | null;
    college: string | null;
    graduationYear: number | null;
    location: string | null;
    skills: string | null;
    resumeUrl: string | null;
    user: { name: string; email: string };
  };
};

export function ApplicantCard({ app }: { app: ApplicantCardData }) {
  const s = app.jobSeeker;
  const facts = [
    s.specialty,
    s.yearsExperience != null ? `${s.yearsExperience} yr${s.yearsExperience === 1 ? "" : "s"} experience` : null,
    s.college ? `${s.college}${s.graduationYear ? ` ('${String(s.graduationYear).slice(-2)})` : ""}` : null,
    s.location,
  ].filter(Boolean);
  const skills = splitSkills(s.skills);

  return (
    <div className={`panel ${app.status === "WITHDRAWN" ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-brand-navy">{s.user.name}</p>
          {s.headline && <p className="text-sm text-slate-600">{s.headline}</p>}
          {facts.length > 0 && <p className="mt-0.5 text-xs text-slate-500">{facts.join(" · ")}</p>}
          <p className="mt-1 text-sm">
            <a href={`mailto:${s.user.email}`} className="text-brand-blue hover:underline">
              {s.user.email}
            </a>
            {s.phone && (
              <>
                {" · "}
                <a href={`tel:${s.phone}`} className="text-brand-blue hover:underline">
                  {s.phone}
                </a>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ApplicationStatusSelect applicationId={app.id} status={app.status} />
          <span className="text-xs text-slate-400">Applied {app.createdAt.toLocaleDateString("en-IN")}</span>
        </div>
      </div>

      {app.job && (
        <p className="mt-2 text-xs text-slate-500">
          For:{" "}
          <Link href={`/employer/jobs/${app.job.id}`} className="font-medium text-brand-blue hover:underline">
            {app.job.title}
          </Link>
        </p>
      )}

      {skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skills.map((sk) => (
            <span key={sk} className="badge bg-slate-100 text-slate-600">
              {sk}
            </span>
          ))}
        </div>
      )}

      {app.coverNote && (
        <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          <span className="block text-xs font-medium text-slate-400">Cover note</span>
          {app.coverNote}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="min-w-[240px] flex-1">
          <EmployerNote applicationId={app.id} initialNote={app.employerNote} />
        </div>
        {s.resumeUrl ? (
          <a href={s.resumeUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary px-3 py-1.5 text-xs">
            View résumé ↗
          </a>
        ) : (
          <span className="text-xs text-slate-400">No résumé link</span>
        )}
      </div>
    </div>
  );
}
