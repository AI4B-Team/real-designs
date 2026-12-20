import { createFileRoute } from "@tanstack/react-router";

import { absoluteUrl } from "@/lib/site";

import { AppShell } from "@/features/app-shell/AppShell";
import { LegacyOverlays, LegacyRuntime, LegacyViews } from "@/features/legacy/LegacyPrototypeView";
import "@/styles/rd-tokens.css";
import "@/styles/rd-app.css";
import "@/styles/rd-canvas.css";
import "@/styles/rd-explore.css";
import "@/styles/rd-shop.css";
import "@/styles/rd-media.css";
import "@/styles/rd-media-lib.css";
import "@/styles/rd-reports.css";
import "@/styles/rd-lvideo.css";
import "@/styles/rd-reveal.css";
import "@/styles/rd-voice.css";
import "@/styles/rd-present.css";
import "@/styles/rd-budget.css";
import "@/styles/rd-scan.css";
import "@/styles/rd-staging.css";
import "@/styles/rd-photo-editor.css";
// Layout contracts load last on purpose: they constrain the surfaces above by
// source order, so no !important is needed.
import "@/styles/rd-contracts.css";

const title = "Back Office | REAL DESIGNS";
const description =
  "Manage properties, projects, renders, budgets and client approvals inside the REAL DESIGNS back office.";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/app") },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/app") }],
  }),
  // Optional: ?tool=sketch opens Studio on the Sketch tool, then the app removes it.
  validateSearch: (search: Record<string, unknown>): { tool?: "sketch" } =>
    search["tool"] === "sketch" ? { tool: "sketch" } : {},
  component: BackOfficePage,
});

function BackOfficePage() {
  return (
    <div className="rd-app">
      <AppShell>
        <LegacyViews />
      </AppShell>
      <LegacyOverlays />
      <LegacyRuntime />
    </div>
  );
}
