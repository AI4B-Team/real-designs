/**
 * Canonical branding resolver for every recipient-facing surface:
 * quick approval pages, presentations, PDFs, emails, loading and empty states.
 *
 * The rule the product depends on: REAL DESIGNS never invents a company name.
 * A workspace brand is shown only when the sender configured one AND it was
 * verified. Anything else falls back to the official REAL DESIGNS mark.
 *
 * White-label mode removes the REAL DESIGNS marks entirely. It is honored only
 * when the caller passes a value the server verified against the owner's plan.
 */
import {
  sanitizeEmail,
  sanitizeHex,
  sanitizeHttpsUrl,
  sanitizePhone,
  sanitizeText,
  type SharedBrandPreset,
} from "@/lib/brand-presets";

export type BrandContact = {
  name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
};

export type WorkspaceBrand = {
  name?: string | null;
  logo_url?: string | null;
  /** True only when the workspace brand was explicitly confirmed by the sender. */
  verified?: boolean | null;
  accent?: string | null;
  /** Secondary accent for highlights and pills. */
  accent_secondary?: string | null;
  /** Agency contact card shown in the footer. */
  contact?: Partial<BrandContact> | null;
  /** True only when the server verified the owner may hide REAL DESIGNS branding. */
  white_label?: boolean | null;
};

export type ShareBranding = {
  /** "official" renders the REAL DESIGNS mark alone. */
  kind: "official" | "workspace";
  /** Workspace display name, never derived from property or account data. */
  name: string | null;
  logoUrl: string | null;
  /** Secondary "Powered by REAL DESIGNS" line under a workspace brand. */
  poweredBy: boolean;
  accent: string;
  /** Secondary accent, or null to reuse the primary one. */
  accentSecondary: string | null;
  /** Agency contact card, or null when there is nothing to show. */
  contact: BrandContact | null;
  /** True when every REAL DESIGNS mark must be suppressed. */
  whiteLabel: boolean;
};

export const DEFAULT_ACCENT = "#CC0000";
export const POWERED_BY = "Powered by REAL DESIGNS";

const clean = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t : null;
};

const safeAccent = (v: unknown): string =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim() : DEFAULT_ACCENT;

/** Only https URLs are trusted for a recipient-facing logo. */
const safeLogo = (v: unknown): string | null => {
  const t = clean(v);
  if (!t) return null;
  return /^https:\/\//i.test(t) ? t : null;
};

function safeContact(c: Partial<BrandContact> | null | undefined): BrandContact | null {
  if (!c) return null;
  const contact: BrandContact = {
    name: sanitizeText(c.name, 80),
    email: sanitizeEmail(c.email),
    phone: sanitizePhone(c.phone),
    website: sanitizeHttpsUrl(c.website),
  };
  return contact.name || contact.email || contact.phone || contact.website ? contact : null;
}

export function resolveShareBranding(brand: WorkspaceBrand | null | undefined): ShareBranding {
  const accent = safeAccent(brand?.accent);
  const name = clean(brand?.name);
  const verified = brand?.verified === true;
  if (!name || !verified) {
    return {
      kind: "official",
      name: null,
      logoUrl: null,
      poweredBy: false,
      accent,
      accentSecondary: null,
      contact: null,
      whiteLabel: false,
    };
  }
  const whiteLabel = brand?.white_label === true;
  return {
    kind: "workspace",
    name,
    logoUrl: safeLogo(brand?.logo_url),
    poweredBy: !whiteLabel,
    accent,
    accentSecondary: sanitizeHex(brand?.accent_secondary),
    contact: safeContact(brand?.contact),
    whiteLabel,
  };
}

/** A saved Brand Preset, as returned by a share link, in resolver form. */
export function brandFromPreset(preset: SharedBrandPreset): WorkspaceBrand {
  return {
    name: preset.company_name,
    logo_url: preset.logo_url,
    // Attaching a preset is the sender's explicit confirmation of the brand.
    verified: true,
    accent: preset.primary_color,
    accent_secondary: preset.accent_color,
    contact: {
      name: preset.contact_name,
      email: preset.contact_email,
      phone: preset.contact_phone,
      website: preset.website_url,
    },
    white_label: preset.white_label === true,
  };
}

/** One-line preview of what the recipient will see, shown before link creation. */
export function brandingPreviewLine(brand: WorkspaceBrand | null | undefined): string {
  const b = resolveShareBranding(brand);
  if (b.kind === "official") return "Recipients see the official REAL DESIGNS branding.";
  if (b.whiteLabel) return `Recipients see ${b.name} only, with no REAL DESIGNS branding.`;
  return `Recipients see ${b.name} with “${POWERED_BY}”.`;
}

/** Guards against a company brand being derived from unrelated data. */
export function isInventedBrand(name: unknown, context: { address?: string | null } = {}): boolean {
  const n = clean(name);
  if (!n) return false;
  const addr = clean(context.address);
  return !!addr && addr.toLowerCase().includes(n.toLowerCase());
}
