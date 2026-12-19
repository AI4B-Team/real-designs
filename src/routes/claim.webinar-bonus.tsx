import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Gift, Printer } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import { supabase } from "@/integrations/supabase/client";
import {
  buildBonusRoomLink,
  buildBonusTextMessage,
  buildOutreachMessages,
  clearAuthNext,
  FIRST_CLIENT_PRICING,
  LEAD_FINDER_STEPS,
  WEBINAR_BONUS_CREDITS,
  WEBINAR_BONUS_PATH,
} from "@/lib/webinar-bonus";
import { claimWebinarBonus, getWebinarBonusStatus } from "@/lib/webinar-bonus.functions";
import "@/styles/rd-site.css";
import "@/styles/rd-claim-bonus.css";

const TITLE = "Claim Your Webinar Bonus | REAL DESIGNS";
const DESC =
  "Unlock 25 Free HD Credits and the First-Client Launch Bundle from the REAL DESIGNS free online training.";

export const Route = createFileRoute("/claim/webinar-bonus")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClaimWebinarBonusPage,
});

type Phase =
  | { kind: "checking" }
  | { kind: "guest" }
  | { kind: "claiming"; userId: string }
  | { kind: "ready"; userId: string; granted: boolean; balance: number | null }
  | { kind: "error"; userId: string };

function ClaimWebinarBonusPage() {
  const claim = useServerFn(claimWebinarBonus);
  const status = useServerFn(getWebinarBonusStatus);
  const [phase, setPhase] = useState<Phase>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  // One claim request per member and attempt, even when effects run twice.
  const started = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setUserId(data.session?.user.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (userId === undefined) return;
    if (userId === null) {
      started.current = null;
      setPhase({ kind: "guest" });
      return;
    }
    const key = `${userId}:${attempt}`;
    if (started.current === key) return;
    started.current = key;
    // The member is here, so the stored return-to page has done its job.
    clearAuthNext();
    setPhase({ kind: "claiming", userId });
    (async () => {
      try {
        const result = await claim();
        if (result.ok) {
          setPhase({ kind: "ready", userId, granted: result.granted, balance: result.balance });
          return;
        }
        // The claim did not go through; show the bundle only if it was claimed before.
        const current = await status();
        setPhase(
          current.claimed
            ? { kind: "ready", userId, granted: false, balance: current.balance }
            : { kind: "error", userId },
        );
      } catch {
        setPhase({ kind: "error", userId });
      }
    })();
  }, [userId, attempt, claim, status]);

  return (
    <div className="rd-site wb-page">
      <SiteHeader />
      <main>
        <section className="wb-hero">
          <div className="wrap">
            <span className="eyebrow">Free Online Training Bonus</span>
            {phase.kind === "ready" ? (
              <ClaimedHero granted={phase.granted} balance={phase.balance} />
            ) : phase.kind === "guest" ? (
              <GuestHero />
            ) : phase.kind === "error" ? (
              <>
                <h1>We Could Not Add Your Credits Yet</h1>
                <p className="lede">
                  Nothing was added and nothing was lost. Try again, and your 25 Free HD Credits
                  will be added once.
                </p>
                <div className="wb-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setAttempt((n) => n + 1)}
                  >
                    Try Again
                  </button>
                  <Link to="/app" className="btn btn-ghost">
                    Open My Workspace
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h1>Unlocking Your Webinar Bonus</h1>
                <p className="lede" role="status">
                  One moment while we check your account.
                </p>
              </>
            )}
          </div>
        </section>

        {phase.kind === "ready" ? <LaunchBundle userId={phase.userId} /> : null}
      </main>
      <SiteFooter />
    </div>
  );
}

function GuestHero() {
  return (
    <>
      <h1>Your 25 Free HD Credits And First-Client Launch Bundle Are Waiting</h1>
      <p className="lede">
        Sign in or create a free account and your bonus is added to your workspace automatically.
        It takes less than a minute.
      </p>
      <ul className="wb-included">
        <li>
          <Check aria-hidden="true" /> 25 Free HD Credits, added once to your account
        </li>
        <li>
          <Check aria-hidden="true" /> Your own shareable Shop This Room demo link
        </li>
        <li>
          <Check aria-hidden="true" /> 10-Minute Vacant Listing Lead-Finder Playbook
        </li>
        <li>
          <Check aria-hidden="true" /> First-Client Pricing Menu you can print
        </li>
      </ul>
      <div className="wb-actions">
        <Link
          to="/auth"
          search={{ mode: "signup", next: WEBINAR_BONUS_PATH }}
          className="btn btn-primary btn-lg wb-cta"
        >
          Sign In or Create Free Account to Unlock Your 25 Free HD Credits & Launch Bundle
        </Link>
      </div>
      <p className="wb-fine">Free to start. No credit card required.</p>
    </>
  );
}

