// Password rules for new accounts. Shared by the sign-up form (live checklist) and /api/register,
// so the two can never disagree. Login doesn't use these: older accounts keep working.
export const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { id: "uppercase", label: "One uppercase letter (A-Z)", test: (p: string) => /[A-Z]/.test(p) },
  { id: "digit", label: "One number (0-9)", test: (p: string) => /[0-9]/.test(p) },
  { id: "symbol", label: "One symbol (e.g. ! @ # $)", test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
];

export const PASSWORD_ERROR =
  "Password needs at least 8 characters, including an uppercase letter, a number and a symbol.";

export const PASSWORD_MISMATCH = "The two passwords don't match. Please type them again.";

export function isStrongPassword(password: string) {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}
