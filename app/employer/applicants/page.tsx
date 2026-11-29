import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { ApplicantCard } from "@/components/ApplicantCard";
import { AppPage, EmptyState, PageHeader, SubscriptionRequired } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { APPLICATION_STATUS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

const FILTERS = ["ALL", "APPLIED", "SHORTLISTED", "HIRED", "REJECTED", "WITHDRAWN"] as const;
const FILTER_LABEL: Record<string, string> = { ALL: "All", APPLIED: "To review" };

export default async function AllApplicantsPage({
  searchParams,
}: {
  searchParams: { status?: string; job?: string };
}) {
  const { profile } = await requireEmployer();
  const active = isSubscriptionActive(profile);
  const status = FILTERS.includes(searchParams.status as any) ? searchParams.status! : "ALL";

  const jobs = await prisma.job.findMany({
    where: { employerId: profile.id },
    select: { id: true, title: true },
    orderBy: { createdAt: "desc" },
  });
  const jobId = jobs.some((j) => j.id === searchParams.job) ? searchParams.job : undefined;

  const where = {
    job: { employerId: profile.id },
    ...(jobId ? { jobId } : {}),
  };

  const [counts, applications] = await Promise.all([
    prisma.application.groupBy({ by: ["status"], where, _count: true }),
    active
      ? prisma.application.findMany({
          where: { ...where, ...(status !== "ALL" ? { status } : {}) },
          include: {
            job: { select: { id: true, title: true } },
            jobSeeker: { include: { user: { select: { name: true, email: true } } } },
          },
          orderBy: { createdAt: "desc" },
          take: 200,
        })
      : Promise.resolve([]),
  ]);
  const countFor = (s: string) =>
    s === "ALL" ? counts.reduce((n, c) => n + c._count, 0) : counts.find((c) => c.status === s)?._count ?? 0;

  const href = (next: { status?: string; job?: string }) => {
    const p = new URLSearchParams();
    const s = next.status ?? status;
    const j = "job" in next ? next.job : jobId;
    if (s !== "ALL") p.set("status", s);
    if (j) p.set("job", j);
    const q = p.toString();
    return `/employer/applicants${q ? `?${q}` : ""}`;
  };

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <PageHeader title="Applicants" subtitle="Everyone who applied to your jobs, in one place." />

        {!active ? (
          <div className="mt-6">
            <SubscriptionRequired what="see applicant details and manage applications" />
          </div>
        ) : (
          <>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((f) => (
                  <Link
                    key={f}
                    href={href({ status: f })}
                    className={`badge whitespace-nowrap px-3 py-1.5 text-sm ${
                      status === f
                        ? "bg-brand-navy text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-blue"
                    }`}
                  >
                    {FILTER_LABEL[f] ?? APPLICATION_STATUS[f].label} ({countFor(f)})
                  </Link>
                ))}
              </div>

              {jobs.length > 1 && (
                <form method="get" className="flex items-center gap-2">
                  {status !== "ALL" && <input type="hidden" name="status" value={status} />}
                  <select name="job" defaultValue={jobId ?? ""} className="input w-auto py-1.5 text-sm">
                    <option value="">All jobs</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn-secondary py-1.5">
                    Filter
                  </button>
                </form>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {applications.length === 0 ? (
                <EmptyState
                  title={status === "ALL" ? "No applicants yet" : "No applicants with this status"}
                  text={
                    status === "ALL"
                      ? "Applicants show up here as soon as candidates apply to your jobs."
                      : undefined
                  }
                />
              ) : (
                applications.map((app) => <ApplicantCard key={app.id} app={app} />)
              )}
            </div>
          </>
        )}
      </AppPage>
    </div>
  );
}
