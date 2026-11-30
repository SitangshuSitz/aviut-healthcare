import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { PipelineSteps } from "@/components/pipeline";
import { AppPage, ApplicationBadge, EmptyState, PageHeader } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { ACTIVE_STATUSES, formatDate, formatDateTime } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

const FILTERS = [
  { key: "ACTIVE", label: "In progress" },
  { key: "HIRED", label: "Hired" },
  { key: "CLOSED", label: "Closed" },
  { key: "ALL", label: "All" },
] as const;

function statusWhere(filter: string) {
  if (filter === "ACTIVE") return { status: { in: ACTIVE_STATUSES } };
  if (filter === "HIRED") return { status: "HIRED" };
  if (filter === "CLOSED") return { status: { in: ["REJECTED", "WITHDRAWN", "DECLINED"] } };
  return {};
}

export default async function MyApplicationsPage({ searchParams }: { searchParams: { status?: string } }) {
  const { profile } = await requireJobSeeker();
  const filter = FILTERS.some((f) => f.key === searchParams.status) ? searchParams.status! : "ACTIVE";

  const applications = await prisma.application.findMany({
    where: { jobSeekerId: profile.id, ...statusWhere(filter) },
    include: {
      job: { include: { employer: { select: { companyName: true } } } },
      offer: { select: { status: true } },
      interviews: { where: { status: { in: ["PROPOSED", "CONFIRMED"] } }, select: { status: true, scheduledAt: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <PageHeader title="My applications" subtitle="Track each application from applied to hired." />

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={f.key === "ACTIVE" ? "/jobseeker/applications" : `/jobseeker/applications?status=${f.key}`}
              className={`badge whitespace-nowrap px-3 py-1.5 text-sm ${
                filter === f.key ? "bg-brand-navy text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-blue"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {applications.length === 0 ? (
            <EmptyState
              title={filter === "ACTIVE" ? "Nothing in progress" : "Nothing here"}
              text={filter === "ACTIVE" ? "Applications you send will show up here." : undefined}
              action={filter === "ACTIVE" ? { href: "/jobseeker/jobs", label: "Find jobs" } : undefined}
            />
          ) : (
            applications.map((app) => {
              const pickTime = app.interviews.some((i) => i.status === "PROPOSED");
              const confirmed = app.interviews.find((i) => i.status === "CONFIRMED" && i.scheduledAt);
              const offer = app.status === "OFFERED" && app.offer?.status === "SENT";
              return (
                <Link key={app.id} href={`/jobseeker/applications/${app.id}`} className="panel block hover:border-brand-blue">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-navy">{app.job.title}</p>
                      <p className="text-sm text-slate-500">
                        {app.job.employer.companyName} · {app.job.location}
                      </p>
                    </div>
                    <ApplicationBadge status={app.status} />
                  </div>
                  {(pickTime || offer || confirmed) && (
                    <p className="mt-2 text-sm font-medium">
                      {offer && <span className="text-brand-gold">Offer waiting for your answer →</span>}
                      {pickTime && <span className="text-amber-800">Pick an interview time →</span>}
                      {confirmed && !pickTime && (
                        <span className="text-brand-green">Interview confirmed: {formatDateTime(confirmed.scheduledAt!)}</span>
                      )}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="w-full max-w-[400px]">
                      <PipelineSteps status={app.status} compact />
                    </div>
                    <span className="text-xs text-slate-400">
                      Applied {formatDate(app.createdAt)}
                      {app.job.status !== "OPEN" && " · Job now closed"}
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </AppPage>
    </div>
  );
}
