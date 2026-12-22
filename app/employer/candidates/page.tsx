import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Navbar } from "@/components/Navbar";
import { FilterForm, SuggestInput, YearSelect } from "@/components/inputs";
import { AppPage, EmptyState, PageHeader, SubscriptionRequired } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { splitSkills } from "@/lib/labels";
import { CredentialChips } from "@/components/pipeline";
import { MAX, RANGE } from "@/lib/limits";
import { CITIES, SPECIALTIES } from "@/lib/suggestions";
import { prisma } from "@/lib/prisma";

// Only candidates who switched on "Let companies find my profile" appear here.
export default async function FindCandidatesPage({
  searchParams,
}: {
  searchParams: { q?: string; location?: string; college?: string; year?: string; freshers?: string; registered?: string };
}) {
  const { profile } = await requireEmployer();
  const active = isSubscriptionActive(profile);

  const q = searchParams.q?.trim().slice(0, MAX.search);
  const location = searchParams.location?.trim().slice(0, MAX.search);
  const college = searchParams.college?.trim().slice(0, MAX.search);
  // Ignore impossible years from hand-edited links: the database rejects numbers that are too big
  const yearParam = Number(searchParams.year);
  const year =
    Number.isInteger(yearParam) && yearParam >= RANGE.year.min && yearParam <= RANGE.year.max ? yearParam : undefined;
  const freshers = searchParams.freshers === "1";
  const registered = searchParams.registered === "1";
  const hasFilters = !!(q || location || college || year || freshers || registered);
  const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });

  const where: Prisma.JobSeekerProfileWhereInput = {
    visibleToEmployers: true,
    ...(q
      ? { OR: [{ specialty: ci(q) }, { headline: ci(q) }, { skills: ci(q) }, { user: { name: ci(q) } }] }
      : {}),
    ...(location ? { location: ci(location) } : {}),
    ...(college ? { college: ci(college) } : {}),
    ...(year ? { graduationYear: year } : {}),
    // Has a council registration that hasn't expired
    ...(registered
      ? { credentials: { some: { type: "REGISTRATION", OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } } }
      : {}),
    ...(freshers ? { OR: [{ yearsExperience: null }, { yearsExperience: 0 }] } : {}),
  };
  // q and freshers both use OR, so combine them with AND when both are present
  if (q && freshers) {
    delete where.OR;
    where.AND = [
      { OR: [{ specialty: ci(q) }, { headline: ci(q) }, { skills: ci(q) }, { user: { name: ci(q) } }] },
      { OR: [{ yearsExperience: null }, { yearsExperience: 0 }] },
    ];
  }

  const candidates = active
    ? await prisma.jobSeekerProfile.findMany({
        where,
        include: {
          user: { select: { name: true, email: true } },
          credentials: {
            select: { id: true, type: true, name: true, expiresAt: true },
            orderBy: { type: "asc" },
          },
        },
        // Gold members get priority visibility
        orderBy: [{ isGold: "desc" }, { createdAt: "desc" }],
        take: 50,
      })
    : [];

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <PageHeader
          title="Find candidates"
          subtitle="Students and professionals who chose to be visible to companies."
        />

        {!active ? (
          <div className="mt-6">
            <SubscriptionRequired what="search candidate profiles" />
          </div>
        ) : (
          <>
            <FilterForm className="panel mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <SuggestInput
                options={SPECIALTIES}
                name="q"
                className="input lg:col-span-2"
                placeholder="Specialty, skill or name"
                maxLength={MAX.search}
                defaultValue={q}
              />
              <SuggestInput options={CITIES} name="location" className="input" placeholder="City" maxLength={MAX.search} defaultValue={location} />
              <input name="college" className="input" placeholder="College" maxLength={MAX.search} defaultValue={college} />
              <YearSelect
                name="year"
                className="input"
                aria-label="Graduation year"
                emptyLabel="Any grad. year"
                defaultValue={year}
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 lg:col-span-2">
                <input
                  type="checkbox"
                  name="registered"
                  value="1"
                  defaultChecked={registered}
                  className="h-4 w-4 accent-brand-blue"
                />
                Has a current council registration
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="freshers"
                  value="1"
                  defaultChecked={freshers}
                  className="h-4 w-4 accent-brand-blue"
                />
                Freshers only (no work experience yet)
              </label>
              <div className="flex gap-2 lg:col-span-2 lg:justify-end">
                {hasFilters && (
                  <Link href="/employer/candidates" className="btn-secondary">
                    Clear
                  </Link>
                )}
                <button type="submit" className="btn-primary flex-1 lg:flex-none">
                  Search
                </button>
              </div>
            </FilterForm>

            <p className="mt-4 text-sm text-slate-500">
              {candidates.length === 50 ? "Showing the first 50 matches. Narrow your search to see more." : `${candidates.length} candidate${candidates.length === 1 ? "" : "s"}`}
            </p>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {candidates.length === 0 ? (
                <div className="md:col-span-2">
                  <EmptyState
                    title="No candidates found"
                    text="Try fewer filters. Only candidates who opted in to being found are listed."
                  />
                </div>
              ) : (
                candidates.map((c) => {
                  const facts = [
                    c.specialty,
                    c.yearsExperience ? `${c.yearsExperience} yrs exp.` : "Fresher",
                    c.location,
                  ].filter(Boolean);
                  const skills = splitSkills(c.skills).slice(0, 6);
                  return (
                    <div key={c.id} className="panel flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-brand-navy">{c.user.name}</p>
                          {c.headline && <p className="text-sm text-slate-600">{c.headline}</p>}
                        </div>
                        {c.graduationYear && (
                          <span className="badge shrink-0 bg-slate-100 text-slate-600">Class of {c.graduationYear}</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{facts.join(" · ")}</p>
                      {c.college && <p className="text-xs text-slate-500">{c.college}</p>}
                      {skills.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {skills.map((s) => (
                            <span key={s} className="badge bg-slate-100 text-slate-600">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-2">
                        <CredentialChips credentials={c.credentials} />
                      </div>
                      {c.about && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{c.about}</p>}
                      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm">
                        <a href={`mailto:${c.user.email}`} className="btn-primary px-3 py-1.5 text-xs">
                          Email
                        </a>
                        {c.phone && (
                          <a href={`tel:${c.phone}`} className="btn-secondary px-3 py-1.5 text-xs">
                            Call {c.phone}
                          </a>
                        )}
                        {c.resumeUrl && (
                          <a
                            href={c.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            Résumé ↗
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </AppPage>
    </div>
  );
}
