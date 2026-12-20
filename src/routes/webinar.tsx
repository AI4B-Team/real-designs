import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import exteriorAfter from "@/assets/webinar/exterior-after.jpg.asset.json";
import exteriorBefore from "@/assets/webinar/exterior-before.jpg.asset.json";
import heroAfter from "@/assets/webinar/hero-after-dramatic.jpg.asset.json";
import heroBefore from "@/assets/webinar/hero-before-dramatic.jpg.asset.json";
import hosts from "@/assets/webinar/hosts-dolmar-keisha.jpg.asset.json";
import hostsThumb from "@/assets/webinar/hosts-thumb.jpg.asset.json";
import roomAfter from "@/assets/webinar/room-after.jpg.asset.json";
import roomBefore from "@/assets/webinar/room-before.jpg.asset.json";
import yardAfter from "@/assets/webinar/yard-after.jpg.asset.json";
import yardBefore from "@/assets/webinar/yard-before.jpg.asset.json";
import { absoluteUrl } from "@/lib/site";
import {
  WEBINAR_ROLES,
  WEBINAR_SESSIONS,
  webinarFieldErrors,
  type WebinarRegistrationInput,
  type WebinarRole,
  type WebinarSession,
} from "@/lib/webinar";
import { registerForWebinar } from "@/lib/webinar.functions";
import "@/styles/rd-webinar.css";

const TITLE =
  "Free Online Training: How To Get Paid To Virtually Stage Homes | RealDesigns With Dolmar & Keisha Cross";
const DESC =
  "Free online training with Dolmar & Keisha Cross: how to start a virtual staging and shoppable room design service with RealDesigns. Reserve your free seat.";

export const Route = createFileRoute("/webinar")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/webinar") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: absoluteUrl("/webinar") },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
      },
    ],
  }),
  component: WebinarPage,
});

function Mark() {
  return (
    <div className="rdl-mark">
      <i>
        <b>REAL</b>
        <em>DESIGNS</em>
      </i>
    </div>
  );
}

const CASES = [
  {
    before: roomBefore.url,
    after: roomAfter.url,
    beforeAlt: "Living room before",
    afterAlt: "Living room after",
    meta: "Interior Staging, Quiet Luxury",
    title: "Dated Living Room → Shoppable Showcase",
    body: "Full furniture staging with matched clickable sofa, rug, lighting & instant vertical listing Reel.",
  },
  {
    before: yardBefore.url,
    after: yardAfter.url,
    beforeAlt: "Backyard before",
    afterAlt: "Backyard after",
    meta: "Outdoor & Airbnb, Resort Living",
    title: "Tired Backyard → Resort Outdoor Living",
    body: "Turn bare yards and patios into high-converting Airbnb & listing highlights with clickable outdoor furniture.",
  },
  {
    before: exteriorBefore.url,
    after: exteriorAfter.url,
    beforeAlt: "Exterior before",
    afterAlt: "Exterior after",
    meta: "Exterior Curb Appeal, Landscape",
    title: "Tired Facade → High-Value Curb Appeal",
    body: "Transform exteriors, backyards, and patios in seconds to boost click-throughs on MLS & Airbnb listings.",
  },
];

type Status = "idle" | "saving" | "done";

