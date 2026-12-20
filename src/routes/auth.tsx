import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { track } from "@/lib/analytics";
import { requestPasswordReset } from "@/lib/email/password-reset.functions";
import { REFERRAL_STORAGE_KEY, sanitizeRef } from "@/lib/shop-room";
import {
  type AuthNext,
  authNextTarget,
  readAuthNext,
  sanitizeAuthNext,
  storeAuthNext,
} from "@/lib/webinar-bonus";

const title = "Sign In | REAL DESIGNS";
const description =
  "Sign in to REAL DESIGNS to save your properties, designs and presentations to your account.";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  // All optional: ?mode=signup opens on Create Your Account, ?ref= credits a creator,
  // ?next= returns to the webinar bonus page or Studio on the Sketch tool (the only values accepted).
  validateSearch: (
    search: Record<string, unknown>,
  ): { mode?: "signup"; ref?: string; next?: AuthNext } => {
    const out: { mode?: "signup"; ref?: string; next?: AuthNext } = {};
    if (search["mode"] === "signup") out.mode = "signup";
    const ref = sanitizeRef(search["ref"]);
    if (ref) out.ref = ref;
    const next = sanitizeAuthNext(search["next"]);
    if (next) out.next = next;
    return out;
  },
  component: AuthPage,
});

/** The creator handle this visitor arrived with, from the link or an earlier visit. */
function readReferral(fromLink: string | undefined): string | undefined {
  if (fromLink) return fromLink;
  try {
    return sanitizeRef(window.localStorage.getItem(REFERRAL_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(
    search.mode === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    // Remember the return-to page across the Google and email-confirmation round trips.
    if (search.next) storeAuthNext(search.next);
    // Signed-in members go to the page they came for, or to /welcome as before.
    const goSignedIn = () => {
      const next = search.next ?? readAuthNext();
      if (next) navigate({ ...authNextTarget(next), replace: true });
      else navigate({ to: "/welcome", replace: true });
    };
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goSignedIn();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        goSignedIn();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, search.next]);

  // Keep the handle across the email-confirmation round trip and later visits.
  useEffect(() => {
    if (!search.ref) return;
    try {
      window.localStorage.setItem(REFERRAL_STORAGE_KEY, search.ref);
    } catch {
      // Storage can be blocked; the handle on this link is still used below.
    }
  }, [search.ref]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "signup") {
        const referralCode = readReferral(search.ref);
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + (search.next ?? "/welcome"),
            ...(referralCode ? { data: { referred_by: referralCode } } : {}),
          },
        });
        if (error) throw error;
        track("signed_up", { method: "email", referred: !!referralCode });
        if (!data.session) {
          setMsg("Check your email to confirm the address, then sign in.");
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        track("signed_in", { method: "email" });
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setMsg(null);
    track("sign_in_started", { method: "google" });
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth",
    });
    if (result.error) {
      setMsg("Google sign-in failed. Try again.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    const next = search.next ?? readAuthNext();
    if (next) navigate({ ...authNextTarget(next), replace: true });
    else navigate({ to: "/welcome", replace: true });
  }

  async function forgot() {
    if (!email) {
      setMsg("Enter your email first, then select Forgot Password.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const result = await requestPasswordReset({
        data: { email, redirectTo: window.location.origin + "/reset-password" },
      });
      setMsg(result.ok ? "Check your email for a password reset link." : result.error);
    } catch {
      setMsg("We couldn't send the reset email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="rd-auth">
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
          Redesign Any Space With AI.
          <br />
          See The Design. Share It In Minutes.
        </h2>

        <p className="sub">
          Turn one photo into a photoreal redesign, a shopping list and a client-ready presentation.
        </p>
        <ul>
          <li>
            <span className="n">1</span>
            <span>
              <b>Upload Your Space</b>
              Keep the same walls, windows and proportions.
            </span>
          </li>
          <li>
            <span className="n">2</span>
            <span>
              <b>Compare Your Options</b>
              See Refresh, Makeover and Renovation outcomes for the same space.
            </span>
          </li>
          <li>
            <span className="n">3</span>
            <span>
              <b>Plan What Comes Next</b>
              Create a shopping list and a before-and-after presentation.
            </span>
          </li>
        </ul>
        <p className="quote">Free to start · 5 designs daily · No credit card required</p>
      </aside>

      <div className="panel">
        <div className="mobile-head">
          <a href="/" className="brand" aria-label="REAL DESIGNS Home">
            <span className="rd-mark">
              <i>
                <b>REAL</b>
                <em>Designs</em>
              </i>
            </span>
          </a>
          <h2>Redesign Any Space With AI.</h2>
          <p>Free to start · 5 designs daily · No credit card required</p>
        </div>

        <section>
          <p className="eyebrow">REAL DESIGNS</p>

          <h1 data-testid="auth-title">{mode === "signin" ? "Sign In" : "Create Your Account"}</h1>
          <p className="lede">
            Pick up where you left off. Your properties, designs and presentations stay together in
            one workspace.
          </p>

          <button
            type="button"
            className="google"
            onClick={google}
            disabled={busy}
            data-testid="auth-google"
          >
            <GoogleMark />
            Continue With Google
          </button>

          <div className="or">
            <span>Or Use Email</span>
          </div>

          <form onSubmit={submit} data-testid="auth-form">
            <label htmlFor="rd-email">Email</label>
            <input
              id="rd-email"
              data-testid="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="labelrow">
              <label htmlFor="rd-password">Password</label>
              {mode === "signin" ? (
                <button type="button" onClick={forgot} disabled={busy} data-testid="auth-forgot">
                  Forgot Password?
                </button>
              ) : null}
            </div>
            <div className="pw">
              <input
                id="rd-password"
                data-testid="auth-password"
                type={showPw ? "text" : "password"}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="toggle"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button type="submit" className="primary" disabled={busy} data-testid="auth-submit">
              {busy ? "Working…" : mode === "signin" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {msg ? (
            <p className="msg" data-testid="auth-message">
              {msg}
            </p>
          ) : null}

          <p className="alt">
            {mode === "signin" ? "New to REAL DESIGNS?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              data-testid="auth-mode-toggle"
            >
              {mode === "signin" ? "Create A Free Account" : "Sign In"}
            </button>
          </p>

          <p className="alt quiet">
            <a href="/">
              <ArrowLeft size={14} /> Back To Home
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.5 2.6 30.1 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.3 17.6 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.6c0-1.6-.1-3.2-.4-4.6H24v9.1h12.4c-.5 2.9-2.2 5.4-4.7 7l7.5 5.8c4.4-4.1 6.9-10.1 6.9-17.3z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.7a14.5 14.5 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-3.8-13.6-9.1l-7.8 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}
