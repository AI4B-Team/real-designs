import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { checkoutFlag, stripQuotes } from "@/lib/checkout-search";

import {
  calculateOrderTotals,
  CREDIT_BUNDLES,
  formatUsd,
  ORDER_BUMP_OFFER,
  OTO_UPSELL_OFFER,
} from "@/lib/stripe-catalog";
import {
  assertTestModeStripeKey,
  buildStripeCheckoutParams,
  isRealCheckoutSessionId,
  verifyPaidCheckoutSession,
  verifyStripeWebhookSignature,
} from "@/lib/stripe-checkout.server";

describe("Stripe Test-mode catalog & checkout funnel", () => {
  it("calculates annual Pro plan + order bump + post-purchase OTO totals accurately", () => {
    const base = calculateOrderTotals({ sku: "pro", billing: "yr", includeOrderBump: false });
    expect(base.mode).toBe("subscription");
    expect(base.planTier).toBe("pro");
    expect(base.totalCents).toBe(12000);
    expect(base.totalCredits).toBe(2000);
    expect(base.lines).toHaveLength(1);

    const withBump = calculateOrderTotals({ sku: "pro", billing: "yr", includeOrderBump: true });
    expect(withBump.totalCents).toBe(12000 + ORDER_BUMP_OFFER.priceCents);
    expect(withBump.totalCredits).toBe(2000 + ORDER_BUMP_OFFER.bonusCredits);
    expect(withBump.lines).toHaveLength(2);

    const withOto = calculateOrderTotals({
      sku: "pro",
      billing: "yr",
      includeOrderBump: true,
      includeOto: true,
    });
    expect(withOto.totalCents).toBe(12000 + ORDER_BUMP_OFFER.priceCents + OTO_UPSELL_OFFER.priceCents);
    expect(withOto.totalCredits).toBe(2000 + ORDER_BUMP_OFFER.bonusCredits + OTO_UPSELL_OFFER.bonusCredits);
    expect(withOto.lines).toHaveLength(3);
  });

  it("calculates one-time credit bundles with savings and payment mode", () => {
    expect(CREDIT_BUNDLES).toHaveLength(3);
    const bundle = calculateOrderTotals({ sku: "bundle_750", includeOrderBump: true });
    expect(bundle.mode).toBe("payment");
    expect(bundle.planTier).toBeNull();
    expect(bundle.totalCents).toBe(1900 + 1900);
    expect(bundle.totalCredits).toBe(750 + 100);
    expect(formatUsd(bundle.totalCents)).toBe("$38");
  });

  it("strictly enforces Stripe Test mode keys and rejects live keys", () => {
    expect(assertTestModeStripeKey(undefined)).toBeNull();
    expect(assertTestModeStripeKey("")).toBeNull();
    expect(assertTestModeStripeKey("sk_test_123456")).toBe("sk_test_123456");
    expect(assertTestModeStripeKey("rk_test_123456")).toBe("rk_test_123456");
    expect(() => assertTestModeStripeKey("sk_live_danger")).toThrow(/Refusing live Stripe key/);
    expect(() => assertTestModeStripeKey("rk_live_danger")).toThrow(/Refusing live Stripe key/);
  });

  it("builds Stripe Checkout Session form params with order bump line item and upsell success_url", () => {
    const params = buildStripeCheckoutParams(
      {
        sku: "pro",
        billing: "yr",
        includeOrderBump: true,
        email: "buyer@example.com",
        userId: "user_123",
      },
      "https://realdesigns.ai",
    );
    expect(params.get("mode")).toBe("subscription");
    expect(params.get("customer_email")).toBe("buyer@example.com");
    expect(params.get("success_url")).toContain("/checkout/upsell");
    expect(params.get("line_items[0][price_data][unit_amount]")).toBe("12000");
    expect(params.get("line_items[1][price_data][unit_amount]")).toBe("1900");
    expect(params.get("metadata[order_bump]")).toBe("1");
    expect(params.get("metadata[credits_to_grant]")).toBe("2100");
  });

  it("verifies valid Stripe webhook HMAC-SHA256 signatures and rejects tampered/expired ones", () => {
    const secret = "whsec_test_secret_123";
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const now = 1760000000;
    const sig = createHmac("sha256", secret).update(`${now}.${body}`, "utf8").digest("hex");

    expect(verifyStripeWebhookSignature(body, `t=${now},v1=${sig}`, secret, 300, now + 10)).toBe(
      true,
    );
    expect(
      verifyStripeWebhookSignature(body + "x", `t=${now},v1=${sig}`, secret, 300, now + 10),
    ).toBe(false);
    expect(
      verifyStripeWebhookSignature(body, `t=${now},v1=${sig}`, secret, 300, now + 600),
    ).toBe(false);
  });
});

