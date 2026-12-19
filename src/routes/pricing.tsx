import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { useState } from "react";

import { CheckoutDrawer } from "@/components/checkout/CheckoutDrawer";
import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import {
  CREDIT_BUNDLES,
  formatUsd,
  type BillingCycle,
  type CheckoutSku,
  type PlanSku,
} from "@/lib/stripe-catalog";
import { absoluteUrl } from "@/lib/site";
import "@/styles/rd-site.css";
import "@/styles/rd-checkout.css";

const TITLE = "Pricing & Credit Bundles — REAL DESIGNS";
const DESC =
  "Start free with 5 designs a day. Simple plans and one-time credit bundles for homeowners, real estate agents, investors and staging teams.";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/pricing") },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: absoluteUrl("/og-cover.jpg") },
      { name: "twitter:image", content: absoluteUrl("/og-cover.jpg") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/pricing") }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map(([q, a]) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "REAL DESIGNS",
          applicationCategory: "DesignApplication",
          operatingSystem: "Web",
          offers: PLANS.map((p) => ({
            "@type": "Offer",
            name: p.n,
            price: String(p.yr),
            priceCurrency: "USD",
            url: absoluteUrl("/pricing"),
            availability: "https://schema.org/InStock",
          })),
        }),
      },
    ],
  }),
  component: PricingPage,
});

type Plan = {
  sku: PlanSku | null;
  n: string;
  mo: number;
  yr: number;
  who: string;
  cta: string;
  pop?: boolean;
  f: string[];
};

const PLANS: Plan[] = [
  {
    sku: null,
    n: "Free",
    mo: 0,
    yr: 0,
    who: "Homeowners Trying Ideas",
    cta: "Start Free",
    f: [
      "5 Designs A Day",
      "Interiors, Exteriors & Landscapes",
      "Full Style Library & Reality Lock",
      "Virtual Staging & Declutter",
      "Watermarked Standard Resolution",
    ],
  },
  {
    sku: "starter",
    n: "Starter",
    mo: 15,
    yr: 7,
    who: "One Property At A Time",
    cta: "Choose Starter",
    f: [
      "200 Credits A Month",
      "Clean HD, No Watermark",
      "Shopping List With Product Links",
      "AI Style Matching & Presets",
      "Before & After Presentation",
      "Personal Use License",
    ],
  },
  {
    sku: "pro",
    n: "Pro",
    mo: 25,
    yr: 10,
    who: "Multiple Active Projects",
    cta: "Choose Pro",
    pop: true,
    f: [
      "2,000 Credits A Month",
      "Everything In Starter",
      "Commercial License",
      "Batch Listing Staging",
      "Priority Render Queue",
      "5 Team Seats",
    ],
  },
  {
    sku: "studio",
    n: "Studio",
    mo: 35,
    yr: 13,
    who: "Teams & Client Work",
    cta: "Choose Studio",
    f: [
      "4,000 Credits A Month",
      "Everything In Pro",
      "Video Walkthroughs",
      "2D To 3D Floor Plans",
      "Client Approval Portal",
      "Unlimited Team Seats",
    ],
  },
];

const CHOOSER = [
  {
    plan: "Starter",
    a: "One Property At A Time",
    b: "Personal Redesigns",
    c: "Best For Homeowners",
  },
  {
    plan: "Pro",
    a: "Multiple Active Projects",
    b: "Batch Staging & Commercial Use",
    c: "Best For Investors & Agents",
  },
  {
    plan: "Studio",
    a: "Teams & Client Work",
    b: "Video Walkthroughs & Floor Plans",
    c: "Best For Staging Teams",
  },
];

const FAQ: [string, string][] = [
  [
    "Do I Need A Credit Card For Free?",
    "No. Free gives you five designs a day with every tool and style, no card required.",
  ],
  [
    "What Is A Credit?",
    "One credit generates one design, virtual staging, declutter, swap or presentation. 3D floor plans use 6 credits and video walkthroughs use 40.",
  ],
  [
    "Can I Buy Credits Without Subscribing?",
    "Yes. Pick any One-Time Credit Bundle below — credits never expire and unlock instantly after checkout.",
  ],
  [
    "Can I Switch Or Cancel Anytime?",
    "Yes. Upgrade, downgrade or cancel from Billing in one click. Paid plans keep access through the end of the billing period.",
  ],
  [
    "Is There A Money Back Guarantee?",
    "Yes. Every paid plan carries a 30-day money back guarantee.",
  ],
];

