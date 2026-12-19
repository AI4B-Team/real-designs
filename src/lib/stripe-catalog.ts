/**
 * Canonical Stripe Test-mode catalog for RealDesigns plans, one-time credit
 * bundles, checkout order bump, and post-purchase one-time upsell (OTO).
 *
 * Pure and dependency-free so client checkout UI, server Checkout Session
 * creation, and webhook fulfillment always agree on exact cents and credits.
 */

import type { PlanTier } from "@/lib/plan";

export type BillingCycle = "mo" | "yr";

export type PlanSku = "starter" | "pro" | "studio";
export type BundleSku = "bundle_250" | "bundle_750" | "bundle_2000";
export type CheckoutSku = PlanSku | BundleSku;

export interface PlanOffer {
  sku: PlanSku;
  kind: "plan";
  planTier: Exclude<PlanTier, "free">;
  name: string;
  tagline: string;
  monthlyCents: number;
  annualMonthlyCents: number;
  annualTotalCents: number;
  monthlyCredits: number;
  popular?: boolean;
  savingsBadge: string;
  features: string[];
}

export interface BundleOffer {
  sku: BundleSku;
  kind: "bundle";
  name: string;
  credits: number;
  priceCents: number;
  compareAtCents: number;
  perCreditLabel: string;
  badge?: string;
  popular?: boolean;
  highlights: string[];
}

export interface AddonOffer {
  sku: "bump_hd_pack" | "oto_power_pack";
  name: string;
  shortName: string;
  headline: string;
  description: string;
  priceCents: number;
  compareAtCents: number;
  bonusCredits: number;
  savingsLabel: string;
  bullets: string[];
}

export const PLAN_OFFERS: Record<PlanSku, PlanOffer> = {
  starter: {
    sku: "starter",
    kind: "plan",
    planTier: "starter",
    name: "Starter",
    tagline: "One Property At A Time",
    monthlyCents: 1500,
    annualMonthlyCents: 700,
    annualTotalCents: 8400,
    monthlyCredits: 200,
    savingsBadge: "Save 53% Yearly",
    features: [
      "200 Credits A Month",
      "Clean HD, No Watermark",
      "Shopping List With Product Links",
      "AI Style Matching & Presets",
      "Before & After Presentation",
      "Personal Use License",
    ],
  },
  pro: {
    sku: "pro",
    kind: "plan",
    planTier: "pro",
    name: "Pro",
    tagline: "Multiple Active Projects",
    monthlyCents: 2500,
    annualMonthlyCents: 1000,
    annualTotalCents: 12000,
    monthlyCredits: 2000,
    popular: true,
    savingsBadge: "Save 60% Yearly",
    features: [
      "2,000 Credits A Month",
      "Everything In Starter",
      "Commercial License",
      "Batch Listing Staging",
      "Priority Render Queue",
      "5 Team Seats",
    ],
  },
  studio: {
    sku: "studio",
    kind: "plan",
    planTier: "studio",
    name: "Studio",
    tagline: "Teams & Client Work",
    monthlyCents: 3500,
    annualMonthlyCents: 1300,
    annualTotalCents: 15600,
    monthlyCredits: 4000,
    savingsBadge: "Save 63% Yearly",
    features: [
      "4,000 Credits A Month",
      "Everything In Pro",
      "Video Walkthroughs",
      "2D To 3D Floor Plans",
      "Client Approval Portal",
      "Unlimited Team Seats",
    ],
  },
};

export const CREDIT_BUNDLES: BundleOffer[] = [
  {
    sku: "bundle_250",
    kind: "bundle",
    name: "250 Credits Starter Pack",
    credits: 250,
    priceCents: 900,
    compareAtCents: 1200,
    perCreditLabel: "$0.036 / credit",
    badge: "No Subscription",
    highlights: [
      "250 HD room redesigns or virtual stagings",
      "Credits never expire",
      "Clean HD exports, no watermark",
    ],
  },
  {
    sku: "bundle_750",
    kind: "bundle",
    name: "750 Credits Pro Bundle",
    credits: 750,
    priceCents: 1900,
    compareAtCents: 2700,
    perCreditLabel: "$0.025 / credit",
    badge: "Save 30%",
    popular: true,
    highlights: [
      "750 HD renders, 3D floor plans & presentations",
      "Commercial & MLS listing rights included",
      "Priority render queue + credits never expire",
    ],
  },
  {
    sku: "bundle_2000",
    kind: "bundle",
    name: "2,000 Credits Power Bundle",
    credits: 2000,
    priceCents: 3900,
    compareAtCents: 7200,
    perCreditLabel: "$0.019 / credit",
    badge: "Best Value · Save 46%",
    highlights: [
      "2,000 credits for multi-property portfolios",
      "Enough for 50 cinematic video walkthroughs",
      "Commercial rights + credits never expire",
    ],
  },
];

export const BUNDLE_MAP: Record<BundleSku, BundleOffer> = {
  bundle_250: CREDIT_BUNDLES[0]!,
  bundle_750: CREDIT_BUNDLES[1]!,
  bundle_2000: CREDIT_BUNDLES[2]!,
};

export const ORDER_BUMP_OFFER: AddonOffer = {
  sku: "bump_hd_pack",
  name: "100 Bonus HD Renders + 4K Commercial Export Pack",
  shortName: "100 Bonus HD Renders + 4K Pack",
  headline: "One-Time Add-On: Add 100 Bonus HD Renders + 4K Commercial Exports",
  description:
    "Lock in 100 non-expiring bonus credits plus unlocked 4K print-ready commercial exports for MLS, Airbnb & investor pitch decks.",
  priceCents: 1900,
  compareAtCents: 4900,
  bonusCredits: 100,
  savingsLabel: "61% OFF · ONE-TIME",
  bullets: [
    "+100 non-expiring bonus credits added immediately",
    "4K ultra-sharp commercial export unlocked on all renders",
    "Normally $49 — available only during checkout",
  ],
};

