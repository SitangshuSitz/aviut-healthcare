import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { WithdrawButton } from "@/components/WithdrawButton";
import { AppPage, ApplicationBadge, EmptyState, PageHeader } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { APPLICATION_STATUS, statusInfo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

const FILTERS = ["ALL", "APPLIED", "SHORTLISTED", "HIRED", "REJECTED", "WITHDRAWN"] as const;

export default async function MyApplicationsPage({ searchParams }: { searchParams: { status?: string } }) {
  const { profile } = await requireJobSeeker();
  const filter = FILTERS.includes(searchParams.status as any) ? searchParams.status! : "ALL";

  const applications = await prisma.application.findMany({
    where: { jobSeekerId: profile.id, ...(filter !== "ALL" ? { status: filter } : {}) },
    include: { job: { include: { employer: { select: { companyName: true } } } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <PageHeader title="My applications" subtitle="Track where each application stands." />

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={f === "ALL" ? "/jobseeker/applications" : `/jobseeker/applications?status=${f}`}
              className={`badge whitespace-nowrap px-3 py-1.5 text-sm ${
                filter === f ? "bg-brand-navy text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-blue"
              }`}
            >
              {f === "ALL" ? "All" : APPLICATION_STATUS[f].label}
            </Link>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {applications.length === 0 ? (
            <EmptyState
              title={filter === "ALL" ? "No applications yet" : "Nothing here"}
              text={filter === "ALL" ? "When you apply to a job it will show up here." : undefined}
              action={filter === "ALL" ? { href: "/jobseeker/jobs", label: "Browse jobs" } : undefined}
            />
          ) : (
            applications.map((app) => (
              <div key={app.id} className="panel flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/jobs/${app.job.id}`} className="font-semibold text-brand-navy hover:text-brand-blue">
                    {app.job.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {app.job.employer.companyName} · {app.job.location}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Applied {app.createdAt.toLocaleDateString("en-IN")}
                    {app.updatedAt.getTime() - app.createdAt.getTime() > 60_000 &&
                      ` · Updated ${app.updatedAt.toLocaleDateString("en-IN")}`}
                    {app.job.status !== "OPEN" && " · Job now closed"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <ApplicationBadge status={app.status} />
                  <span className="text-xs text-slate-500">{statusInfo(app.status).studentHint}</span>
                  {["APPLIED", "SHORTLISTED"].includes(app.status) && <WithdrawButton applicationId={app.id} />}
                </div>
              </div>
            ))
          )}
        </div>
      </AppPage>
    </div>
  );
}
