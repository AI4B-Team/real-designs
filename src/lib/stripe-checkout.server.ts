/**
 * Stripe Test-mode Checkout Session & Webhook fulfillment (server-only).
 *
 * Uses direct fetch() to Stripe's REST API and Node's built-in crypto module
 * for HMAC-SHA256 webhook verification, with zero extra npm dependencies.
 *
 * SAFETY GUARD: Explicitly refuses live Stripe keys (sk_live_ / rk_live_) so
 * this funnel stays strictly in Test mode until Dolmar approves going live.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import {
  calculateOrderTotals,
  OTO_UPSELL_OFFER,
  type BillingCycle,
  type CheckoutSku,
} from "@/lib/stripe-catalog";

export const STRIPE_SANDBOX_ACCOUNT = "acct_1Uo5VdD5Ug7MgF0P";

export function assertTestModeStripeKey(key: string | undefined): string | null {
  const trimmed = (key ?? "").trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("sk_live_") || trimmed.startsWith("rk_live_")) {
    throw new Error(
      "Refusing live Stripe key: RealDesigns billing is locked to Stripe Test mode until live launch is approved.",
    );
  }
  if (!trimmed.startsWith("sk_test_") && !trimmed.startsWith("rk_test_")) {
    throw new Error("Invalid Stripe Test key format (expected sk_test_ or rk_test_).");
  }
  return trimmed;
}

export interface CreateCheckoutInput {
  sku: CheckoutSku;
  billing: BillingCycle;
  includeOrderBump: boolean;
  email?: string | undefined;
  userId?: string | undefined;
}

export interface CheckoutSessionResult {
  mode: "stripe_test" | "test_preview";
  sessionId: string;
  url: string;
  totalCents: number;
  totalCredits: number;
}

export function buildStripeCheckoutParams(
  input: CreateCheckoutInput,
  origin: string,
): URLSearchParams {
  const summary = calculateOrderTotals({
    sku: input.sku,
    billing: input.billing,
    includeOrderBump: input.includeOrderBump,
  });

  const params = new URLSearchParams();
  params.set("mode", summary.mode);

  const successParams = new URLSearchParams({
    sku: input.sku,
    billing: summary.billing,
    bump: input.includeOrderBump ? "1" : "0",
  });
  params.set(
    "success_url",
    `${origin}/checkout/upsell?session_id={CHECKOUT_SESSION_ID}&${successParams.toString()}`,
  );
  params.set("cancel_url", `${origin}/pricing?canceled=1`);

  if (input.email) {
    params.set("customer_email", input.email);
  }

  summary.lines.forEach((line, idx) => {
    params.set(`line_items[${idx}][quantity]`, "1");
    params.set(`line_items[${idx}][price_data][currency]`, "usd");
    params.set(`line_items[${idx}][price_data][unit_amount]`, String(line.amountCents));
    params.set(`line_items[${idx}][price_data][product_data][name]`, line.label);
    params.set(`line_items[${idx}][price_data][product_data][description]`, line.detail);
    if (line.recurring) {
      params.set(`line_items[${idx}][price_data][recurring][interval]`, line.recurring);
    }
  });

  params.set("metadata[sku]", input.sku);
  params.set("metadata[billing]", summary.billing);
  params.set("metadata[order_bump]", input.includeOrderBump ? "1" : "0");
  params.set("metadata[credits_to_grant]", String(summary.totalCredits));
  if (summary.planTier) params.set("metadata[plan_tier]", summary.planTier);
  if (input.userId) params.set("metadata[user_id]", input.userId);

  return params;
}

export async function createStripeTestCheckoutSession(
  input: CreateCheckoutInput,
  origin: string,
): Promise<CheckoutSessionResult> {
  const summary = calculateOrderTotals({
    sku: input.sku,
    billing: input.billing,
    includeOrderBump: input.includeOrderBump,
  });

  const testKey = assertTestModeStripeKey(process.env["STRIPE_SECRET_KEY"]);

  if (!testKey) {
    const previewId = `cs_test_preview_${Date.now().toString(36)}`;
    const q = new URLSearchParams({
      session_id: previewId,
      sku: input.sku,
      billing: summary.billing,
      bump: input.includeOrderBump ? "1" : "0",
      preview: "1",
    });
    return {
      mode: "test_preview",
      sessionId: previewId,
      url: `/checkout/upsell?${q.toString()}`,
      totalCents: summary.totalCents,
      totalCredits: summary.totalCredits,
    };
  }

  const params = buildStripeCheckoutParams(input, origin);
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${testKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Stripe Test Checkout error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const session = (await res.json()) as { id: string; url: string };
  return {
    mode: "stripe_test",
    sessionId: session.id,
    url: session.url,
    totalCents: summary.totalCents,
    totalCredits: summary.totalCredits,
  };
}

export async function createStripeTestUpsellSession(
  input: {
    parentSessionId: string;
    sku: CheckoutSku;
    billing: BillingCycle;
    includeOrderBump: boolean;
    userId?: string | undefined;
    email?: string | undefined;
  },
  origin: string,
): Promise<CheckoutSessionResult> {
  const testKey = assertTestModeStripeKey(process.env["STRIPE_SECRET_KEY"]);

  const successParams = new URLSearchParams({
    session_id: input.parentSessionId,
    sku: input.sku,
    billing: input.billing,
    bump: input.includeOrderBump ? "1" : "0",
    oto: "1",
  });

  if (!testKey) {
    const previewId = `cs_test_oto_${Date.now().toString(36)}`;
    successParams.set("oto_session_id", previewId);
    successParams.set("preview", "1");
    return {
      mode: "test_preview",
      sessionId: previewId,
      url: `/checkout/success?${successParams.toString()}`,
      totalCents: OTO_UPSELL_OFFER.priceCents,
      totalCredits: OTO_UPSELL_OFFER.bonusCredits,
    };
  }

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set(
    "success_url",
    `${origin}/checkout/success?${successParams.toString()}&oto_session_id={CHECKOUT_SESSION_ID}`,
  );
  params.set(
    "cancel_url",
    `${origin}/checkout/success?session_id=${encodeURIComponent(input.parentSessionId)}&sku=${input.sku}&billing=${input.billing}&bump=${input.includeOrderBump ? "1" : "0"}&oto=0`,
  );
  if (input.email) params.set("customer_email", input.email);

  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(OTO_UPSELL_OFFER.priceCents));
  params.set("line_items[0][price_data][product_data][name]", OTO_UPSELL_OFFER.name);
  params.set("line_items[0][price_data][product_data][description]", OTO_UPSELL_OFFER.description);

  params.set("metadata[sku]", OTO_UPSELL_OFFER.sku);
  params.set("metadata[parent_session_id]", input.parentSessionId);
  params.set("metadata[credits_to_grant]", String(OTO_UPSELL_OFFER.bonusCredits));
  if (input.userId) params.set("metadata[user_id]", input.userId);

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${testKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Stripe Test Upsell error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const session = (await res.json()) as { id: string; url: string };
  return {
    mode: "stripe_test",
    sessionId: session.id,
    url: session.url,
    totalCents: OTO_UPSELL_OFFER.priceCents,
    totalCredits: OTO_UPSELL_OFFER.bonusCredits,
  };
}

/**
 * Constant-time verification of Stripe's `Stripe-Signature` webhook header.
 * Format: `t=1700000000,v1=hexhmac[,v1=...]`.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const parts = signatureHeader.split(",").map((p) => p.trim());
  const timestampPart = parts.find((p) => p.startsWith("t="));
  const v1Sigs = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestampPart || v1Sigs.length === 0) return false;

  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp)) return false;
  if (toleranceSec > 0 && Math.abs(nowSec - timestamp) > toleranceSec) return false;

  const expected = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");

  return v1Sigs.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expectedBuf.length && timingSafeEqual(sigBuf, expectedBuf);
  });
}

export interface StripeCheckoutCompletedEvent {
  id: string;
  type: string;
  livemode?: boolean;
  data?: {
    object?: {
      id?: string;
      customer_email?: string | null;
      customer_details?: { email?: string | null } | null;
      amount_total?: number | null;
      payment_status?: string;
      metadata?: Record<string, string | undefined>;
    };
  };
}

/**
 * Automatically fulfills a completed Stripe Test-mode checkout session by
 * crediting the user's Supabase credit account via `grant_credits`.
 */
