import { createHmac, timingSafeEqual } from "crypto";

const VALID_FOR_MS = 60 * 60 * 1000; // 1 hour

type ResetUser = { id: string; passwordHash: string };

// The current password hash is part of what gets signed, so a link stops working as soon as the
// password changes. That makes links single-use without storing them in the database.
function sign(user: ResetUser, expires: number) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`password-reset:${user.id}:${expires}:${user.passwordHash}`).digest("base64url");
}

export function createResetToken(user: ResetUser) {
  const expires = Date.now() + VALID_FOR_MS;
  return `${user.id}.${expires}.${sign(user, expires)}`;
}

/** The user id a token claims to be for. Not proof of anything until isValidResetToken passes. */
export function resetTokenUserId(token: string) {
  return token.split(".")[0];
}

export function isValidResetToken(token: string, user: ResetUser) {
  const [id, expiresText, signature, ...rest] = token.split(".");
  const expires = Number(expiresText);
  if (rest.length || !signature || id !== user.id || !(expires > Date.now())) return false;
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(user, expires));
  return given.length === expected.length && timingSafeEqual(given, expected);
}
