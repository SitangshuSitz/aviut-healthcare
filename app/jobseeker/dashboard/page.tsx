import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AppPage, ApplicationBadge, DashboardHero, EmptyState, StatCard } from "@/components/ui";
import { requireJobSeeker, isGoldActive } from "@/lib/access";
import { ACTIVE_STATUSES, employmentTypeLabel, formatDateTime, formatSalary, profileCompleteness, statusInfo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function JobSeekerDashboard() {
  const { user, profile } = await requireJobSeeker();
  const gold = isGoldActive(profile);
  // All dashboard queries run at the same time (each one is a round trip to the database)
  const [applications, statusCounts, savedCount, credentialCount, actionItems, upcoming, recommended] = await Promise.all([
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
    prisma.credential.count({ where: { jobSeekerId: profile.id } }),
    // Things waiting on the candidate: interview times to pick, offers to answer
    prisma.application.findMany({
      where: {
        jobSeekerId: profile.id,
        OR: [{ interviews: { some: { status: "PROPOSED" } } }, { status: "OFFERED", offer: { status: "SENT" } }],
      },
      include: { job: { select: { title: true, employer: { select: { companyName: true } } } } },
    }),
    prisma.interview.findMany({
      where: { status: "CONFIRMED", scheduledAt: { gte: new Date() }, application: { jobSeekerId: profile.id } },
      include: { application: { select: { id: true, job: { select: { title: true, employer: { select: { companyName: true } } } } } } },
      orderBy: { scheduledAt: "asc" },
      take: 3,
    }),
    // Recommended: open jobs matching their specialty (or freshers-friendly jobs if no specialty yet)
    prisma.job.findMany({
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
    }),
  ]);
  const completeness = profileCompleteness({ ...profile, credentialCount });
  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const active = ACTIVE_STATUSES.reduce((n, s) => n + count(s), 0);

  const firstName = profile.user.name.split(" ")[0] || "there";

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <DashboardHero
          eyebrow={gold ? "Gold member" : "Your job search"}
          title={`Hi, ${firstName}`}
          subtitle={profile.headline ?? "Here's what's happening with your job search."}
          actions={
            <Link href="/jobseeker/jobs" className="btn bg-white text-brand-navy hover:bg-brand-sun">
              Find jobs
            </Link>
          }
        />

        {actionItems.length > 0 && (
          <div className="panel mt-6 border-brand-gold/50 bg-brand-gold/5">
            <p className="font-semibold text-brand-navy">Action needed</p>
            <ul className="mt-2 space-y-1.5">
              {actionItems.map((a) => (
                <li key={a.id}>
                  <Link href={`/jobseeker/applications/${a.id}`} className="text-sm text-brand-navy hover:text-brand-blue">
                    {a.status === "OFFERED" ? "Respond to your offer from " : "Pick an interview time with "}
                    <strong>{a.job.employer.companyName}</strong> ({a.job.title}) →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {upcoming.length > 0 && (
          <div className="panel mt-6">
            <p className="font-semibold text-brand-navy">Upcoming interviews</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {upcoming.map((i) => (
                <li key={i.id}>
                  <Link href={`/jobseeker/applications/${i.application.id}`} className="hover:text-brand-blue">
                    <span className="font-medium text-brand-navy">{formatDateTime(i.scheduledAt!)}</span>
                    <span className="text-slate-600">
                      {" "}
                      · {i.application.job.employer.companyName} · {i.application.job.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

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
          <StatCard label="Interviews" value={count("INTERVIEW")} tone="blue" href="/jobseeker/applications" />
          <StatCard label="Offers / hired" value={count("OFFERED") + count("HIRED")} tone="green" href="/jobseeker/applications" />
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
                  <Link key={app.id} href={`/jobseeker/applications/${app.id}`} className="panel flex items-center justify-between gap-3 py-4 hover:border-brand-blue">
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
