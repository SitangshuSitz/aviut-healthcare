"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CharCount, ChipPicker, ExperienceSelect, NumberInput, SuggestInput } from "@/components/inputs";
import { DEPARTMENTS, EMPLOYMENT_TYPES, SHIFTS } from "@/lib/labels";
import { MAX, RANGE } from "@/lib/limits";
import { CITIES_WITH_STATE, JOB_CERTIFICATIONS, QUALIFICATIONS, SPECIALTIES, descriptionTemplate } from "@/lib/suggestions";

export type JobFormValues = {
  title: string;
  specialty: string;
  location: string;
  employmentType: string;
  freshersWelcome: boolean;
  description: string;
  salaryMin: number | null;
  salaryMax: number | null;
  department: string | null;
  shift: string | null;
  qualification: string | null;
  requiredCertifications: string | null;
  minExperience: number | null;
};

const EMPTY: JobFormValues = {
  title: "",
  specialty: "",
  location: "",
  employmentType: "FULL_TIME",
  freshersWelcome: false,
  description: "",
  salaryMin: null,
  salaryMax: null,
  department: null,
  shift: null,
  qualification: null,
  requiredCertifications: null,
  minExperience: null,
};

/** Used for both "Post a Job" (no jobId) and "Edit job" (with jobId). */
export function JobForm({
  jobId,
  initial,
  defaultLocation = "",
}: {
  jobId?: string;
  initial?: JobFormValues;
  /** Pre-fills the location of a new post, e.g. with the company's city. */
  defaultLocation?: string;
}) {
  const router = useRouter();
  const start = initial ?? { ...EMPTY, location: defaultLocation };
  const [v, setV] = useState({
    ...start,
    salaryMin: start.salaryMin?.toString() ?? "",
    salaryMax: start.salaryMax?.toString() ?? "",
    minExperience: start.minExperience?.toString() ?? "",
    department: start.department ?? "",
    shift: start.shift ?? "",
    qualification: start.qualification ?? "",
    requiredCertifications: start.requiredCertifications ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(jobId ? `/api/jobs/${jobId}` : "/api/jobs", {
      method: jobId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...v,
        salaryMin: v.salaryMin ? Number(v.salaryMin) : null,
        salaryMax: v.salaryMax ? Number(v.salaryMax) : null,
        minExperience: v.minExperience === "" ? null : Number(v.minExperience),
        shift: v.shift || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong");
      return;
    }
    router.push(`/employer/jobs/${data.job.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="panel space-y-4">
      <div>
        <label className="label">Job title</label>
        <SuggestInput options={SPECIALTIES} className="input" placeholder="e.g. Staff Nurse – ICU" maxLength={MAX.jobTitle} value={v.title} onChange={set("title")} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Specialty</label>
          <SuggestInput
            options={SPECIALTIES}
            className="input"
            placeholder="e.g. Registered Nurse"
            maxLength={MAX.specialty}
            value={v.specialty}
            onChange={set("specialty")}
            required
          />
        </div>
        <div>
          <label className="label">Location</label>
          <SuggestInput options={CITIES_WITH_STATE} className="input" placeholder="City, State" maxLength={MAX.location} value={v.location} onChange={set("location")} required />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Job type</label>
          <select className="input" value={v.employmentType} onChange={set("employmentType")}>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-blue"
            checked={v.freshersWelcome}
            onChange={(e) => setV({ ...v, freshersWelcome: e.target.checked })}
          />
          <span className="text-sm text-slate-700">Freshers / students welcome</span>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Department</label>
          <SuggestInput
            options={DEPARTMENTS}
            className="input"
            placeholder="e.g. ICU / Critical Care"
            maxLength={MAX.department}
            value={v.department}
            onChange={set("department")}
          />
        </div>
        <div>
          <label className="label">Shift</label>
          <select className="input" value={v.shift} onChange={set("shift")}>
            <option value="">Not specified</option>
            {SHIFTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="label">Qualification required</label>
          <SuggestInput options={QUALIFICATIONS} className="input" placeholder="e.g. B.Sc Nursing / GNM" maxLength={MAX.qualification} value={v.qualification} onChange={set("qualification")} />
        </div>
        <div>
          <label className="label">Min. experience</label>
          <ExperienceSelect max={RANGE.minExperience.max} zeroLabel="No experience needed" className="input" value={v.minExperience} onChange={set("minExperience")} />
        </div>
      </div>
      <div>
        <label className="label">Required licences / certifications</label>
        <input
          className="input"
          placeholder="Comma-separated, e.g. Nursing Council registration, BLS, ACLS"
          maxLength={MAX.certifications}
          value={v.requiredCertifications}
          onChange={set("requiredCertifications")}
        />
        <ChipPicker
          options={JOB_CERTIFICATIONS}
          value={v.requiredCertifications}
          max={MAX.certifications}
          onChange={(requiredCertifications) => setV({ ...v, requiredCertifications })}
        />
        <p className="mt-1 text-xs text-slate-500">Applicants are checked against this list on their application page.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Salary min (₹/month)</label>
          <NumberInput {...RANGE.salary} className="input" value={v.salaryMin} onChange={set("salaryMin")} />
        </div>
        <div>
          <label className="label">Salary max (₹/month)</label>
          <NumberInput {...RANGE.salary} className="input" value={v.salaryMax} onChange={set("salaryMax")} />
        </div>
      </div>
      <div>
        <label className="label">Job description</label>
        <textarea
          className="input min-h-[160px]"
          placeholder="Responsibilities, qualifications, shift timings, benefits..."
          maxLength={MAX.jobDescription}
          value={v.description}
          onChange={set("description")}
          required
        />
        {!v.description && (
          <button
            type="button"
            onClick={() => setV({ ...v, description: descriptionTemplate(v) })}
            className="mt-1 text-sm font-medium text-brand-blue"
          >
            + Start from a template
          </button>
        )}
        <CharCount value={v.description} max={MAX.jobDescription} />
      </div>
      {error && <p className="text-sm text-brand-red">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
        {loading ? "Saving..." : jobId ? "Save changes" : "Publish job"}
      </button>
    </form>
  );
}
