import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import { unsubscribeFromMarketing } from "@/lib/email/unsubscribe.functions";
import "@/styles/rd-site.css";

const TITLE = "Email Preferences | REAL DESIGNS";
const DESC = "Unsubscribe from REAL DESIGNS product tips and launch news.";

export const Route = createFileRoute("/email/unsubscribe")({
  validateSearch: (search: Record<string, unknown>): { u?: string; t?: string } => {
    const u = typeof search["u"] === "string" ? search["u"] : "";
    const t = typeof search["t"] === "string" ? search["t"] : "";
    return { ...(u ? { u } : {}), ...(t ? { t } : {}) };
  },
  loaderDeps: ({ search }) => ({ u: search.u ?? "", t: search.t ?? "" }),
  loader: async ({ deps }) => {
    if (!deps.u || !deps.t) return { ok: false };
    return unsubscribeFromMarketing({ data: { u: deps.u, t: deps.t } });
  },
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
  component: UnsubscribePage,
  errorComponent: UnsubscribeError,
  notFoundComponent: () => (
    <Shell title="This Link Is Not Valid" body="Open the unsubscribe link from your email again." />
  ),
});

function Shell({ title, body }: { title: string; body: string }) {
  return (
    <div className="rd-site">
      <SiteHeader />
      <main>
        <section>
          <div className="wrap" style={{ maxWidth: 640, textAlign: "center" }}>
            <h1 data-testid="unsubscribe-title">{title}</h1>
            <p style={{ marginTop: 16 }}>{body}</p>
            <p style={{ marginTop: 28 }}>
              <Link to="/" className="btn btn-ghost">
                Back To Home
              </Link>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function UnsubscribePage() {
  const { ok } = Route.useLoaderData();
  return ok ? (
    <Shell
      title="You Are Unsubscribed"
      body="You will no longer get product tips and launch news from REAL DESIGNS. Receipts and account emails, such as password resets, still reach you."
    />
  ) : (
    <Shell
      title="This Link Is Not Valid"
      body="We could not confirm this unsubscribe link. Open the link from your email again, or reply to that email and we will remove you."
    />
  );
}

function UnsubscribeError({ error }: ErrorComponentProps) {
  return (
    <Shell
      title="Something Went Wrong"
      body={error instanceof Error ? error.message : "Please open the link from your email again."}
    />
  );
}
