import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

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