export async function fulfillStripeWebhookEvent(event: StripeCheckoutCompletedEvent): Promise<{
  handled: boolean;
  creditsGranted: number;
  userId: string | null;
  note: string;
}> {
  if (event.livemode) {
    return {
      handled: false,
      creditsGranted: 0,
      userId: null,
      note: "Ignored livemode event while billing is in Test mode.",
    };
  }

  if (event.type !== "checkout.session.completed") {
    return {
      handled: false,
      creditsGranted: 0,
      userId: null,
      note: `Event type ${event.type} acknowledged without credit grant.`,
    };
  }

  const obj = event.data?.object;
  const meta = obj?.metadata ?? {};
  const credits = Number(meta["credits_to_grant"] ?? 0);
  const userId = meta["user_id"] ?? null;
  const sessionId = obj?.id ?? event.id;
  const sku = meta["sku"] ?? "unknown";

  if (!userId || !Number.isFinite(credits) || credits <= 0) {
    return {
      handled: true,
      creditsGranted: 0,
      userId,
      note: `Checkout session ${sessionId} recorded (no user_id or zero credits in metadata).`,
    };
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("grant_credits", {
    _user_id: userId,
    _amount: credits,
    _action: "topup",
    _note: `stripe_test:${sku}:${sessionId}`,
  });
  if (error) {
    throw new Error(`Failed to grant credits for session ${sessionId}: ${error.message}`);
  }

  return {
    handled: true,
    creditsGranted: credits,
    userId,
    note: `Granted ${credits} credits to ${userId} for ${sku} (${sessionId}).`,
  };
}

/**
 * True only for an id Stripe itself issued. The placeholder ids this app makes
 * up when billing is not configured ("cs_test_preview...") never count.
 */
export function isRealCheckoutSessionId(sessionId: string): boolean {
  if (sessionId.length < 20 || sessionId.length > 200) return false;
  if (!/^[A-Za-z0-9_]+$/.test(sessionId)) return false;
  if (sessionId.startsWith("cs_test_preview")) return false;
  return sessionId.startsWith("cs_live_") || sessionId.startsWith("cs_test_");
}

/** The signed-in user behind a request's bearer token, or null. */
export async function userIdFromAuthHeader(authHeader: string | null): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (token.split(".").length !== 3) return null;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.getClaims(token);
    if (error || !data?.claims?.sub) return null;
    return String(data.claims.sub);
  } catch {
    return null;
  }
}

/**
 * Whether the order confirmation pages may be shown: a signed-in user, a real
 * Stripe session, and Stripe itself confirming it was paid. Any doubt (signed
 * out, placeholder id, Stripe not configured, Stripe error, unpaid, or a
 * session that belongs to someone else) is a no.
 */
export async function verifyPaidCheckoutSession(
  sessionId: string,
  userId: string | null,
  fetchImpl: typeof fetch = fetch,
  stripeKey: string | undefined = process.env["STRIPE_SECRET_KEY"],
): Promise<boolean> {
  if (!userId) return false;
  if (!isRealCheckoutSessionId(sessionId)) return false;
  try {
    const key = assertTestModeStripeKey(stripeKey);
    if (!key) return false;
    const res = await fetchImpl(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) return false;
    const session = (await res.json()) as {
      id?: string;
      status?: string | null;
      payment_status?: string | null;
      metadata?: Record<string, string | undefined> | null;
    };
    if (session.id !== sessionId) return false;
    if (session.payment_status !== "paid" && session.status !== "complete") return false;
    const owner = session.metadata?.["user_id"];
    if (owner && owner !== userId) return false;
    return true;
  } catch {
    return false;
  }
}
