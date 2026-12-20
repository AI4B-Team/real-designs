import { ArrowRight, Check, Lock, Sparkles, X } from "lucide-react";
import { useState } from "react";

import {
  calculateOrderTotals,
  formatUsd,
  isPlanSku,
  ORDER_BUMP_OFFER,
  type BillingCycle,
  type CheckoutSku,
} from "@/lib/stripe-catalog";
import { createCheckoutSession } from "@/lib/stripe-checkout.functions";

interface CheckoutDrawerProps {
  sku: CheckoutSku | null;
  billing: BillingCycle;
  onBillingChange: (b: BillingCycle) => void;
  onClose: () => void;
}

export function CheckoutDrawer({
  sku,
  billing,
  onBillingChange,
  onClose,
}: CheckoutDrawerProps) {
  const [includeBump, setIncludeBump] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sku) return null;

  const summary = calculateOrderTotals({
    sku,
    billing,
    includeOrderBump: includeBump,
  });

  async function handleCheckout() {
    if (!sku) return;
    setSubmitting(true);
    setError(null);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      const result = await createCheckoutSession({
        data: {
          sku,
          billing,
          includeOrderBump: includeBump,
          email: email.trim() || undefined,
          origin,
        },
      });
      if (typeof window !== "undefined") {
        window.location.assign(result.url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start Stripe Test checkout.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="rd-ck-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="RealDesigns Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rd-ck-drawer">
        <div className="rd-ck-head">
          <div>
            <h2>Complete Your Order</h2>
          </div>
          <button
            type="button"
            className="rd-ck-close"
            onClick={onClose}
            aria-label="Close checkout"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rd-ck-body">
          <div className="rd-ck-testbar">
            <span className="rd-ck-testdot" />
            <span>
              <strong>Stripe Test Mode</strong> · Sandbox <span className="mono">acct_1Uo5VdD5Ug7MgF0P</span> · No real card charged
            </span>
          </div>

          {isPlanSku(sku) && (
            <div className="rd-ck-cycle" role="group" aria-label="Billing cycle">
              <button
                type="button"
                className={billing === "mo" ? "on" : ""}
                onClick={() => onBillingChange("mo")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={billing === "yr" ? "on" : ""}
                onClick={() => onBillingChange("yr")}
              >
                Annual (Save up to 63%)
              </button>
            </div>
          )}

          {/* Ecom Order Bump */}
          <label
            className={`rd-bump${includeBump ? " on" : ""}`}
            data-testid="order-bump-card"
          >
            <div className="rd-bump-top">
              <input
                type="checkbox"
                className="rd-bump-check"
                checked={includeBump}
                onChange={(e) => setIncludeBump(e.target.checked)}
                data-testid="order-bump-checkbox"
              />
              <div>
                <span className="rd-bump-tag">{ORDER_BUMP_OFFER.savingsLabel}</span>
                <div className="rd-bump-title">{ORDER_BUMP_OFFER.headline}</div>
                <p className="rd-bump-desc">{ORDER_BUMP_OFFER.description}</p>
                <div className="rd-bump-price">
                  <b>+{formatUsd(ORDER_BUMP_OFFER.priceCents)}</b>
                  <s>{formatUsd(ORDER_BUMP_OFFER.compareAtCents)}</s>
                  <span style={{ color: "var(--ok)", fontWeight: 600 }}>
                    +{ORDER_BUMP_OFFER.bonusCredits} Bonus Credits
                  </span>
                </div>
              </div>
            </div>
          </label>

          {/* Itemized Summary */}
          <div className="rd-ck-summary" data-testid="checkout-summary">
            {summary.lines.map((line) => (
              <div className="rd-ck-line" key={line.sku}>
                <div>
                  <strong>{line.label}</strong>
                  <small>{line.detail}</small>
                </div>
                <div className="mono" style={{ fontWeight: 700 }}>
                  {formatUsd(line.amountCents)}
                </div>
              </div>
            ))}

            <div className="rd-ck-credits">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Sparkles size={15} style={{ color: "var(--red)" }} />
                Total Credits Unlocked Instantly
              </span>
              <strong className="mono" data-testid="checkout-credits">
                {summary.totalCredits.toLocaleString()} credits
              </strong>
            </div>

            <div className="rd-ck-total">
              <div>
                <strong>Due Today</strong>
                {summary.savingsCents > 0 && (
                  <div style={{ fontSize: "0.78rem", color: "var(--ok)", fontWeight: 600 }}>
                    You save {formatUsd(summary.savingsCents)} today
                  </div>
                )}
              </div>
              <b className="mono" data-testid="checkout-total">
                {formatUsd(summary.totalCents)}
              </b>
            </div>
          </div>

          <div className="rd-ck-field">
            <label htmlFor="rd-ck-email">Receipt & Workspace Email (optional)</label>
            <input
              id="rd-ck-email"
              type="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {error && (
            <p style={{ color: "var(--red)", fontSize: "0.85rem", fontWeight: 600 }}>{error}</p>
          )}

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={submitting}
            onClick={handleCheckout}
            data-testid="checkout-submit-btn"
          >
            <Lock size={15} />
            {submitting
              ? "Creating Test Checkout..."
              : `Continue To Secure Checkout (${formatUsd(summary.totalCents)})`}
            <ArrowRight size={15} />
          </button>

          <p className="rd-ck-trust">
            <Check size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />
            Instant automated credit delivery · Cancel anytime · 30-day money-back guarantee
          </p>
        </div>
      </div>
    </div>
  );
}