export const OTO_UPSELL_OFFER: AddonOffer = {
  sku: "oto_power_pack",
  name: "500-Credit Power Pack + 4K Video Walkthrough Pack",
  shortName: "500-Credit Power + Video Pack",
  headline: "Wait — Upgrade Your Balance With 500 Bonus Credits + 4K Video Walkthroughs",
  description:
    "Turn your redesigned rooms into listing-ready cinematic video tours and client decks without burning through your monthly balance.",
  priceCents: 2900,
  compareAtCents: 7900,
  bonusCredits: 500,
  savingsLabel: "SAVE 63% · THIS PAGE ONLY",
  bullets: [
    "+500 non-expiring credits added to your workspace instantly",
    "Enough for 12 full cinematic video walkthroughs or 500 HD redesigns",
    "Priority GPU queue + agency presentation templates included",
  ],
};

export function isPlanSku(sku: string): sku is PlanSku {
  return sku === "starter" || sku === "pro" || sku === "studio";
}

export function isBundleSku(sku: string): sku is BundleSku {
  return sku === "bundle_250" || sku === "bundle_750" || sku === "bundle_2000";
}

export function isCheckoutSku(sku: string): sku is CheckoutSku {
  return isPlanSku(sku) || isBundleSku(sku);
}

export interface OrderLine {
  sku: string;
  label: string;
  detail: string;
  amountCents: number;
  compareAtCents?: number | undefined;
  credits: number;
  recurring?: "month" | "year";
}

export interface OrderSummary {
  sku: CheckoutSku;
  billing: BillingCycle;
  mode: "subscription" | "payment";
  planTier: Exclude<PlanTier, "free"> | null;
  lines: OrderLine[];
  totalCents: number;
  totalCredits: number;
  savingsCents: number;
}

export function calculateOrderTotals(input: {
  sku: CheckoutSku;
  billing?: BillingCycle;
  includeOrderBump?: boolean;
  includeOto?: boolean;
}): OrderSummary {
  const billing: BillingCycle = input.billing === "mo" ? "mo" : "yr";
  const lines: OrderLine[] = [];
  let mode: "subscription" | "payment" = "payment";
  let planTier: Exclude<PlanTier, "free"> | null = null;
  let savingsCents = 0;

  if (isPlanSku(input.sku)) {
    const plan = PLAN_OFFERS[input.sku];
    mode = "subscription";
    planTier = plan.planTier;
    const amountCents = billing === "yr" ? plan.annualTotalCents : plan.monthlyCents;
    const compareAtCents = billing === "yr" ? plan.monthlyCents * 12 : undefined;
    if (compareAtCents && compareAtCents > amountCents) {
      savingsCents += compareAtCents - amountCents;
    }
    lines.push({
      sku: plan.sku,
      label: `${plan.name} Plan (${billing === "yr" ? "Annual" : "Monthly"})`,
      detail:
        billing === "yr"
          ? `${plan.monthlyCredits.toLocaleString()} credits/mo · $${(plan.annualMonthlyCents / 100).toFixed(0)}/mo billed yearly`
          : `${plan.monthlyCredits.toLocaleString()} credits/mo · billed monthly`,
      amountCents,
      compareAtCents,
      credits: plan.monthlyCredits,
      recurring: billing === "yr" ? "year" : "month",
    });
  } else {
    const bundle = BUNDLE_MAP[input.sku];
    mode = "payment";
    if (bundle.compareAtCents > bundle.priceCents) {
      savingsCents += bundle.compareAtCents - bundle.priceCents;
    }
    lines.push({
      sku: bundle.sku,
      label: bundle.name,
      detail: `One-time payment · ${bundle.perCreditLabel} · never expires`,
      amountCents: bundle.priceCents,
      compareAtCents: bundle.compareAtCents,
      credits: bundle.credits,
    });
  }

  if (input.includeOrderBump) {
    savingsCents += ORDER_BUMP_OFFER.compareAtCents - ORDER_BUMP_OFFER.priceCents;
    lines.push({
      sku: ORDER_BUMP_OFFER.sku,
      label: ORDER_BUMP_OFFER.shortName,
      detail: "Order bump · +100 non-expiring bonus credits + 4K export",
      amountCents: ORDER_BUMP_OFFER.priceCents,
      compareAtCents: ORDER_BUMP_OFFER.compareAtCents,
      credits: ORDER_BUMP_OFFER.bonusCredits,
    });
  }

  if (input.includeOto) {
    savingsCents += OTO_UPSELL_OFFER.compareAtCents - OTO_UPSELL_OFFER.priceCents;
    lines.push({
      sku: OTO_UPSELL_OFFER.sku,
      label: OTO_UPSELL_OFFER.shortName,
      detail: "One-time upgrade · +500 bonus credits + 4K video pack",
      amountCents: OTO_UPSELL_OFFER.priceCents,
      compareAtCents: OTO_UPSELL_OFFER.compareAtCents,
      credits: OTO_UPSELL_OFFER.bonusCredits,
    });
  }

  const totalCents = lines.reduce((sum, l) => sum + l.amountCents, 0);
  const totalCredits = lines.reduce((sum, l) => sum + l.credits, 0);

  return {
    sku: input.sku,
    billing,
    mode,
    planTier,
    lines,
    totalCents,
    totalCredits,
    savingsCents,
  };
}

export function formatUsd(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}
