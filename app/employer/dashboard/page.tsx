import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AppPage, DashboardHero, EmptyState, JobStatusBadge, StatCard } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { postingQuota } from "@/lib/billing";
import { employmentTypeLabel, formatDateTime } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function EmployerDashboard() {
  const { profile } = await requireEmployer();
  const active = isSubscriptionActive(profile);
  const quota = active ? await postingQuota(profile) : null;
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);

  const [jobs, statusCounts, newThisWeek, newPerJob, upcomingInterviews] = await Promise.all([
    prisma.job.findMany({
      where: { employerId: profile.id },
      include: { _count: { select: { applications: true } } },
      orderBy: [{ status: "desc" }, { createdAt: "desc" }], // OPEN before CLOSED/DRAFT
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: { job: { employerId: profile.id } },
      _count: true,
    }),
    prisma.application.count({ where: { job: { employerId: profile.id }, createdAt: { gte: weekAgo } } }),
    // "To review" = applications still in APPLIED, per job
    prisma.application.groupBy({
      by: ["jobId"],
      where: { job: { employerId: profile.id }, status: "APPLIED" },
      _count: true,
    }),
    prisma.interview.findMany({
      where: {
        status: "CONFIRMED",
        scheduledAt: { gte: new Date() },
        application: { job: { employerId: profile.id } },
      },
      include: { application: { select: { id: true, jobSeeker: { select: { user: { select: { name: true } } } }, job: { select: { title: true } } } } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
    }),
  ]);

  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const total = statusCounts.reduce((n, c) => n + c._count, 0);
  const toReview = count("APPLIED");
  const toReviewByJob = new Map(newPerJob.map((r) => [r.jobId, r._count]));
  const openJobs = jobs.filter((j) => j.status === "OPEN").length;
  const daysLeft =
    active && profile.subscriptionExpiresAt
      ? Math.max(0, Math.ceil((profile.subscriptionExpiresAt.getTime() - Date.now()) / 86_400_000))
      : 0;

  const profileIncomplete = !profile.about || !profile.city;

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <DashboardHero
          eyebrow="Company dashboard"
          title={profile.companyName}
          subtitle={[profile.city, profile.bedCount ? `${profile.bedCount} beds` : null].filter(Boolean).join(" · ") || undefined}
          actions={
            <>
              {/* "Post a Job" lives in the navbar on every page, so it isn't repeated here */}
              <Link href="/employer/applicants" className="btn bg-white text-brand-navy hover:bg-brand-sun">
                Review applicants
              </Link>
            </>
          }
        />

        {!active ? (
          <div className="panel mt-6 border-brand-gold/50 bg-brand-gold/5">
            <p className="font-semibold text-brand-navy">Subscribe to start hiring</p>
            <p className="mt-1 text-sm text-slate-600">
              You need an active plan to post jobs, see applicant details and search candidates.
            </p>
            <Link href="/employer/billing" className="btn-primary mt-4">
              View plans
            </Link>
          </div>
        ) : (
          daysLeft <= 7 && (
            <div className="panel mt-6 flex flex-wrap items-center justify-between gap-3 border-brand-gold/50 bg-brand-gold/5">
              <p className="text-sm text-brand-navy">
                Your plan ends in <strong>{daysLeft} day{daysLeft === 1 ? "" : "s"}</strong>. Renew to keep your jobs
                visible and keep access to applicants.
              </p>
              <Link href="/employer/billing" className="btn-primary">
                Renew
              </Link>
            </div>
          )
        )}

        {toReview > 0 && (
          <Link
            href="/employer/applicants?status=APPLIED"
            className="panel mt-6 flex items-center justify-between gap-3 border-brand-blue/40 bg-brand-blue/5 hover:border-brand-blue"
          >
            <p className="text-sm text-brand-navy">
              <strong>{toReview}</strong> applicant{toReview === 1 ? " is" : "s are"} waiting for your review
            </p>
            <span className="text-sm font-semibold text-brand-blue">Review now →</span>
          </Link>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Open jobs" value={openJobs} hint={`${jobs.length} total`} />
          <StatCard label="Applicants" value={total} hint={`${newThisWeek} new this week`} href="/employer/applicants" tone="blue" />
          <StatCard label="In interview" value={count("INTERVIEW")} href="/employer/applicants?status=INTERVIEW" tone="gold" />
          <StatCard label="Offers out" value={count("OFFERED")} href="/employer/applicants?status=OFFERED" tone="gold" />
          <StatCard label="Hired" value={count("HIRED")} href="/employer/applicants?status=HIRED" tone="green" />
          <StatCard
            label={quota?.plan ? `${quota.plan.name} plan` : "Plan"}
            value={active ? (quota?.limit != null ? `${quota.used}/${quota.limit}` : `${daysLeft}d`) : "None"}
            hint={
              active
                ? quota?.limit != null
                  ? `posts this billing month · ${daysLeft}d left`
                  : "days left · unlimited posts"
                : "Choose a plan to post jobs"
            }
            href="/employer/billing"
            tone={active ? (quota?.remaining === 0 ? "red" : "navy") : "red"}
          />
        </div>

        {upcomingInterviews.length > 0 && (
          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brand-navy">Upcoming interviews</h2>
              <Link href="/employer/interviews" className="text-sm text-brand-blue">
                All interviews
              </Link>
            </div>
            <div className="panel divide-y divide-slate-100 p-0">
              {upcomingInterviews.map((i) => (
                <Link
                  key={i.id}
                  href={`/employer/applications/${i.application.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-slate-50"
                >
                  <span className="text-sm">
                    <span className="font-semibold text-brand-navy">{i.application.jobSeeker.user.name}</span>
                    <span className="text-slate-500"> · {i.application.job.title}</span>
                  </span>
                  <span className="text-sm font-medium text-brand-navy">{formatDateTime(i.scheduledAt!)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {profileIncomplete && (
          <div className="panel mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Add your city and a short &quot;About&quot; to your company profile. Candidates are more likely to apply.
            </p>
            <Link href="/employer/profile" className="btn-secondary">
              Edit company profile
            </Link>
          </div>
        )}

        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-brand-navy">Your listed jobs</h2>
          {jobs.length === 0 ? (
            <EmptyState
              title="No jobs posted yet"
              text="Post your first opening. It takes about two minutes."
              action={{ href: active ? "/employer/jobs/new" : "/employer/billing", label: "Post a job" }}
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-card">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Job</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Applicants</th>
                    <th className="hidden px-4 py-3 text-right font-medium md:table-cell">To review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => {
                    const pending = toReviewByJob.get(job.id) ?? 0;
                    return (
                      <tr key={job.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <Link href={`/employer/jobs/${job.id}`} className="font-semibold text-brand-navy hover:text-brand-blue">
                            {job.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {job.location} · {employmentTypeLabel(job.employmentType)} · Posted{" "}
                            {job.createdAt.toLocaleDateString("en-IN")}
                          </p>
                        </td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          <JobStatusBadge status={job.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-brand-navy">{job._count.applications}</td>
                        <td className="hidden px-4 py-3 text-right md:table-cell">
                          {pending > 0 ? (
                            <span className="badge bg-brand-blue/10 text-brand-blue">{pending} new</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </AppPage>
    </div>
  );
}
