import { createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import {
  calculateOrderTotals,
  formatUsd,
  isCheckoutSku,
  type BillingCycle,
  type CheckoutSku,
} from "@/lib/stripe-catalog";
import { checkoutFlag, stripQuotes, type CheckoutFlag } from "@/lib/checkout-search";
import { verifyCheckoutSession } from "@/lib/stripe-checkout.functions";
import "@/styles/rd-site.css";
import "@/styles/rd-checkout.css";

interface SuccessSearch {
  session_id: string;
  sku: CheckoutSku;
  billing: BillingCycle;
  bump: CheckoutFlag;
  oto: CheckoutFlag;
}

export const Route = createFileRoute("/checkout/success")({
  validateSearch: (search: Record<string, unknown>): SuccessSearch => {
    const rawSku = stripQuotes(search["sku"] ?? "pro");
    return {
      session_id: stripQuotes(search["session_id"]),
      sku: isCheckoutSku(rawSku) ? rawSku : "pro",
      billing: stripQuotes(search["billing"]) === "mo" ? "mo" : "yr",
      bump: checkoutFlag(search["bump"]),
      oto: checkoutFlag(search["oto"]),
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
      { title: "Your Order | REAL DESIGNS" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CheckoutSuccessPage,
});

function CheckoutSuccessPage() {
  const search = Route.useSearch();
  const summary = calculateOrderTotals({
    sku: search.sku,
    billing: search.billing,
    includeOrderBump: search.bump === 1,
    includeOto: search.oto === 1,
  });

  return (
    <div className="rd-site rd-funnel-page">
      <SiteHeader />

      <div className="rd-funnel-wrap">
        <div className="rd-steps">
          <div className="rd-step done">
            <CheckCircle2 size={16} />
            1. Order Complete
          </div>
          <div className="rd-step done">
            <CheckCircle2 size={16} />
            2. Upgrade Selected
          </div>
          <div className="rd-step active">
            <Sparkles size={16} />
            3. Workspace Ready
          </div>
        </div>

        <div className="rd-oto-card">
          <div className="rd-success-banner">
            <CheckCircle2 size={28} style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ display: "block", fontSize: "1.05rem" }}>
                Order Confirmed: Credits Added Automatically
              </strong>
              <span style={{ fontSize: "0.86rem" }}>
                Order Reference <span className="mono">{search.session_id}</span>
              </span>
            </div>
          </div>

          <h1 style={{ fontSize: "clamp(1.7rem, 3vw, 2.2rem)" }}>
            Your Workspace Is Loaded And Ready.
          </h1>

          <div className="rd-balance-card">
            <div>
              <div
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "rgba(255,255,255,0.7)",
                }}
              >
                Credited Balance Added Today
              </div>
              <b className="mono" data-testid="confirmed-credits">
                +{summary.totalCredits.toLocaleString()} Credits
              </b>
            </div>
            <a href="/app" className="btn btn-primary">
              Launch RealDesigns Studio
              <ArrowRight size={15} />
            </a>
          </div>

          <div className="rd-ck-summary">
            <div style={{ fontSize: "0.8rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mute)" }}>
              Order Summary
            </div>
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
            <div className="rd-ck-total">
              <div>
                <strong>Total Charged</strong>
                {summary.savingsCents > 0 && (
                  <div style={{ fontSize: "0.8rem", color: "var(--ok)", fontWeight: 600 }}>
                    Total bundle &amp; upgrade savings: {formatUsd(summary.savingsCents)}
                  </div>
                )}
              </div>
              <b className="mono" data-testid="confirmed-total">
                {formatUsd(summary.totalCents)}
              </b>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
            <a href="/app" className="btn btn-primary">
              Open Studio &amp; Start Designing
              <ArrowRight size={15} />
            </a>
            <a href="/pricing" className="btn btn-ghost">
              Back to Pricing
            </a>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
