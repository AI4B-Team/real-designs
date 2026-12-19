/**
 * Brand header and footer shared by both recipient pages (/pkg/$token and
 * /p/$token). Everything is driven by resolveShareBranding, so the two pages
 * cannot disagree about when REAL DESIGNS marks are shown or suppressed.
 */
import type { CSSProperties } from "react";

import { phoneHref, type SharedBrandPreset } from "@/lib/brand-presets";
import {
  POWERED_BY,
  brandFromPreset,
  resolveShareBranding,
  type ShareBranding,
  type WorkspaceBrand,
} from "@/lib/share-branding";
import "@/styles/rd-presentation.css";

/** A linked Brand Preset wins over the presentation's own legacy branding. */
export function shareBrandingFor(
  preset: SharedBrandPreset | null | undefined,
  fallback: WorkspaceBrand | null,
): ShareBranding {
  return resolveShareBranding(preset ? brandFromPreset(preset) : fallback);
}

/** Primary and secondary accent variables for a page using the given prefix. */
export function shareBrandVars(branding: ShareBranding, prefix: "sp" | "pp"): CSSProperties {
  return {
    [`--${prefix}-accent`]: branding.accent,
    [`--${prefix}-accent-2`]: branding.accentSecondary ?? branding.accent,
  } as CSSProperties;
}

/** Document title suffix: the agency under white-label, REAL DESIGNS otherwise. */
export function shareTitleSuffix(preset: SharedBrandPreset | null | undefined): string {
  return preset?.white_label === true && preset.company_name ? preset.company_name : "REAL DESIGNS";
}

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
};

/** Agency lock-up for the header. Only rendered for a workspace brand. */
export function ShareBrandMark({ branding }: { branding: ShareBranding }) {
  if (branding.kind !== "workspace") return null;
  return (
    <span className="sb-brand">
      {branding.logoUrl ? (
        <img className="sb-logo" src={branding.logoUrl} alt={`${branding.name ?? "Company"} Logo`} />
      ) : null}
      <span className="sb-brand-text">
        <span className="sb-name">{branding.name}</span>
        {branding.whiteLabel ? null : <span className="sb-via">Shared Through REAL DESIGNS</span>}
      </span>
    </span>
  );
}

/** Footer: agency contact card, then the attribution the branding allows. */
export function ShareBrandFooter({
  branding,
  className,
}: {
  branding: ShareBranding;
  className: string;
}) {
  const c = branding.contact;
  return (
    <footer className={`${className} sb-foot`}>
      {branding.kind === "workspace" && c ? (
        <address className="sb-contact" aria-label="Agency Contact">
          <span className="sb-contact-co">{branding.name}</span>
          {c.name ? <span className="sb-contact-name">{c.name}</span> : null}
          <span className="sb-contact-links">
            {c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : null}
            {c.phone ? <a href={phoneHref(c.phone)}>{c.phone}</a> : null}
            {c.website ? (
              <a href={c.website} target="_blank" rel="noopener noreferrer">
                {hostOf(c.website)}
              </a>
            ) : null}
          </span>
        </address>
      ) : null}
      {branding.poweredBy ? <p className="sb-powered">{POWERED_BY}</p> : null}
      <p className="sb-secure">
        {branding.kind === "workspace"
          ? "Shared securely. No account needed."
          : "Shared securely through REAL DESIGNS. No account needed."}
      </p>
    </footer>
  );
}
