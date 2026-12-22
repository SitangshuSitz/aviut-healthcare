import { z } from "zod";
import { DATE_MAX, DATE_MIN, MAX, tooLong } from "@/lib/limits";

const optionalText = (field: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(field, max))
    .transform((v) => v || null)
    .nullable()
    .optional();

const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v ? new Date(v) : null))
  .refine((d) => d === null || (d >= new Date(DATE_MIN) && d <= new Date(DATE_MAX)), { message: "Enter a valid date" })
  .nullable()
  .optional();

/** Candidate-entered licence / certification / degree. */
export const credentialSchema = z.object({
  type: z.enum(["REGISTRATION", "CERTIFICATION", "DEGREE"]),
  name: z.string().trim().min(2, "Enter the name, e.g. BLS or Nursing Council registration").max(MAX.credentialName, tooLong("Name", MAX.credentialName)),
  number: optionalText("Number", MAX.credentialNumber),
  issuer: optionalText("Issued by", MAX.credentialIssuer),
  issuedAt: optionalDate,
  expiresAt: optionalDate,
  documentUrl: z
    .string()
    .trim()
    .max(MAX.url, tooLong("Link", MAX.url))
    .transform((v) => v || null)
    .refine((v) => v === null || /^https?:\/\//i.test(v), { message: "Document link must start with http:// or https://" })
    .nullable()
    .optional(),
});
