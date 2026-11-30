import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .optional();

const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v ? new Date(v) : null))
  .refine((d) => d === null || !isNaN(d.getTime()), { message: "Invalid date" })
  .nullable()
  .optional();

/** Candidate-entered licence / certification / degree. */
export const credentialSchema = z.object({
  type: z.enum(["REGISTRATION", "CERTIFICATION", "DEGREE"]),
  name: z.string().trim().min(2, "Enter the name, e.g. BLS or Nursing Council registration").max(150),
  number: optionalText(100),
  issuer: optionalText(150),
  issuedAt: optionalDate,
  expiresAt: optionalDate,
  documentUrl: z
    .string()
    .trim()
    .transform((v) => v || null)
    .refine((v) => v === null || /^https?:\/\//i.test(v), { message: "Document link must start with http:// or https://" })
    .nullable()
    .optional(),
});
