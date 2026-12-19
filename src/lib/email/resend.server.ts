/**
 * Resend transactional email sender (server-only).
 *
 * Uses native fetch against the Resend REST API; no SDK dependency. When
 * RESEND_API_KEY is not set every send is a safe no-op that reports
 * `skipped`, so callers never fail because email is not configured yet.
 * The API key is never logged or returned.
 */
import {
  oneDayReengagementEmailTemplate,
  passwordResetEmailTemplate,
  receiptEmailTemplate,
  welcomeEmailTemplate,
  welcomeShopRoomEmailTemplate,
  welcomeVideoOfferEmailTemplate,
} from "./templates";

const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "REAL DESIGNS <hello@realdesigns.ai>";

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  from?: string | undefined;
  replyTo?: string | undefined;
  tags?: Array<{ name: string; value: string }> | undefined;
  idempotencyKey?: string | undefined;
  /** ISO 8601 time for a Resend scheduled send; omitted means send now. */
  scheduledAt?: string | undefined;
  /** Extra message headers, such as List-Unsubscribe. */
  headers?: Record<string, string> | undefined;
};

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; skipped?: boolean; error: string };

function apiKey(): string {
  return (process.env["RESEND_API_KEY"] ?? "").trim();
}

export function isEmailConfigured(): boolean {
  return apiKey().length > 0;
}

export function defaultFromAddress(): string {
  return process.env["RESEND_FROM_EMAIL"]?.trim() || DEFAULT_FROM;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const key = apiKey();
  if (!key) return { ok: false, skipped: true, error: "RESEND_API_KEY is not configured" };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
  if (input.idempotencyKey) headers["Idempotency-Key"] = input.idempotencyKey;

  const body: Record<string, unknown> = {
    from: input.from?.trim() || defaultFromAddress(),
    to: Array.isArray(input.to) ? input.to : [input.to],
    subject: input.subject,
    html: input.html,
    text: input.text,
  };
  if (input.replyTo) body["reply_to"] = input.replyTo;
  if (input.tags?.length) body["tags"] = input.tags;
  if (input.scheduledAt) body["scheduled_at"] = input.scheduledAt;
  if (input.headers && Object.keys(input.headers).length) body["headers"] = input.headers;

  try {
    const res = await fetch(RESEND_URL, { method: "POST", headers, body: JSON.stringify(body) });
    const raw = await res.text();
    let parsed: { id?: unknown; message?: unknown } = {};
    try {
      parsed = raw ? (JSON.parse(raw) as typeof parsed) : {};
    } catch {
      /* non-JSON body: fall through to the raw text below */
    }
    if (!res.ok) {
      const detail = typeof parsed.message === "string" ? parsed.message : raw.slice(0, 300);
      console.error(`[email] Resend request failed [${res.status}]: ${detail}`);
      return { ok: false, error: `Resend request failed [${res.status}]: ${detail}` };
    }
    if (typeof parsed.id !== "string" || !parsed.id) {
      return { ok: false, error: "Resend response did not include an email id" };
    }
    return { ok: true, id: parsed.id };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[email] Resend request error: ${message}`);
    return { ok: false, error: message };
  }
}

type Delivery = { to: string; idempotencyKey?: string | undefined };

export function sendWelcomeEmail(
  input: Delivery & Parameters<typeof welcomeEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    ...welcomeEmailTemplate(fields),
    tags: [{ name: "type", value: "welcome" }],
  });
}

export function sendReceiptEmail(
  input: Delivery & Parameters<typeof receiptEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    ...receiptEmailTemplate(fields),
    tags: [{ name: "type", value: "receipt" }],
  });
}

export function sendPasswordResetEmail(
  input: Delivery & Parameters<typeof passwordResetEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    ...passwordResetEmailTemplate(fields),
    tags: [{ name: "type", value: "password_reset" }],
  });
}

export function sendOneDayReengagementEmail(
  input: Delivery & Parameters<typeof oneDayReengagementEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    ...oneDayReengagementEmailTemplate(fields),
    tags: [{ name: "type", value: "reengagement_1d" }],
  });
}

type ScheduledDelivery = Delivery & { scheduledAt?: string | undefined };

function unsubscribeHeaders(unsubscribeUrl: string): Record<string, string> {
  return { "List-Unsubscribe": `<${unsubscribeUrl}>` };
}

/** Welcome series email 2: the Shop This Room link and a client showcase. */
export function sendWelcomeShopRoomEmail(
  input: ScheduledDelivery & Parameters<typeof welcomeShopRoomEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, scheduledAt, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    scheduledAt,
    headers: unsubscribeHeaders(fields.unsubscribeUrl),
    ...welcomeShopRoomEmailTemplate(fields),
    tags: [{ name: "type", value: "welcome_2" }],
  });
}

/** Welcome series email 3: room photo to video, Founding Member pricing and credit packs. */
export function sendWelcomeVideoOfferEmail(
  input: ScheduledDelivery & Parameters<typeof welcomeVideoOfferEmailTemplate>[0],
): Promise<SendEmailResult> {
  const { to, idempotencyKey, scheduledAt, ...fields } = input;
  return sendEmail({
    to,
    idempotencyKey,
    scheduledAt,
    headers: unsubscribeHeaders(fields.unsubscribeUrl),
    ...welcomeVideoOfferEmailTemplate(fields),
    tags: [{ name: "type", value: "welcome_3" }],
  });
}
