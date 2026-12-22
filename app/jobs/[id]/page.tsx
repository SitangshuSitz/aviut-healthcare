"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { SaveJobButton } from "@/components/SaveJobButton";
import { CharCount } from "@/components/inputs";
import { MAX } from "@/lib/limits";
import { employmentTypeLabel, formatSalary, shiftLabel, splitSkills, statusInfo } from "@/lib/labels";

type JobDetail = {
  id: string;
  title: string;
  specialty: string;
  location: string;
  employmentType: string;
  freshersWelcome: boolean;
  department: string | null;
  shift: string | null;
  qualification: string | null;
  requiredCertifications: string | null;
  minExperience: number | null;
  status: string;
  description: string;
  salaryMin: number | null;
  salaryMax: number | null;
  createdAt: string;
  employer: {
    companyName: string;
    companyWebsite: string | null;
    city: string | null;
    about: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
  };
};

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session, status: sessionStatus } = useSession();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [canViewContact, setCanViewContact] = useState(false);
  const [saved, setSaved] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [showCoverNote, setShowCoverNote] = useState(false);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the session so the response includes this student's saved/applied state
    if (sessionStatus === "loading") return;
    fetch(`/api/jobs/${id}`)
      .then(async (res) => {
        if (!res.ok) return setNotFound(true);
        const data = await res.json();
        setJob(data.job);
        setCanViewContact(data.canViewContact);
        setSaved(data.saved);
        setApplicationStatus(data.myApplicationStatus);
      })
      .catch(() => setNotFound(true));
  }, [id, sessionStatus]);

  async function handleApply() {
    setMessage(null);
    setApplying(true);
    const res = await fetch(`/api/jobs/${id}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(coverNote.trim() ? { coverNote: coverNote.trim() } : {}),
    });
    const data = await res.json().catch(() => ({}));
    setApplying(false);
    if (!res.ok) {
      setMessage(data.error ?? "Could not apply");
      return;
    }
    setApplicationStatus("APPLIED");
  }

  if (notFound || !job) {
    return (
      <div className="min-h-screen bg-brand-bg">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">
          {notFound ? (
            <>
              This job doesn&apos;t exist or was removed.{" "}
              <Link href="/jobseeker/jobs" className="text-brand-blue">
                Browse other jobs
              </Link>
            </>
          ) : (
            "Loading..."
          )}
        </div>
      </div>
    );
  }

  const role = (session?.user as any)?.role;
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const canApplyAgain = !applicationStatus || applicationStatus === "WITHDRAWN";

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <Link href={role === "EMPLOYER" ? "/employer/dashboard" : "/jobseeker/jobs"} className="text-sm text-brand-blue">
          ← {role === "EMPLOYER" ? "Back to dashboard" : "Back to jobs"}
        </Link>

        <div className="panel mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-brand-navy">{job.title}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {job.employer.companyName} · {job.location}
              </p>
            </div>
            {role === "JOBSEEKER" && <SaveJobButton jobId={job.id} initialSaved={saved} />}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="badge bg-slate-100 text-slate-600">{employmentTypeLabel(job.employmentType)}</span>
            <span className="badge bg-slate-100 text-slate-600">{job.specialty}</span>
            {job.department && <span className="badge bg-slate-100 text-slate-600">{job.department}</span>}
            {shiftLabel(job.shift) && <span className="badge bg-slate-100 text-slate-600">{shiftLabel(job.shift)}</span>}
            {job.freshersWelcome && <span className="badge bg-brand-green/15 text-brand-green">Freshers welcome</span>}
            {job.status !== "OPEN" && <span className="badge bg-slate-100 text-slate-500">No longer accepting applications</span>}
          </div>
          {salary && <p className="mt-3 text-sm font-semibold text-brand-blue">{salary}</p>}

          {(job.qualification || job.minExperience || job.requiredCertifications) && (
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm">
              <h2 className="font-semibold text-brand-navy">Requirements</h2>
              <ul className="mt-1 space-y-1 text-slate-600">
                {job.qualification && <li><span className="text-slate-500">Qualification:</span> {job.qualification}</li>}
                {job.minExperience ? <li><span className="text-slate-500">Experience:</span> at least {job.minExperience} year{job.minExperience === 1 ? "" : "s"} of experience</li> : null}
                {splitSkills(job.requiredCertifications).length > 0 && (
                  <li className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">Licences / certifications:</span>
                    {splitSkills(job.requiredCertifications).map((c) => (
                      <span key={c} className="badge bg-white text-slate-600 ring-1 ring-slate-200">
                        {c}
                      </span>
                    ))}
                  </li>
                )}
              </ul>
              {role === "JOBSEEKER" && splitSkills(job.requiredCertifications).length > 0 && (
                <Link href="/jobseeker/credentials" className="mt-2 inline-block text-xs text-brand-blue">
                  Add your licences so the company can see you meet these →
                </Link>
              )}
            </div>
          )}

          <h2 className="mt-6 text-sm font-semibold text-brand-navy">About the job</h2>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{job.description}</p>

          {/* Apply */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            {role === "JOBSEEKER" ? (
              !canApplyAgain ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`badge ${statusInfo(applicationStatus!).className}`}>
                    {statusInfo(applicationStatus!).label}
                  </span>
                  <span className="text-sm text-slate-500">{statusInfo(applicationStatus!).studentHint}</span>
                  <Link href="/jobseeker/applications" className="text-sm text-brand-blue">
                    Track it in My applications →
                  </Link>
                </div>
              ) : job.status !== "OPEN" ? (
                <p className="text-sm text-slate-500">This job is closed.</p>
              ) : (
                <div className="space-y-3">
                  {showCoverNote ? (
                    <div>
                      <label className="label">Cover note (optional)</label>
                      <textarea
                        className="input min-h-[90px]"
                        maxLength={MAX.message}
                        placeholder="Why are you a good fit? Mention availability, certifications, notice period..."
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                      />
                      <CharCount value={coverNote} max={MAX.message} />
                    </div>
                  ) : (
                    <button onClick={() => setShowCoverNote(true)} className="text-sm font-medium text-brand-blue">
                      + Add a cover note
                    </button>
                  )}
                  <div>
                    <button onClick={handleApply} disabled={applying} className="btn-accent px-6 py-2.5">
                      {applying ? "Applying..." : applicationStatus === "WITHDRAWN" ? "Apply again" : "Apply now"}
                    </button>
                    <p className="mt-2 text-xs text-slate-400">
                      The company will see your profile.{" "}
                      <Link href="/jobseeker/profile" className="text-brand-blue">
                        Check it first
                      </Link>
                    </p>
                  </div>
                </div>
              )
            ) : role === "EMPLOYER" ? (
              <p className="text-sm text-slate-500">You&apos;re logged in as a company. Companies can&apos;t apply to jobs.</p>
            ) : (
              <Link href={`/auth/login?callbackUrl=/jobs/${job.id}`} className="btn-primary px-6 py-2.5">
                Log in to apply
              </Link>
            )}
            {message && <p className="mt-2 text-sm text-brand-red">{message}</p>}
          </div>
        </div>

        {/* Company */}
        <div className="panel mt-4">
          <h2 className="font-semibold text-brand-navy">About {job.employer.companyName}</h2>
          {job.employer.city && <p className="text-xs text-slate-500">{job.employer.city}</p>}
          {job.employer.about && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{job.employer.about}</p>}
          {job.employer.companyWebsite && (
            <a
              href={job.employer.companyWebsite}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-2 inline-block text-sm text-brand-blue hover:underline"
            >
              Visit website ↗
            </a>
          )}

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-sm font-semibold text-brand-navy">Contact</p>
            {canViewContact ? (
              <div className="mt-1 text-sm text-slate-600">
                <p>
                  Email:{" "}
                  <a href={`mailto:${job.employer.contactEmail}`} className="text-brand-blue">
                    {job.employer.contactEmail}
                  </a>
                </p>
                {job.employer.contactPhone && <p>Phone: {job.employer.contactPhone}</p>}
              </div>
            ) : role === "EMPLOYER" ? (
              <p className="mt-1 text-sm text-slate-500">Shown to Gold members.</p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-gold/10 px-4 py-3">
                <p className="text-sm text-slate-600">Gold members can see the company&apos;s email and phone.</p>
                <Link href="/jobseeker/billing" className="btn-gold">
                  Go Gold
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
