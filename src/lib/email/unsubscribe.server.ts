/**
 * Signed unsubscribe links for marketing email (server-only).
 *
 * The token is an HMAC-SHA256 of the user id, keyed by a server secret that
 * already exists in the environment, so links need no database table and
 * cannot be forged for another account.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_APP_URL = "https://realdesigns.ai";
const SCOPE = "rd-unsubscribe:v1:";

/** The signing secret, or "" when none is configured (links are then not issued). */
export function unsubscribeSecret(): string {
  return (
    (process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim() ||
    (process.env["RESEND_API_KEY"] ?? "").trim()
  );
}

export function unsubscribeToken(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`${SCOPE}${userId}`, "utf8").digest("hex");
}

/** Constant-time check that `token` was issued for `userId`. */
export function verifyUnsubscribeToken(userId: string, token: string, secret: string): boolean {
  if (!userId || !token || !secret) return false;
  const expected = Buffer.from(unsubscribeToken(userId, secret), "utf8");
  const given = Buffer.from(token, "utf8");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** The unsubscribe link for a user, or null when no signing secret is configured. */
export function buildUnsubscribeUrl(userId: string, appUrl: string = DEFAULT_APP_URL): string | null {
  const secret = unsubscribeSecret();
  if (!secret || !userId) return null;
  const q = new URLSearchParams({ u: userId, t: unsubscribeToken(userId, secret) });
  return `${appUrl.replace(/\/+$/, "")}/email/unsubscribe?${q.toString()}`;
}
