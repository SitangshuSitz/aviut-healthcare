import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AppPage, ApplicationBadge, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { requireJobSeeker, isGoldActive } from "@/lib/access";
import { employmentTypeLabel, formatSalary, profileCompleteness, statusInfo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function JobSeekerDashboard() {
  const { user, profile } = await requireJobSeeker();
  const gold = isGoldActive(profile);
  const completeness = profileCompleteness(profile);

  const [applications, statusCounts, savedCount] = await Promise.all([
    prisma.application.findMany({
      where: { jobSeekerId: profile.id },
      include: { job: { include: { employer: { select: { companyName: true } } } } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: { jobSeekerId: profile.id },
      _count: true,
    }),
    prisma.savedJob.count({ where: { jobSeekerId: profile.id } }),
  ]);
  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const active = count("APPLIED") + count("SHORTLISTED");

  // Recommended: open jobs matching their specialty (or freshers-friendly jobs if no specialty yet)
  const recommended = await prisma.job.findMany({
    where: {
      status: "OPEN",
      applications: { none: { jobSeekerId: profile.id } },
      ...(profile.specialty
        ? {
            OR: [
              { specialty: { contains: profile.specialty, mode: "insensitive" } },
              { title: { contains: profile.specialty, mode: "insensitive" } },
            ],
          }
        : { freshersWelcome: true }),
    },
    include: { employer: { select: { companyName: true } } },
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  const { name } = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true } });
  const firstName = name.split(" ")[0] || "there";

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <PageHeader
          title={
            <>
              Hi, {firstName}
              {gold && <span className="badge ml-2 bg-brand-gold/15 align-middle text-brand-gold">Gold Member</span>}
            </>
          }
          subtitle={profile.headline ?? "Here's what's happening with your job search."}
          actions={
            <Link href="/jobseeker/jobs" className="btn-primary">
              Find jobs
            </Link>
          }
        />

        {completeness.percent < 100 && (
          <div className="panel mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-brand-navy">Your profile is {completeness.percent}% complete</p>
                <p className="text-sm text-slate-500">
                  Companies respond more to complete profiles. Still missing: {completeness.missing.join(", ")}.
                </p>
              </div>
              <Link href="/jobseeker/profile" className="btn-secondary">
                Complete profile
              </Link>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-green" style={{ width: `${completeness.percent}%` }} />
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="In progress" value={active} hint="Applied or shortlisted" href="/jobseeker/applications" />
          <StatCard label="Shortlisted" value={count("SHORTLISTED")} tone="blue" href="/jobseeker/applications" />
          <StatCard label="Offers / hired" value={count("HIRED")} tone="green" href="/jobseeker/applications" />
          <StatCard label="Saved jobs" value={savedCount} tone="gold" href="/jobseeker/saved" />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brand-navy">Recent applications</h2>
              <Link href="/jobseeker/applications" className="text-sm text-brand-blue">
                View all
              </Link>
            </div>
            {applications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                text="Find a job you like and apply in one click."
                action={{ href: "/jobseeker/jobs", label: "Browse jobs" }}
              />
            ) : (
              <div className="space-y-2">
                {applications.map((app) => (
                  <Link key={app.id} href={`/jobs/${app.job.id}`} className="panel flex items-center justify-between gap-3 py-4 hover:border-brand-blue">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-navy">{app.job.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {app.job.employer.companyName} · {statusInfo(app.status).studentHint}
                      </p>
                    </div>
                    <ApplicationBadge status={app.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brand-navy">
                {profile.specialty ? "Recommended for you" : "Open to freshers"}
              </h2>
              <Link href="/jobseeker/jobs" className="text-sm text-brand-blue">
                See all jobs
              </Link>
            </div>
            {recommended.length === 0 ? (
              <EmptyState
                title="No matches right now"
                text={
                  profile.specialty
                    ? "We'll show jobs matching your specialty here as companies post them."
                    : "Add your specialty to your profile to get better recommendations."
                }
              />
            ) : (
              <div className="space-y-2">
                {recommended.map((job) => (
                  <Link key={job.id} href={`/jobs/${job.id}`} className="panel block py-4 hover:border-brand-blue">
                    <p className="font-semibold text-brand-navy">{job.title}</p>
                    <p className="text-xs text-slate-500">
                      {job.employer.companyName} · {job.location} · {employmentTypeLabel(job.employmentType)}
                      {formatSalary(job.salaryMin, job.salaryMax) && ` · ${formatSalary(job.salaryMin, job.salaryMax)}`}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {!gold && (
          <div className="panel mt-8 flex flex-wrap items-center justify-between gap-3 border-brand-gold/40 bg-brand-gold/5">
            <div>
              <p className="font-semibold text-brand-navy">Want to contact companies directly?</p>
              <p className="text-sm text-slate-600">Gold members see employer email and phone on every job.</p>
            </div>
            <Link href="/jobseeker/billing" className="btn-gold">
              See Gold
            </Link>
          </div>
        )}
      </AppPage>
    </div>
  );
}