describe("order confirmation gate", () => {
  const REAL = "cs_test_a1B2c3D4e5F6g7H8i9J0";
  const KEY = "sk_test_unit";
  const stripe = (body: Record<string, unknown>, ok = true) => {
    let calls = 0;
    const impl = (async () => {
      calls += 1;
      return { ok, json: async () => body } as Response;
    }) as unknown as typeof fetch;
    return { impl, calls: () => calls };
  };

  it("accepts only ids Stripe issued, never the preview placeholder", () => {
    expect(isRealCheckoutSessionId(REAL)).toBe(true);
    expect(isRealCheckoutSessionId("cs_live_a1B2c3D4e5F6g7H8i9J0")).toBe(true);
    expect(isRealCheckoutSessionId("cs_test_preview")).toBe(false);
    expect(isRealCheckoutSessionId("cs_test_preview_lx91k2abcdefgh")).toBe(false);
    expect(isRealCheckoutSessionId("")).toBe(false);
    expect(isRealCheckoutSessionId("cs_test_short")).toBe(false);
    expect(isRealCheckoutSessionId("pi_test_a1B2c3D4e5F6g7H8i9J0")).toBe(false);
  });

  it("refuses signed-out visitors and placeholder sessions without asking Stripe", async () => {
    const s = stripe({ id: REAL, payment_status: "paid" });
    expect(await verifyPaidCheckoutSession(REAL, null, s.impl, KEY)).toBe(false);
    expect(await verifyPaidCheckoutSession("cs_test_preview", "u1", s.impl, KEY)).toBe(false);
    expect(await verifyPaidCheckoutSession("", "u1", s.impl, KEY)).toBe(false);
    expect(s.calls()).toBe(0);
  });

  it("allows a signed-in user with a paid or completed session", async () => {
    expect(
      await verifyPaidCheckoutSession(REAL, "u1", stripe({ id: REAL, payment_status: "paid" }).impl, KEY),
    ).toBe(true);
    expect(
      await verifyPaidCheckoutSession(
        REAL,
        "u1",
        stripe({ id: REAL, status: "complete", payment_status: "unpaid", metadata: { user_id: "u1" } }).impl,
        KEY,
      ),
    ).toBe(true);
  });

  it("refuses unpaid sessions, another user's session, Stripe errors and missing keys", async () => {
    const unpaid = stripe({ id: REAL, status: "open", payment_status: "unpaid" });
    expect(await verifyPaidCheckoutSession(REAL, "u1", unpaid.impl, KEY)).toBe(false);
    const other = stripe({ id: REAL, payment_status: "paid", metadata: { user_id: "u2" } });
    expect(await verifyPaidCheckoutSession(REAL, "u1", other.impl, KEY)).toBe(false);
    const failed = stripe({ error: {} }, false);
    expect(await verifyPaidCheckoutSession(REAL, "u1", failed.impl, KEY)).toBe(false);
    const throws = (async () => {
      throw new Error("network");
    }) as unknown as typeof fetch;
    expect(await verifyPaidCheckoutSession(REAL, "u1", throws, KEY)).toBe(false);
    const paid = stripe({ id: REAL, payment_status: "paid" });
    expect(await verifyPaidCheckoutSession(REAL, "u1", paid.impl, "")).toBe(false);
    expect(await verifyPaidCheckoutSession(REAL, "u1", paid.impl, "sk_live_x")).toBe(false);
  });

  it("reads order flags without surrounding quotes", () => {
    expect(checkoutFlag("0")).toBe(0);
    expect(checkoutFlag(1)).toBe(1);
    expect(checkoutFlag('"1"')).toBe(1);
    expect(checkoutFlag("%220%22")).toBe(0);
    expect(checkoutFlag(undefined)).toBe(0);
    expect(stripQuotes('"cs_test_abc"')).toBe("cs_test_abc");
  });
});
