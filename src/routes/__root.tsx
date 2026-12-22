import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { RouteErrorBoundary } from "../features/errors/RouteErrorBoundary";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { initAnalytics, trackPageview } from "../lib/analytics";
import {
  chunkSignature,
  shouldRecoverFromChunkError,
  clearChunkRecovery,
  currentBuildId,
} from "../lib/chunk-recovery";

export function NotFoundComponent() {
  return (
    <div
      className="flex min-h-screen items-center justify-center px-4"
      style={{ background: "#faf8f5", fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      {/* A missing route never reaches a leaf head(), so the document shipped with
          no <title> and no robots directive. React hoists these into <head>. */}
      <title>Page Not Found | REAL DESIGNS</title>
      <meta name="robots" content="noindex, follow" />
      <div className="max-w-md text-center">

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#CC0000",
            padding: 6,
            marginBottom: 22,
          }}
        >
          <span
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              border: "2px solid #fff",
              padding: "6px 15px",
              color: "#fff",
            }}
          >
            <b style={{ fontWeight: 900, fontSize: 20, lineHeight: 1, letterSpacing: ".04em" }}>
              REAL
            </b>
            <em
              style={{
                fontStyle: "normal",
                textTransform: "uppercase",
                fontWeight: 700,
                fontSize: 7.5,
                lineHeight: 1,
                letterSpacing: ".3em",
                margin: "3px 0 0 .3em",
              }}
            >
              Designs
            </em>
          </span>
        </div>
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: "2.4rem",
            fontWeight: 500,
            color: "#CC0000",
            lineHeight: 1,
          }}
        >
          404
        </div>
        <h1
          className="mt-4 text-xl font-semibold"
          style={{ color: "#14120f", letterSpacing: "-.02em" }}
        >
          Page Not Found
        </h1>
        <p className="mt-2 text-sm" style={{ color: "#6b6660" }}>
          This page does not exist or has moved. Head back home or jump straight into the app.
        </p>
        <div className="mt-6 flex items-center justify-center" style={{ gap: 10 }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              background: "#CC0000",
              padding: "10px 18px",
              fontSize: ".88rem",
              fontWeight: 600,
              color: "#fff",
            }}
          >
            Go Home
          </Link>
          <Link
            to="/pricing"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 999,
              border: "1px solid #e4dfd7",
              background: "#fff",
              padding: "10px 18px",
              fontSize: ".88rem",
              fontWeight: 600,
              color: "#14120f",
            }}
          >
            See Pricing
          </Link>
        </div>
      </div>
    </div>
  );
}

// A stale/replaced build chunk makes the browser fail the route's dynamic
// import and blanks the page. Reload once (guarded) to pick up fresh chunks.
function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message)
  );
}

/** One soft retry per chunk signature, before any page reload. */
const softRetried = new Set<string>();

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    // A reload is the most disruptive thing this app can do, so it happens at
    // most once per build + failing chunk, and only for a genuine stale-chunk
    // failure. Anything else (including a repeat of the same chunk failure)
    // shows the message below with a manual Retry.
    if (isChunkLoadError(error) && typeof window !== "undefined") {
      const message = error instanceof Error ? error.message : String(error);
      // A rebuild in flight makes the import fail for a moment only: re-request
      // the route first, and keep the reload as the fallback.
      const signature = chunkSignature(message);
      if (!softRetried.has(signature)) {
        softRetried.add(signature);
        const timer = window.setTimeout(() => {
          router.invalidate();
          reset();
        }, 400);
        return () => window.clearTimeout(timer);
      }
      let store: Storage | null = null;
      try {
        store = window.sessionStorage;
      } catch {
        store = null;
      }
      if (shouldRecoverFromChunkError(message, store, currentBuildId())) {
        // Keep the exact URL, including the in-app hash route.
        window.location.reload();
        return;
      }
    }
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    return;
  }, [error]);


  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This Page Did Not Load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { property: "og:site_name", content: "REAL DESIGNS" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=DM+Mono:wght@400;500&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      {
        rel: "alternate",
        type: "text/markdown",
        href: "/llms.txt",
        title: "REAL DESIGNS LLM Summary",
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Runs before hydration: if the *entry* module itself fails to load (stale
// chunk after a rebuild), React never mounts, so no error boundary can catch
// it. One guarded reload per session-stamp picks up the fresh build.
const BOOT_RECOVERY = `(function(){try{
var K='rd:boot-recovery';
function h(m){m=String(m||'');return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(m);}
function go(m){var s=m.replace(/[?&]t=\\d+/g,'');try{if(sessionStorage.getItem(K)===s)return;sessionStorage.setItem(K,s);}catch(e){return;}location.reload();}
addEventListener('error',function(e){if(h(e&&e.message))go(e.message);});
addEventListener('unhandledrejection',function(e){var r=e&&e.reason;var m=r&&r.message||r;if(h(m))go(String(m));});
addEventListener('load',function(){setTimeout(function(){try{sessionStorage.removeItem(K);}catch(e){}},4000);});
}catch(e){}})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_RECOVERY }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}


function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // The app mounted fine on this build, so a future one-shot chunk reload is
  // allowed again.
  useEffect(() => {
    let store: Storage | null = null;
    try {
      store = window.sessionStorage;
    } catch {
      store = null;
    }
    clearChunkRecovery(store);
  }, []);

  // Global: white dropdown menus and white tooltips on every route.
  useEffect(() => {
    let stop: Array<() => void> = [];
    void Promise.all([
      import("../lib/tooltips"),
      import("../lib/selects"),
      import("../lib/datalists"),
    ]).then(([tips, sels, lists]) => {
      stop = [
        tips.initTooltips(document),
        sels.initSelects(document),
        lists.initDatalists(document),
      ];
    });
    return () => stop.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    void initAnalytics().then(() => {
      trackPageview(window.location.pathname + window.location.search);
      unsub = router.subscribe("onResolved", () => {
        trackPageview(window.location.pathname + window.location.search);
      });
    });
    return () => unsub?.();
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* A render throw inside any route now yields a recoverable screen with a
          correlation reference instead of a blank page. */}
      <RouteErrorBoundary area="root">
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </RouteErrorBoundary>
    </QueryClientProvider>
  );
}
