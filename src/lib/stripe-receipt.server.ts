/**
 * Payment receipt email for a completed Stripe Test-mode checkout (server-only).
 *
 * Runs after webhook fulfillment and is strictly best-effort: nothing here
 * throws, so email can never fail the webhook response or block fulfillment.
 */
import {
  BUNDLE_MAP,
  ORDER_BUMP_OFFER,
  OTO_UPSELL_OFFER,
  PLAN_OFFERS,
  formatUsd,
  isBundleSku,
  isPlanSku,
} from "@/lib/stripe-catalog";
import type { StripeCheckoutCompletedEvent } from "@/lib/stripe-checkout.server";

type Meta = Record<string, string | undefined>;

/** The ledger note fulfillment writes for a session: "stripe_test:<sku>:<sessionId>". */
export function stripeFulfillmentNote(event: StripeCheckoutCompletedEvent): string {
  const obj = event.data?.object;
  const sku = obj?.metadata?.["sku"] ?? "unknown";
  return `stripe_test:${sku}:${obj?.id ?? event.id}`;
}

/** Catalog label for the purchased sku; falls back to the sku itself. */
export function receiptPlanName(meta: Meta): string {
  const sku = (meta["sku"] ?? "").trim();
  let label = sku || "Purchase";
  if (isPlanSku(sku)) {
    label = `${PLAN_OFFERS[sku].name} Plan (${meta["billing"] === "mo" ? "Monthly" : "Annual"})`;
  } else if (isBundleSku(sku)) {
    label = BUNDLE_MAP[sku].name;
  } else if (sku === OTO_UPSELL_OFFER.sku) {
    label = OTO_UPSELL_OFFER.shortName;
  }
  return meta["order_bump"] === "1" ? `${label} + ${ORDER_BUMP_OFFER.shortName}` : label;
}

/** True for a Test-mode checkout.session.completed whose payment is paid (or not stated). */
export function isReceiptEligible(event: StripeCheckoutCompletedEvent): boolean {
  if (event.livemode) return false;
  if (event.type !== "checkout.session.completed") return false;
  const status = event.data?.object?.payment_status;
  return status === undefined || status === "paid";
}

export type ReceiptFields = {
  planName: string;
  amountFormatted: string;
  creditsAdded?: number;
  receiptDate: string;
  receiptId: string;
};

/** Receipt content for an eligible event, or null when there is nothing to receipt. */
export function buildReceiptFields(
  event: StripeCheckoutCompletedEvent,
  now: Date = new Date(),
): ReceiptFields | null {
  if (!isReceiptEligible(event)) return null;
  const obj = event.data?.object;
  const sessionId = obj?.id;
  const amount = obj?.amount_total;
  if (!sessionId || typeof amount !== "number" || !Number.isFinite(amount)) return null;
  const meta = obj?.metadata ?? {};
  const credits = Number(meta["credits_to_grant"] ?? 0);
  return {
    planName: receiptPlanName(meta),
    amountFormatted: formatUsd(amount),
    ...(Number.isFinite(credits) && credits > 0 ? { creditsAdded: credits } : {}),
    receiptDate: now.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }),
    receiptId: sessionId,
  };
}

/**
 * Whether the credit ledger already holds this session's fulfillment row.
 * Call it BEFORE fulfillment. Returns null when the lookup fails, which
 * callers treat as "do not send".
 */
export async function wasStripeSessionFulfilled(
  event: StripeCheckoutCompletedEvent,
): Promise<boolean | null> {
  if (!isReceiptEligible(event)) return false;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("credit_ledger")
      .select("id")
      .eq("note", stripeFulfillmentNote(event))
      .limit(1);
    if (error) {
      console.error(`[receipt] ledger lookup failed: ${error.message}`);
      return null;
    }
    return (data?.length ?? 0) > 0;
  } catch {
    console.error("[receipt] ledger lookup failed");
    return null;
  }
}

async function resolveRecipient(event: StripeCheckoutCompletedEvent): Promise<string | null> {
  const obj = event.data?.object;
  const direct = obj?.customer_email?.trim() || obj?.customer_details?.email?.trim();
  if (direct) return direct;
  const userId = obj?.metadata?.["user_id"]?.trim();
  if (!userId) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error) return null;
  return data.user?.email?.trim() || null;
}

export type ReceiptOutcome = { sent: boolean; reason: string };

/** Sends the receipt once per session. Never throws. */
export async function sendCheckoutReceipt(
  event: StripeCheckoutCompletedEvent,
  opts: { alreadyFulfilled: boolean | null; now?: Date },
): Promise<ReceiptOutcome> {
  try {
    if (opts.alreadyFulfilled !== false) {
      return { sent: false, reason: opts.alreadyFulfilled ? "already fulfilled" : "ledger unknown" };
    }
    const fields = buildReceiptFields(event, opts.now);
    if (!fields) return { sent: false, reason: "not eligible" };
    const to = await resolveRecipient(event);
    if (!to) return { sent: false, reason: "no recipient" };
    const { sendReceiptEmail } = await import("@/lib/email/resend.server");
    const out = await sendReceiptEmail({
      to,
      idempotencyKey: `receipt/${fields.receiptId}`,
      ...fields,
    });
    if (!out.ok && !out.skipped) console.error(`[receipt] not sent for ${fields.receiptId}`);
    return { sent: out.ok, reason: out.ok ? "sent" : out.error };
  } catch (e) {
    console.error(`[receipt] failed: ${e instanceof Error ? e.message : "unknown error"}`);
    return { sent: false, reason: "error" };
  }
}
