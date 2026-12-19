/**
 * Welcome series emails 2 and 3 (server-only).
 *
 * Called once, from the first onboarding completion of a new signup that
 * opted in to marketing. Each email is handed to Resend as a scheduled send,
 * so there is no cron, no batch job and no loop over existing accounts.
 */
import {
  sendWelcomeShopRoomEmail,
  sendWelcomeVideoOfferEmail,
  type SendEmailResult,
} from "./resend.server";
import { buildUnsubscribeUrl } from "./unsubscribe.server";

const DAY_MS = 24 * 60 * 60 * 1000;
export const WELCOME_2_DELAY_DAYS = 2;
export const WELCOME_3_DELAY_DAYS = 5;

export function welcomeSeriesSchedule(now: Date = new Date()): { email2At: string; email3At: string } {
  return {
    email2At: new Date(now.getTime() + WELCOME_2_DELAY_DAYS * DAY_MS).toISOString(),
    email3At: new Date(now.getTime() + WELCOME_3_DELAY_DAYS * DAY_MS).toISOString(),
  };
}

export type WelcomeSeriesResult =
  | { scheduled: false; reason: string }
  | { scheduled: true; email2: SendEmailResult; email3: SendEmailResult };

/** Never throws: a provider failure is reported in the result and logged. */
export async function scheduleWelcomeSeries(input: {
  userId: string;
  email: string;
  name?: string | undefined;
  now?: Date | undefined;
}): Promise<WelcomeSeriesResult> {
  const to = input.email.trim();
  if (!input.userId || !to) return { scheduled: false, reason: "missing recipient" };
  // No marketing email is scheduled without a working unsubscribe link.
  const unsubscribeUrl = buildUnsubscribeUrl(input.userId);
  if (!unsubscribeUrl) return { scheduled: false, reason: "unsubscribe secret not configured" };

  const { email2At, email3At } = welcomeSeriesSchedule(input.now);
  const email2 = await sendWelcomeShopRoomEmail({
    to,
    name: input.name,
    unsubscribeUrl,
    scheduledAt: email2At,
    idempotencyKey: `welcome-2/${input.userId}`,
  });
  const email3 = await sendWelcomeVideoOfferEmail({
    to,
    name: input.name,
    unsubscribeUrl,
    scheduledAt: email3At,
    idempotencyKey: `welcome-3/${input.userId}`,
  });
  for (const [label, out] of [
    ["welcome-2", email2],
    ["welcome-3", email3],
  ] as const) {
    if (!out.ok && !out.skipped) console.error(`[onboarding] ${label} email not scheduled`);
  }
  return { scheduled: true, email2, email3 };
}