function RegistrationForm() {
  const register = useServerFn(registerForWebinar);
  const [session, setSession] = useState<WebinarSession>(WEBINAR_SESSIONS[0].value);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WebinarRole>(WEBINAR_ROLES[0]);
  const [errors, setErrors] = useState<Partial<Record<keyof WebinarRegistrationInput, string>>>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const chosen = WEBINAR_SESSIONS.find((s) => s.value === session) ?? WEBINAR_SESSIONS[0];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "saving") return;
    const input = { first_name: firstName, email, role, session };
    const found = webinarFieldErrors(input);
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;
    setStatus("saving");
    try {
      const out = await register({ data: input });
      if (!out.ok) throw new Error("not saved");
      setStatus("done");
    } catch {
      setStatus("idle");
      setFormError("We could not save your seat just now. Please try again in a moment.");
    }
  }

  function onSessionKey(e: KeyboardEvent<HTMLDivElement>, value: WebinarSession) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSession(value);
    }
  }

  if (status === "done") {
    return (
      <div className="reg-done" role="status" data-testid="webinar-confirmation">
        <span className="reg-done-badge">Seat Reserved</span>
        <h3 className="reg-title">You&apos;re Registered</h3>
        <p>
          Thanks, <strong>{firstName.trim()}</strong>. Your free seat is saved for{" "}
          <strong>
            {chosen.day}: {chosen.time}
          </strong>
          .
        </p>
        <p>
          <strong>What Happens Next</strong>
        </p>
        <ol>
          <li>
            We saved your seat under <strong>{email.trim()}</strong>. If that address is wrong,
            register again with the right one.
          </li>
          <li>Set aside 50 minutes and have one room photo on your phone to follow along.</li>
          <li>
            Finish the training to unlock the First-Client Launch Bundle and 25 Free RealDesigns HD
            Credits.
          </li>
        </ol>
      </div>
    );
  }

  return (
    <>
      <span className="eyebrow">Free Seat, Online Training</span>
      <h3 className="oneline reg-title">Save Your Free Training Seat</h3>
      <p className="reg-desc">
        Select your session below to receive your private room link & instant calendar invite.
      </p>

      <div className="session-box" role="radiogroup" aria-label="Session">
        {WEBINAR_SESSIONS.map((s) => (
          <div
            key={s.value}
            className={`session-opt${session === s.value ? " selected" : ""}`}
            role="radio"
            aria-checked={session === s.value}
            tabIndex={0}
            onClick={() => setSession(s.value)}
            onKeyDown={(e) => onSessionKey(e, s.value)}
          >
            <div className="s-day">{s.day}</div>
            <div className="s-time">{s.time}</div>
          </div>
        ))}
      </div>

      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="fname">First Name</label>
          <input
            id="fname"
            type="text"
            autoComplete="given-name"
            placeholder="Enter your first name"
            maxLength={80}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            aria-invalid={errors.first_name ? true : undefined}
            aria-describedby={errors.first_name ? "fname-err" : undefined}
          />
          {errors.first_name ? (
            <div className="field-err" id="fname-err">
              {errors.first_name}
            </div>
          ) : null}
        </div>
        <div className="field">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            maxLength={255}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-err" : undefined}
          />
          {errors.email ? (
            <div className="field-err" id="email-err">
              {errors.email}
            </div>
          ) : null}
        </div>
        <div className="field">
          <label htmlFor="role">What Best Describes You?</label>
          <select id="role" value={role} onChange={(e) => setRole(e.target.value as WebinarRole)}>
            {WEBINAR_ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-submit" disabled={status === "saving"}>
          {status === "saving" ? "Reserving Your Seat..." : "Reserve My Free Seat Now →"}
        </button>
        {formError ? (
          <div className="form-err" role="alert">
            {formError}
          </div>
        ) : null}
      </form>
    </>
  );
}

