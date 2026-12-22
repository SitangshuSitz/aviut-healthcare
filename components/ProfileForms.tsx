"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CharCount, ChipPicker, ExperienceSelect, NumberInput, PhoneInput, SuggestInput, YearSelect } from "@/components/inputs";
import { MAX, RANGE } from "@/lib/limits";
import { CITIES, SKILLS, SPECIALTIES } from "@/lib/suggestions";

type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string };

async function saveProfile(body: unknown): Promise<SaveState> {
  const res = await fetch("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return { status: "saved" };
  const data = await res.json().catch(() => ({}));
  return { status: "error", message: data.error ?? "Could not save" };
}

function SaveBar({ state, label = "Save profile" }: { state: SaveState; label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <button type="submit" disabled={state.status === "saving"} className="btn-primary px-6 py-2.5">
        {state.status === "saving" ? "Saving..." : label}
      </button>
      {state.status === "saved" && <span className="text-sm text-brand-green">Saved</span>}
      {state.status === "error" && <span className="text-sm text-brand-red">{state.message}</span>}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="panel space-y-4">
      <div>
        <h2 className="font-semibold text-brand-navy">{title}</h2>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const numOrNull = (v: string) => (v === "" ? null : Number(v));

export type StudentProfileValues = {
  name: string;
  headline: string | null;
  specialty: string | null;
  yearsExperience: number | null;
  phone: string | null;
  college: string | null;
  graduationYear: number | null;
  location: string | null;
  skills: string | null;
  about: string | null;
  resumeUrl: string | null;
  visibleToEmployers: boolean;
};

export function StudentProfileForm({ initial }: { initial: StudentProfileValues }) {
  const router = useRouter();
  const [v, setV] = useState({
    ...initial,
    yearsExperience: initial.yearsExperience?.toString() ?? "",
    graduationYear: initial.graduationYear?.toString() ?? "",
  });
  const [state, setState] = useState<SaveState>({ status: "idle" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "saving" });
    const result = await saveProfile({
      ...v,
      yearsExperience: numOrNull(v.yearsExperience),
      graduationYear: numOrNull(v.graduationYear),
    });
    setState(result);
    if (result.status === "saved") router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Basic details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full name</label>
            <input className="input" maxLength={MAX.personName} value={v.name} onChange={set("name")} required />
          </div>
          <div>
            <label className="label">Phone</label>
            <PhoneInput className="input" autoComplete="tel" placeholder="+91 98xxxxxx" value={v.phone ?? ""} onChange={set("phone")} />
          </div>
        </div>
        <div>
          <label className="label">Headline</label>
          <input
            className="input"
            placeholder="e.g. Final-year B.Sc Nursing student looking for ICU internship"
            maxLength={MAX.headline}
            value={v.headline ?? ""}
            onChange={set("headline")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Specialty</label>
            <SuggestInput options={SPECIALTIES} className="input" placeholder="e.g. Staff Nurse" maxLength={MAX.specialty} value={v.specialty ?? ""} onChange={set("specialty")} />
          </div>
          <div>
            <label className="label">Experience (years)</label>
            <ExperienceSelect
              className="input"
              zeroLabel="Fresher"
              value={v.yearsExperience}
              onChange={set("yearsExperience")}
            />
          </div>
          <div>
            <label className="label">Location</label>
            <SuggestInput options={CITIES} className="input" placeholder="City" maxLength={MAX.location} value={v.location ?? ""} onChange={set("location")} />
          </div>
        </div>
      </Section>

      <Section title="Education" hint="For students and recent graduates.">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label">College / Institute</label>
            <input className="input" maxLength={MAX.college} value={v.college ?? ""} onChange={set("college")} />
          </div>
          <div>
            <label className="label">Graduation year</label>
            <YearSelect
              className="input"
              value={v.graduationYear}
              onChange={set("graduationYear")}
            />
          </div>
        </div>
      </Section>

      <Section title="Skills & résumé">
        <div>
          <label className="label">Skills</label>
          <input
            className="input"
            placeholder="Separate with commas: BLS, ACLS, Patient care, EMR"
            maxLength={MAX.skills}
            value={v.skills ?? ""}
            onChange={set("skills")}
          />
          <ChipPicker options={SKILLS} value={v.skills} max={MAX.skills} onChange={(skills) => setV({ ...v, skills })} />
        </div>
        <div>
          <label className="label">About you</label>
          <textarea
            className="input min-h-[100px]"
            placeholder="A few lines about your training, interests and what you're looking for."
            maxLength={MAX.about}
            value={v.about ?? ""}
            onChange={set("about")}
          />
          <CharCount value={v.about} max={MAX.about} />
        </div>
        <div>
          <label className="label">Résumé link</label>
          <input
            className="input"
            type="url"
            placeholder="https://drive.google.com/... (make sure anyone with the link can view)"
            maxLength={MAX.url}
            value={v.resumeUrl ?? ""}
            onChange={set("resumeUrl")}
          />
        </div>
      </Section>

      <Section title="Privacy">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-brand-blue"
            checked={v.visibleToEmployers}
            onChange={(e) => setV({ ...v, visibleToEmployers: e.target.checked })}
          />
          <span>
            <span className="block text-sm font-medium text-brand-navy">Let companies find my profile</span>
            <span className="block text-xs text-slate-500">
              When on, subscribed companies can see your profile, email and phone in candidate search and may contact
              you. Companies you apply to can always see your details.
            </span>
          </span>
        </label>
      </Section>

      <SaveBar state={state} />
    </form>
  );
}

export type CompanyProfileValues = {
  name: string;
  companyName: string;
  companyWebsite: string | null;
  contactPhone: string | null;
  city: string | null;
  bedCount: number | null;
  about: string | null;
};

export function CompanyProfileForm({ initial }: { initial: CompanyProfileValues }) {
  const router = useRouter();
  const [v, setV] = useState({ ...initial, bedCount: initial.bedCount?.toString() ?? "" });
  const [state, setState] = useState<SaveState>({ status: "idle" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "saving" });
    const result = await saveProfile({ ...v, bedCount: numOrNull(v.bedCount) });
    setState(result);
    if (result.status === "saved") router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Company details" hint="Shown to candidates on your job posts.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Company / Hospital name</label>
            <input className="input" maxLength={MAX.companyName} value={v.companyName} onChange={set("companyName")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">City</label>
              <SuggestInput options={CITIES} className="input" maxLength={MAX.location} value={v.city ?? ""} onChange={set("city")} />
            </div>
            <div>
              <label className="label">Beds</label>
              <NumberInput className="input" {...RANGE.bedCount} placeholder="e.g. 250" value={v.bedCount} onChange={set("bedCount")} />
            </div>
          </div>
        </div>
        <div>
          <label className="label">Website</label>
          <input
            className="input"
            type="url"
            placeholder="https://"
            maxLength={MAX.url}
            value={v.companyWebsite ?? ""}
            onChange={set("companyWebsite")}
          />
        </div>
        <div>
          <label className="label">About the company</label>
          <textarea
            className="input min-h-[120px]"
            placeholder="Beds, departments, accreditations, what it's like to work here..."
            maxLength={MAX.about}
            value={v.about ?? ""}
            onChange={set("about")}
          />
          <CharCount value={v.about} max={MAX.about} />
        </div>
      </Section>

      <Section title="Contact person" hint="The phone number is shown only to Gold members.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Your name</label>
            <input className="input" maxLength={MAX.personName} value={v.name} onChange={set("name")} required />
          </div>
          <div>
            <label className="label">Contact phone</label>
            <PhoneInput className="input" autoComplete="tel" value={v.contactPhone ?? ""} onChange={set("contactPhone")} />
          </div>
        </div>
      </Section>

      <SaveBar state={state} />
    </form>
  );
}
