import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ApplicantCard } from "@/components/ApplicantCard";
import { JobStatusToggle } from "@/components/JobStatusToggle";
import { AppPage, EmptyState, JobStatusBadge, SubscriptionRequired } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { employmentTypeLabel, formatSalary, shiftLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { applicantCardInclude } from "@/lib/pipeline";

export default async function EmployerJobDetail({ params }: { params: { id: string } }) {
  const { profile } = await requireEmployer();

  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: { _count: { select: { applications: true } } },
  });
  if (!job || job.employerId !== profile.id) notFound();

  const active = isSubscriptionActive(profile);

  const applications = active
    ? await prisma.application.findMany({
        where: { jobId: job.id },
        include: applicantCardInclude,
        orderBy: { createdAt: "desc" },
      })
    : [];
  // Finished applications (not selected / withdrawn / declined) go last
  const ended = (s: string) => Number(["REJECTED", "WITHDRAWN", "DECLINED"].includes(s));
  applications.sort((a, b) => ended(a.status) - ended(b.status));
  const salary = formatSalary(job.salaryMin, job.salaryMax);

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <Link href="/employer/dashboard" className="text-sm text-brand-blue">
          ← Back to dashboard
        </Link>

        <div className="panel mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-brand-navy">
                {job.title} <JobStatusBadge status={job.status} />
              </h1>
              <p className="text-sm text-slate-500">
                {job.specialty} · {job.location} · {employmentTypeLabel(job.employmentType)}
                {job.department && ` · ${job.department}`}
                {shiftLabel(job.shift) && ` · ${shiftLabel(job.shift)}`}
                {job.freshersWelcome && " · Freshers welcome"}
                {salary && ` · ${salary}`}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Posted {job.createdAt.toLocaleDateString("en-IN")} · Last edited {job.updatedAt.toLocaleDateString("en-IN")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/jobs/${job.id}`} className="btn-soft" target="_blank">
                View as candidate ↗
              </Link>
              <Link href={`/employer/jobs/${job.id}/edit`} className="btn-soft">
                Edit
              </Link>
              <JobStatusToggle jobId={job.id} status={job.status} />
            </div>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-brand-blue">Show job description</summary>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{job.description}</p>
          </details>
        </div>

        <h2 className="mb-3 mt-8 text-lg font-semibold text-brand-navy">Applicants ({job._count.applications})</h2>

        {!active ? (
          <SubscriptionRequired what="see applicant names and contact details for this job" />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applicants yet"
            text={
              job.status === "OPEN"
                ? "Applicants will appear here. Share the job link to get more candidates."
                : "This job is closed. Reopen it to accept applications."
            }
          />
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <ApplicantCard key={app.id} app={{ ...app, job: undefined }} />
            ))}
          </div>
        )}
      </AppPage>
    </div>
  );
}