function WebinarPage() {
  return (
    <div className="rd-webinar">
      <div className="top-strip">
        <span>Free Online Training With Dolmar & Keisha Cross. New Sessions Every 15 Minutes.</span>
      </div>

      <header className="site-header">
        <div className="wrap header-inner">
          <Mark />
          <div className="header-meta">
            <span>Free Online Training</span>
            <span>50-Minute Training</span>
            <a href="#register" className="header-cta">
              Reserve Free Seat
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero" id="register">
          <div className="wrap hero-grid">
            <div>
              <span className="eyebrow">Free Online Training: How To Get Paid Staging Homes</span>
              <h1 style={{ marginTop: 12 }}>
                How To <span style={{ color: "var(--red)" }}>Get Paid</span> To Virtually Stage Homes
                & Share Shoppable Room Designs In{" "}
                <span style={{ color: "var(--red)" }}>Under 60 Seconds</span>
              </h1>
              <p className="hero-sub">
                Join <strong>Dolmar & Keisha Cross</strong> (Tampa real estate investors and
                co-faces of the Zombie Houses brand; Dolmar is a cast member of A&E&apos;s{" "}
                <em>Zombie House Flipping</em>) as they show how everyday people can start a virtual
                staging & shoppable design service, landing paying clients and earning design
                commissions, without a design degree, website, or expensive software.
              </p>

              <ul className="hero-points">
                <li>
                  <span className="hero-check" aria-hidden="true"></span>
                  <span>
                    <strong>Watch the 60-Second Build:</strong> Raw room photo → 4K Staging →
                    Clickable <em>Shop the Design</em> products → Shareable Client Presentation →
                    Listing Reel Video.
                  </span>
                </li>
                <li>
                  <span className="hero-check" aria-hidden="true"></span>
                  <span>
                    <strong>Zero Design Degree or Website Needed:</strong> Your RealDesigns
                    presentation link becomes your instant luxury portfolio.
                  </span>
                </li>
                <li>
                  <span className="hero-check" aria-hidden="true"></span>
                  <span>
                    <strong>Two Automated Income Lanes:</strong> Charge realtors & investors
                    $297–$500/property OR monetize Reels with clickable product & software affiliate
                    links.
                  </span>
                </li>
              </ul>

              <p
                className="hero-disclaimer"
                style={{ marginTop: 14, fontSize: 12, color: "var(--mute)" }}
              >
                Results vary by effort, skill, and market. No income is guaranteed.
              </p>

              <div className="hero-proof">
                <div className="proof-img">
                  <img
                    src={heroBefore.url}
                    alt="Dated living room before RealDesigns"
                    width={1280}
                    height={800}
                    fetchPriority="high"
                  />
                  <span className="img-badge">Before: Raw Phone Photo</span>
                </div>
                <div className="proof-img">
                  <img
                    src={heroAfter.url}
                    alt="Luxury staged living room after RealDesigns"
                    width={1280}
                    height={720}
                    fetchPriority="high"
                  />
                  <span className="img-badge red">After: 48 Sec, Shoppable</span>
                </div>
              </div>
            </div>

            <aside className="reg-card">
              <RegistrationForm />

              <div className="reg-bonus">
                <strong>Free Attendee Bonus: $497 Value</strong>
                <span>
                  Finish the training and the <strong>First-Client Launch Bundle</strong> unlocks
                  automatically. Inside: <strong>25 Free RealDesigns HD Credits</strong> (5× the 5
                  free designs on realdesigns.ai), an{" "}
                  <strong>Instant Shareable &quot;Shop This Room&quot; Demo Link</strong> you can
                  text to a local realtor or investor tonight, and the{" "}
                  <strong>10-Minute Vacant Listing Lead-Finder & First-Client Pricing Menu</strong>{" "}
                  with $297 / $497 / $997 package pricing.
                </span>
              </div>
              <div className="reg-hosts">
                {/* Temporary: the full host photo stands in until hosts-thumb.jpg is supplied. */}
                <img src={hostsThumb.url} alt="Dolmar and Keisha Cross" width={52} height={52} />
                <div>
                  <strong>Hosted by Dolmar & Keisha Cross</strong>
                  <span>A&E Reality TV Stars: Zombie House Flipping</span>
                </div>
              </div>
              <div className="reg-trust">
                Free Online Training · No Card Required · Instant Access
              </div>
            </aside>
          </div>
        </section>

        <section className="metrics-bar">
          <div className="wrap metrics-grid">
            <div className="metric">
              <div className="metric-val red">60 Sec</div>
              <div className="metric-lbl">Photo To Client Presentation</div>
            </div>
            <div className="metric">
              <div className="metric-val">+247%</div>
              <div className="metric-lbl">More Online Listing Views</div>
            </div>
            <div className="metric">
              <div className="metric-val">97%</div>
              <div className="metric-lbl">Cheaper Than Physical Staging</div>
            </div>
            <div className="metric">
              <div className="metric-val">75+</div>
              <div className="metric-lbl">Architectural & Design Styles</div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">What Clients Actually Pay For</span>
              <h2 className="oneline" style={{ marginTop: 8 }}>
                Real Rooms. Real Products. Ready to Pitch.
              </h2>
              <p>
                Other AI tools warp windows and invent fake furniture. RealDesigns keeps the exact
                room intact and turns one phone photo into a clickable, shoppable client showcase.
              </p>
            </div>

            <div className="gallery-grid">
              {CASES.map((c) => (
                <article className="case-card" key={c.title}>
                  <div className="case-pair">
                    <div className="case-half">
                      <img src={c.before} alt={c.beforeAlt} loading="lazy" width={1280} height={800} />
                      <span className="img-badge">Before</span>
                    </div>
                    <div className="case-half">
                      <img src={c.after} alt={c.afterAlt} loading="lazy" width={1264} height={848} />
                      <span className="img-badge red">After</span>
                    </div>
                  </div>
                  <div className="case-body">
                    <div className="case-meta">{c.meta}</div>
                    <h3>{c.title}</h3>
                    <p>{c.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{ background: "var(--white)" }}>
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">Inside This Free Online Training</span>
              <h2 className="oneline" style={{ marginTop: 8 }}>
                3 Steps To Your First Paid Staging Client
              </h2>
              <p>
                Watch us take one raw phone photo from a vacant listing and turn it into a paid
                client package, shoppable link, and listing video in under a minute.
              </p>
            </div>

            <div className="secrets-grid">
              <div className="secret-card featured">
                <span className="secret-num">Secret 01: The Engine</span>
                <h3>The 60-Second Property Engine</h3>
                <p>
                  Why realtors and investors happily pay $297–$500+ per property for complete
                  staging packages (4K visuals + Shop the Design + Presentation Link + Video), and
                  how to produce all four in under a minute.
                </p>
              </div>
              <div className="secret-card">
                <span className="secret-num">Secret 02: The Authority</span>
                <h3>The Instant Authority Presentation</h3>
                <p>
                  How complete beginners look like a $5,000 boutique design studio in one afternoon
                  using our 5-Room Seed Portfolio and built-in Shareable Presentation Links, with
                  zero Wix, WordPress, or Canva required.
                </p>
              </div>
              <div className="secret-card">
                <span className="secret-num">Secret 03: The Magnet</span>
                <h3>The Dual Client & Creator Magnet</h3>
                <p>
                  Get our exact 3-line outreach script that lands local realtor & Airbnb clients in
                  5 minutes a day, PLUS how home creators turn 20-second Reels into passive
                  Shop-the-Design affiliate & referral income.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="host-band">
          <div className="wrap host-grid">
            <div>
              <span className="eyebrow">Your Hosts</span>
              <h2 className="oneline" style={{ marginTop: 10 }}>
                Meet Dolmar & Keisha Cross
              </h2>
              <p>
                <strong>Dolmar & Keisha Cross</strong> are Tampa real estate investors and
                renovators, and the co-faces of Tampa&apos;s Zombie Houses brand. Dolmar is a cast
                member of A&E&apos;s <em>Zombie House Flipping</em>. Keisha is a designer and
                co-creator of REAL DESIGNS.
              </p>
              <p>
                On this free online training, Dolmar and Keisha walk you through how{" "}
                <strong>RealDesigns</strong> turns one simple phone photo into a client-ready
                package you can sell: photoreal redesigns organized by property, real clickable
                products via <em>Shop the Design</em>, shareable client decks, and instant listing
                videos.
              </p>

              <div className="host-stats">
                <div className="h-stat">
                  <strong>A&E TV Show</strong>
                  <span>Zombie House Flipping</span>
                </div>
                <div className="h-stat">
                  <strong>Tampa</strong>
                  <span>Investors & Renovators</span>
                </div>
                <div className="h-stat">
                  <strong>100s+</strong>
                  <span>Real Flips Completed</span>
                </div>
              </div>
            </div>
            <div className="host-visual">
              <img
                src={hosts.url}
                alt="Dolmar and Keisha Cross, hosts of the RealDesigns online training"
                loading="lazy"
                width={1828}
                height={2001}
              />
              <span className="img-badge red" style={{ top: 16, left: 16 }}>
                Hosts: Dolmar & Keisha Cross
              </span>
            </div>
          </div>
        </section>

        <section className="final-band">
          <div className="wrap">
            <div className="bonus-box">
              <div>
                <span className="eyebrow">
                  Unlocked Automatically When You Finish The Training ($497 Value)
                </span>
                <h2 className="oneline" style={{ marginTop: 8 }}>
                  Claim Your Free First-Client Launch Bundle + 25 HD Credits
                </h2>
                <p>
                  Finish the training and all three bonuses unlock automatically:{" "}
                  <strong>25 free RealDesigns HD credits</strong> (5× the 5 free designs on
                  realdesigns.ai) to stage a full listing tonight, an{" "}
                  <strong>instant shareable &quot;Shop This Room&quot; demo link</strong> you can
                  text to a local realtor or investor tonight, and the{" "}
                  <strong>10-minute vacant listing lead-finder & first-client pricing menu</strong>{" "}
                  with exact Zillow/Redfin filters, copy-paste outreach messages, and $297 / $497 /
                  $997 package pricing. Everything you need to go from zero samples to pitching
                  realtors and Airbnb hosts this week.
                </p>
              </div>
              <div>
                <a href="#register" className="btn-final">
                  Reserve My Free Seat Now →
                </a>
                <span className="btn-final-sub">
                  Instant Confirmation · Free Online Training · No Card Required
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a href="#register" className="footer-overlap-logo" aria-label="REAL DESIGNS">
          <Mark />
        </a>
        <div className="wrap footer-inner">
          <span>© 2026 REAL DESIGNS</span>
          <span className="footer-links">
            <Link to="/privacy">Privacy Policy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms">Terms Of Service</Link>
            <span aria-hidden="true">·</span>
            <span>Results Vary By Effort & Market</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
