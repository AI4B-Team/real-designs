import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowRight, Check, CheckCircle2, Sparkles, Zap } from "lucide-react";
import { useState } from "react";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import {
  calculateOrderTotals,
  formatUsd,
  isCheckoutSku,
  OTO_UPSELL_OFFER,
  type BillingCycle,
  type CheckoutSku,
} from "@/lib/stripe-catalog";
import { checkoutFlag, stripQuotes, type CheckoutFlag } from "@/lib/checkout-search";
import {
  createUpsellCheckoutSession,
  verifyCheckoutSession,
} from "@/lib/stripe-checkout.functions";
import "@/styles/rd-site.css";
import "@/styles/rd-checkout.css";

interface UpsellSearch {
  session_id: string;
  sku: CheckoutSku;
  billing: BillingCycle;
  bump: CheckoutFlag;
}

export const Route = createFileRoute("/checkout/upsell")({
  validateSearch: (search: Record<string, unknown>): UpsellSearch => {
    const rawSku = stripQuotes(search["sku"] ?? "pro");
    return {
      session_id: stripQuotes(search["session_id"]),
      sku: isCheckoutSku(rawSku) ? rawSku : "pro",
      billing: stripQuotes(search["billing"]) === "mo" ? "mo" : "yr",
      bump: checkoutFlag(search["bump"]),
    };
  },
  /* The sign-in session lives in the browser, so the paid-order check runs
     there: nothing about the order is rendered on the server. */
  ssr: false,
  beforeLoad: async ({ search }) => {
    const res = await verifyCheckoutSession({ data: { sessionId: search.session_id } }).catch(
      () => ({ valid: false }),
    );
    if (!res.valid) throw redirect({ to: "/pricing" });
  },
  head: () => ({
    meta: [
      { title: "One-Time Upgrade Offer | REAL DESIGNS" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CheckoutUpsellPage,
});

function CheckoutUpsellPage() {
  const search = Route.useSearch();
  const includeBump = search.bump === 1;
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialOrder = calculateOrderTotals({
    sku: search.sku,
    billing: search.billing,
    includeOrderBump: includeBump,
  });

  const combinedCredits = initialOrder.totalCredits + OTO_UPSELL_OFFER.bonusCredits;

  async function handleAcceptOto() {
    setAccepting(true);
    setError(null);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      const res = await createUpsellCheckoutSession({
        data: {
          parentSessionId: search.session_id,
          sku: search.sku,
          billing: search.billing,
          includeOrderBump: includeBump,
          origin,
        },
      });
      if (typeof window !== "undefined") {
        window.location.assign(res.url);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process upgrade offer.");
      setAccepting(false);
    }
  }

  return (
    <div className="rd-site rd-funnel-page">
      <SiteHeader />

      <div className="rd-funnel-wrap">
        <div className="rd-steps">
          <div className="rd-step done">
            <CheckCircle2 size={16} />
            1. Order Complete
          </div>
          <div className="rd-step active">
            <Zap size={16} />
            2. Exclusive One-Time Upgrade
          </div>
          <div className="rd-step">3. Workspace Ready</div>
        </div>

        <div className="rd-oto-card">
          <span className="rd-oto-pill" style={{ textTransform: "none" }}>
            <Sparkles size={13} />
            {OTO_UPSELL_OFFER.savingsLabel}
          </span>

          <h1>{OTO_UPSELL_OFFER.headline}</h1>
          <p className="lede" style={{ marginTop: 8 }}>
            Your base order ({initialOrder.totalCredits.toLocaleString()} credits) is confirmed.
            Before you enter Studio, add our best-value video &amp; credit expansion pack at a
            one-time 63% discount.
          </p>

          <div className="rd-oto-grid">
            <div className="rd-oto-box">
              <strong style={{ fontSize: "0.95rem" }}>What Gets Added Instantly</strong>
              <ul className="rd-oto-bullets">
                {OTO_UPSELL_OFFER.bullets.map((b) => (
                  <li key={b}>
                    <Check size={17} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div
                style={{
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: "1px solid var(--line)",
                  fontSize: "0.84rem",
                  color: "var(--mute)",
                }}
              >
                New workspace balance with upgrade:{" "}
                <strong className="mono" style={{ color: "var(--ink)" }}>
                  {combinedCredits.toLocaleString()} credits
                </strong>
              </div>
            </div>

            <div className="rd-oto-pricebox">
              <div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    letterSpacing: "0.06em",
                    color: "rgba(255,255,255,0.7)",
                    marginBottom: 8,
                  }}
                >
                  One-Time Upgrade Price
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                  <span style={{ fontSize: "0.9rem", color: "rgba(255,255,255,0.7)" }}>
                    Retail Price
                  </span>
                  <s style={{ fontSize: "1.45rem", color: "rgba(255,255,255,0.7)", marginLeft: 0 }}>
                    {formatUsd(OTO_UPSELL_OFFER.compareAtCents)}
                  </s>
                </div>
                <div style={{ fontSize: "0.9rem", marginBottom: 8 }}>Today's One-Time Price</div>
                <div className="big">{formatUsd(OTO_UPSELL_OFFER.priceCents)}</div>
                <div
                  style={{
                    display: "inline-block",
                    marginTop: 16,
                    padding: "7px 12px",
                    borderRadius: 999,
                    background: "var(--ok)",
                    color: "var(--white)",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  You Save {formatUsd(OTO_UPSELL_OFFER.compareAtCents - OTO_UPSELL_OFFER.priceCents)} (63% Off)
                </div>
                <div style={{ fontSize: "0.9rem", marginTop: 12 }}>
                  Just ${(OTO_UPSELL_OFFER.priceCents / 100 / OTO_UPSELL_OFFER.bonusCredits).toFixed(3)} Per Credit
                </div>
                <p style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.75)", marginTop: 10 }}>
                  One-time charge &middot; Credits never expire
                </p>
              </div>

              <div style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={handleAcceptOto}
                  disabled={accepting}
                  data-testid="oto-accept-btn"
                >
                  {accepting
                    ? "Adding Upgrade..."
                    : `Yes! Add 500 Credits + 4K Video Pack (+${formatUsd(OTO_UPSELL_OFFER.priceCents)})`}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p style={{ color: "var(--red)", fontSize: "0.88rem", fontWeight: 600 }}>{error}</p>
          )}

          <Link
            to="/checkout/success"
            search={{
              session_id: search.session_id,
              sku: search.sku,
              billing: search.billing,
              bump: includeBump ? 1 : 0,
              oto: 0,
            }}
            className="rd-oto-decline"
            data-testid="oto-decline-link"
          >
            No thanks, skip this one-time 63% discount and take me to my workspace
          </Link>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