function PricingPage() {
  const [bill, setBill] = useState<BillingCycle>("yr");
  const [selectedSku, setSelectedSku] = useState<CheckoutSku | null>(null);

  return (
    <div className="rd-site rd-lp rd-pricing">
      <SiteHeader />

      <section className="alt">
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Pricing</span>
            <h1>Start Free. Upgrade When A Project Gets Real.</h1>
            <p className="lede lede-wide">
              Every plan includes every design tool. Choose a monthly subscription or grab a
              one-time credit bundle with zero commitment.
            </p>
          </div>

          <div className="bill">
            <div className="seg">
              <button
                type="button"
                className={bill === "mo" ? "on" : ""}
                onClick={() => setBill("mo")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={bill === "yr" ? "on" : ""}
                onClick={() => setBill("yr")}
              >
                Annual
              </button>
            </div>
            <span className="save">Save Up To 63% Yearly</span>
          </div>

          <div className="plans plans-tidy">
            {PLANS.map((p) => (
              <div className={`plan${p.pop ? " pop" : ""}`} key={p.n}>
                <h3>{p.n}</h3>
                <div className="who">{p.who}</div>
                <div className="pr">
                  <b>${p[bill]}</b>
                  <span>/month</span>
                </div>
                <div className="bill-exp">
                  {p.mo === 0
                    ? "Free forever, no card required"
                    : bill === "yr"
                      ? `Billed $${p.yr * 12} annually`
                      : `Billed $${p.mo} monthly`}
                </div>
                {p.sku ? (
                  <button
                    type="button"
                    className={`btn ${p.pop ? "btn-primary" : "btn-ghost"} btn-block`}
                    onClick={() => setSelectedSku(p.sku)}
                    data-testid={`choose-plan-${p.sku}`}
                  >
                    {p.cta}
                  </button>
                ) : (
                  <a href="/auth" className="btn btn-ghost btn-block">
                    {p.cta}
                  </a>
                )}
                <ul>
                  {p.f.map((f) => (
                    <li key={f}>
                      <Check size={16} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="price-more">
            <a href="/pricing/compare">
              Compare Every Feature <ArrowRight size={15} />
            </a>
          </p>

          <p className="price-trust">
            No credit card to start &middot; Cancel anytime &middot; 30 day money back on paid plans
          </p>
        </div>
      </section>

      {/* One-Time Credit Bundles */}
      <section className="rd-bundles-sec" id="bundles">
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">One-Time Credit Bundles</span>
            <h2>No Subscription? Grab A Credit Bundle.</h2>
            <p className="lede lede-wide">
              Pay once, keep your credits forever. Perfect for single listings, flip projections, or
              topping up your workspace balance before a big pitch.
            </p>
          </div>

          <div className="rd-bundles-grid">
            {CREDIT_BUNDLES.map((b) => (
              <div className={`rd-bundle-card${b.popular ? " pop" : ""}`} key={b.sku}>
                {b.badge && <span className="rd-bundle-badge">{b.badge}</span>}
                <h3>{b.name}</h3>
                <div className="rd-bundle-price">
                  <b>{formatUsd(b.priceCents)}</b>
                  <s>{formatUsd(b.compareAtCents)}</s>
                </div>
                <div className="rd-bundle-sub">
                  One-time payment &middot; <span className="mono">{b.perCreditLabel}</span>
                </div>

                <ul className="rd-bundle-list">
                  {b.highlights.map((h) => (
                    <li key={h}>
                      <Check size={16} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={`btn ${b.popular ? "btn-primary" : "btn-ghost"} btn-block`}
                  onClick={() => setSelectedSku(b.sku)}
                  data-testid={`buy-${b.sku}`}
                >
                  <Sparkles size={15} />
                  Buy {b.credits.toLocaleString()} Credits &mdash; {formatUsd(b.priceCents)}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Choose Your Plan</span>
            <h2>Which Plan Is For Me?</h2>
          </div>

          <div className="chooser">
            {CHOOSER.map((c) => (
              <div className="ch" key={c.plan}>
                <b>{c.plan}</b>
                <span>{c.a}</span>
                <span>{c.b}</span>
                <em>{c.c}</em>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <div className="credit-note">
            <h3>One Balance. Every Tool.</h3>
            <p>
              Use credits for designs, floor plans and walkthroughs. Most redesigns use one credit.
              Your dashboard always shows the cost before you generate.
            </p>
            <a href="/pricing/credits" className="lnk">
              See Credit Usage <ArrowRight size={15} />
            </a>
          </div>

          <div className="oneoff">
            <div>
              <h4>Only Need One Project?</h4>
              <p>Purchase a room, listing, whole home or renovation package without subscribing.</p>
            </div>
            <a href="/pricing/credits#packs" className="btn btn-ghost">
              View Project Packs
            </a>
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow">Questions</span>
            <h2>Answers Before You Choose.</h2>
          </div>

          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <div className="final-cta">
            <h2>Start With Five Free Designs Today.</h2>
            <p>No card, no commitment. Upgrade the moment a project gets real.</p>
            <div className="cta-row">
              <a href="/auth" className="btn btn-primary">
                Start Free
              </a>
              <a href="/founders" className="btn btn-ghost">
                See Founding Member Pricing
              </a>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />

      <CheckoutDrawer
        sku={selectedSku}
        billing={bill}
        onBillingChange={setBill}
        onClose={() => setSelectedSku(null)}
      />
    </div>
  );
}