function ClaimedHero({ granted, balance }: { granted: boolean; balance: number | null }) {
  return (
    <>
      <p className="wb-badge" role="status">
        <Gift aria-hidden="true" />
        {granted
          ? `${WEBINAR_BONUS_CREDITS} Free HD Credits Added To Your Workspace`
          : `Your ${WEBINAR_BONUS_CREDITS} Free HD Credits Are Already In Your Workspace`}
      </p>
      <h1>Your First-Client Launch Bundle Is Unlocked</h1>
      <p className="lede">
        Everything below is yours to use today: a demo link to send, a way to find listings that
        need staging, and prices to quote.
      </p>
      <div className="wb-balance">
        <span>Your Credit Balance</span>
        <strong data-testid="wb-balance">
          {balance === null ? "Shown In Your Workspace" : `${balance.toLocaleString("en-US")} Credits`}
        </strong>
      </div>
      <div className="wb-actions wb-noprint">
        <Link to="/app" className="btn btn-primary">
          Open My Workspace
        </Link>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
          <Printer aria-hidden="true" /> Download / Print Launch Bundle PDF
        </button>
      </div>
    </>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" className="btn btn-ghost btn-sm wb-copy wb-noprint" onClick={copy}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

function LaunchBundle({ userId }: { userId: string }) {
  const link = buildBonusRoomLink(userId);
  const textMessage = buildBonusTextMessage(link);
  const outreach = buildOutreachMessages(link);

  return (
    <section className="wb-bundle" aria-labelledby="wb-bundle-title">
      <div className="wrap">
        <span className="eyebrow">First-Client Launch Bundle</span>
        <h2 id="wb-bundle-title">Everything You Need To Land Your First Paid Staging Client</h2>

        <article className="wb-card">
          <div className="wb-card-head">
            <span className="wb-num">1</span>
            <div>
              <h3>Instant Shareable "Shop This Room" Demo Link</h3>
              <p>
                This link is yours. It opens a before and after living room where every piece can
                be tapped and shopped. Send it to show an agent what you deliver.
              </p>
            </div>
          </div>
          <div className="wb-linkrow">
            <a href={link} target="_blank" rel="noreferrer" data-testid="wb-room-link">
              {link}
            </a>
            <CopyButton text={link} label="Copy Link" />
          </div>
          <h4>Ready-To-Paste Text Message</h4>
          <pre className="wb-script" data-testid="wb-text-message">
            {textMessage}
          </pre>
          <CopyButton text={textMessage} label="Copy Text Message" />
        </article>

        <article className="wb-card">
          <div className="wb-card-head">
            <span className="wb-num">2</span>
            <div>
              <h3>10-Minute Vacant Listing Lead-Finder Playbook</h3>
              <p>
                Use these searches to find empty and dated listings near you, then send one of the
                messages below.
              </p>
            </div>
          </div>
          <ol className="wb-steps">
            {LEAD_FINDER_STEPS.map((step) => (
              <li key={step.title}>
                <span className="wb-minutes">{step.minutes}</span>
                <h4>{step.title}</h4>
                <ul>
                  {step.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <p className="wb-fine">
            Filter names can differ slightly between the website and the phone app.
          </p>
          <h4>Copy-Paste Outreach Messages</h4>
          <div className="wb-outreach">
            {outreach.map((message) => (
              <div key={message.channel} className="wb-message">
                <div className="wb-message-head">
                  <span className="wb-chip">{message.channel}</span>
                  <strong>{message.title}</strong>
                </div>
                <pre className="wb-script">{message.body}</pre>
                <CopyButton text={message.body} label={`Copy ${message.channel}`} />
              </div>
            ))}
          </div>
        </article>

        <article className="wb-card">
          <div className="wb-card-head">
            <span className="wb-num">3</span>
            <div>
              <h3>First-Client Pricing Menu</h3>
              <p>Three offers to quote on your first call. Adjust them to your market.</p>
            </div>
          </div>
          <div className="wb-pricing">
            {FIRST_CLIENT_PRICING.map((tier) => (
              <div key={tier.name} className={tier.featured ? "wb-tier wb-tier-featured" : "wb-tier"}>
                {tier.featured ? <span className="wb-chip wb-chip-red">Most Popular</span> : null}
                <h4>{tier.name}</h4>
                <p className="wb-price">
                  {tier.price} <span>{tier.cadence}</span>
                </p>
                <p className="wb-bestfor">{tier.bestFor}</p>
                <ul>
                  {tier.deliverables.map((item) => (
                    <li key={item}>
                      <Check aria-hidden="true" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </article>

        <div className="wb-actions wb-noprint wb-end">
          <button type="button" className="btn btn-dark" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Download / Print Launch Bundle PDF
          </button>
          <Link to="/app" className="btn btn-primary">
            Open My Workspace
          </Link>
        </div>
      </div>
    </section>
  );
}
