import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { authNextTarget, takeAuthNext } from "@/lib/webinar-bonus";

import "@/styles/rd-tokens.css";
import "@/styles/rd-app.css";
import "@/styles/rd-contracts.css";

const title = "Welcome | REAL DESIGNS";
const description = "Answer a few quick questions so REAL DESIGNS can set up your workspace.";

export const Route = createFileRoute("/_authenticated/welcome")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const navigate = useNavigate();
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let alive = true;
    // A member who signed in from a return-to link goes back to it, once.
    const leave = () => {
      const next = takeAuthNext();
      if (next) navigate({ ...authNextTarget(next), replace: true });
      else navigate({ to: "/app", replace: true });
    };
    (async () => {
      const mod = await import("@/lib/rd-survey-ui");
      const { row, seed, failed } = await mod.loadSurveySeed();
      if (!alive) return;
      const done = !!row && (row.completed || row.skipped);
      // Editing (with its close button) is for members who already finished.
      // A new member cannot use ?edit=1 to close the questionnaire unanswered.
      const editing =
        new URLSearchParams(window.location.search).has("edit") && (done || failed);
      if (!editing && done) {
        // A member who signed in from the webinar bonus page goes back to it, once.
        leave();
        return;
      }
      setReady(true);
      if (!host.current) return;
      stop = mod.mountSignupSurvey(host.current, {
        seed,
        showClose: editing,
        onDone: leave,
      });
    })();
    return () => {
      alive = false;
      stop?.();
    };
  }, [navigate]);

  return (
    <main className="rd-auth rd-welcome">
      <aside className="promo">
        <a href="/" className="brand" aria-label="REAL DESIGNS Home">
          <span className="rd-mark">
            <i>
              <b>REAL</b>
              <em>Designs</em>
            </i>
          </span>
        </a>
        <h2>
          Welcome To REAL DESIGNS.
          <br />
          Let’s Tune Your Workspace.
        </h2>
        <p className="sub">
          A few quick questions so your studio, credits and templates match the way you work.
        </p>
        <ul>
          <li>
            <span className="n">1</span>
            <span>
              <b>Tell Us Who You Are</b>
              Your name and company appear on shared links.
            </span>
          </li>
          <li>
            <span className="n">2</span>
            <span>
              <b>Share How You Work</b>
              Role, listing volume and team size shape your defaults.
            </span>
          </li>
          <li>
            <span className="n">3</span>
            <span>
              <b>Start Designing</b>
              Land straight in Studio with everything ready.
            </span>
          </li>
        </ul>
        <p className="quote">Takes About 30 Seconds · You Can Change Answers Anytime</p>
      </aside>

      <div className="panel">
        <div className="mobile-head">
          <h2>Welcome To REAL DESIGNS</h2>
          <p>A Few Quick Questions To Set Up Your Workspace.</p>
        </div>
        <section className="rd-app rd-welcome-card">
          <div ref={host} />
          {!ready ? <p className="sv-hint">Loading…</p> : null}
        </section>
      </div>
    </main>
  );
}
