import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { EMPLOYMENT_TYPE_VALUES } from "@/lib/labels";
import { MAX, RANGE, tooLong } from "@/lib/limits";

const salary = z
  .number()
  .int()
  .min(RANGE.salary.min)
  .max(RANGE.salary.max, `Salary can't be more than ₹${RANGE.salary.max.toLocaleString("en-IN")} a month`)
  .optional()
  .nullable();

/** Shared by "post a job" and "edit job". */
export const jobSchema = z
  .object({
    title: z.string().trim().min(3, "Job title is too short").max(MAX.jobTitle, tooLong("Job title", MAX.jobTitle)),
    specialty: z.string().trim().min(2, "Specialty is required").max(MAX.specialty, tooLong("Specialty", MAX.specialty)),
    description: z
      .string()
      .trim()
      .min(10, "Please add a longer description")
      .max(MAX.jobDescription, tooLong("Job description", MAX.jobDescription)),
    location: z.string().trim().min(2, "Location is required").max(MAX.location, tooLong("Location", MAX.location)),
    employmentType: z.enum(EMPLOYMENT_TYPE_VALUES),
    freshersWelcome: z.boolean().optional(),
    department: z.string().trim().max(MAX.department, tooLong("Department", MAX.department)).nullable().optional().transform((v) => v || null),
    shift: z.enum(["DAY", "NIGHT", "ROTATIONAL", "FLEXIBLE"]).nullable().optional(),
    qualification: z.string().trim().max(MAX.qualification, tooLong("Qualification", MAX.qualification)).nullable().optional().transform((v) => v || null),
    requiredCertifications: z.string().trim().max(MAX.certifications, tooLong("Certifications", MAX.certifications)).nullable().optional().transform((v) => v || null),
    minExperience: z.number().int().min(RANGE.minExperience.min).max(RANGE.minExperience.max).nullable().optional(),
    salaryMin: salary,
    salaryMax: salary,
  })
  .refine((d) => !d.salaryMin || !d.salaryMax || d.salaryMin <= d.salaryMax, {
    message: "Minimum salary can't be more than maximum salary",
  });

export type JobFilters = {
  q?: string;
  location?: string;
  type?: string;
  freshers?: boolean;
  department?: string;
  shift?: string;
};

export function readJobFilters(params: URLSearchParams | Record<string, string | string[] | undefined>): JobFilters {
  const get = (k: string) => {
    const v = params instanceof URLSearchParams ? params.get(k) : params[k];
    const s = Array.isArray(v) ? v[0] : v;
    return s?.trim().slice(0, MAX.search) || undefined;
  };
  return {
    q: get("q") ?? get("specialty"), // "specialty" kept for older links
    location: get("location"),
    type: get("type"),
    freshers: get("freshers") === "1",
    department: get("department"),
    shift: get("shift"),
  };
}

/** Open jobs matching the filters. Text matching is case-insensitive. */
export function openJobsWhere(f: JobFilters): Prisma.JobWhereInput {
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return {
    status: "OPEN",
    ...(f.q
      ? {
          OR: [
            { title: contains(f.q) },
            { specialty: contains(f.q) },
            { employer: { companyName: contains(f.q) } },
          ],
        }
      : {}),
    ...(f.location ? { location: contains(f.location) } : {}),
    ...(f.type ? { employmentType: f.type } : {}),
    ...(f.freshers ? { freshersWelcome: true } : {}),
    ...(f.department ? { department: contains(f.department) } : {}),
    ...(f.shift ? { shift: f.shift } : {}),
  };
}
