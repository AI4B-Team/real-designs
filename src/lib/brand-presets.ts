/**
 * Brand Presets: pure validation, sanitization and entitlement rules.
 *
 * Everything here is client-safe and side-effect free, so the Workspace form,
 * the server functions and the public share pages all apply the same rules.
 * Nothing a recipient sees is trusted until it has passed through this file.
 */
import { z } from "zod";

import { normalizePlan, resolveSubscriptionPlan, type PlanTier } from "@/lib/plan";
import { toPlainText } from "@/lib/safe-html";

export const DEFAULT_PRIMARY_COLOR = "#c8102e";
export const MAX_BRAND_PRESETS = 25;
export const WHITE_LABEL_ERROR = "White-Label Mode Requires The Studio Plan.";
export const BRAND_PRESETS_UPGRADE_NOTICE =
  "Brand Presets Are Included With Starter, Pro And Studio. Upgrade to save this preset.";
export const BRAND_PRESETS_CHANGED_EVENT = "rd:brand-presets-changed";

export const BRAND_LIMITS = {
  name: 60,
  company: 80,
  url: 600,
  contactName: 80,
  email: 160,
  phone: 32,
} as const;

/** A six digit hex color, lowercased. Anything else is rejected. */
export function sanitizeHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(v) ? v : null;
}

/** Only absolute https URLs with a real host and no embedded credentials. */
export function sanitizeHttpsUrl(value: unknown, max: number = BRAND_LIMITS.url): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > max) return null;
  if (!/^https:\/\//i.test(v) || /[\s"'<>`\\]/.test(v)) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    if (!u.hostname.includes(".")) return null;
    return u.href;
  } catch {
    return null;
  }
}

/** Trimmed plain text with markup and control characters removed. */
export function sanitizeText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = toPlainText(value, max);
  return v ? v : null;
}

export function sanitizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > BRAND_LIMITS.email) return null;
  return /^[^\s@<>"'`,;:\\]+@[^\s@<>"'`,;:\\]+\.[^\s@<>"'`,;:\\]{2,}$/.test(v) ? v : null;
}

export function sanitizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().replace(/\s+/g, " ");
  if (!v || v.length > BRAND_LIMITS.phone) return null;
  if (!/^\+?[0-9()\-. ]+$/.test(v)) return null;
  return v.replace(/\D/g, "").length >= 7 ? v : null;
}

/** Digits (and a leading plus) only, for a tel: link. */
export function phoneHref(value: string): string {
  const plus = value.trim().startsWith("+") ? "+" : "";
  return "tel:" + plus + value.replace(/\D/g, "");
}

/** The fields a preset form submits. Loose on purpose; validateBrandPreset is the gate. */
export const brandPresetInputSchema = z.object({
  id: z.string().uuid().nullable().optional(),
  name: z.string().max(400),
  company_name: z.string().max(400),
  logo_url: z.string().max(2000).nullable().optional(),
  primary_color: z.string().max(40).nullable().optional(),
  accent_color: z.string().max(40).nullable().optional(),
  contact_name: z.string().max(400).nullable().optional(),
  contact_email: z.string().max(400).nullable().optional(),
  contact_phone: z.string().max(200).nullable().optional(),
  website_url: z.string().max(2000).nullable().optional(),
  hide_realdesigns_branding: z.boolean().optional(),
  is_default: z.boolean().optional(),
});
export type BrandPresetInput = z.infer<typeof brandPresetInputSchema>;

export const brandPresetIdSchema = z.object({ id: z.string().uuid() });

export type BrandPresetValues = {
  name: string;
  company_name: string;
  logo_url: string | null;
  primary_color: string;
  accent_color: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  hide_realdesigns_branding: boolean;
  is_default: boolean;
};

export type BrandPreset = BrandPresetValues & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type BrandPresetValidation =
  | { ok: true; value: BrandPresetValues }
  | { ok: false; error: string };

const filled = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** Sanitizes a submitted preset. A field that was filled in but is not valid is an error, never silently dropped. */
export function validateBrandPreset(input: Partial<BrandPresetInput>): BrandPresetValidation {
  const name = sanitizeText(input.name, BRAND_LIMITS.name);
  if (!name) return { ok: false, error: "Add A Preset Name." };
  const company = sanitizeText(input.company_name, BRAND_LIMITS.company);
  if (!company) return { ok: false, error: "Add A Company Name." };

  const primary = filled(input.primary_color)
    ? sanitizeHex(input.primary_color)
    : DEFAULT_PRIMARY_COLOR;
  if (!primary) return { ok: false, error: "Primary Color Must Be A Hex Value Like #C8102E." };

  const accent = filled(input.accent_color) ? sanitizeHex(input.accent_color) : null;
  if (filled(input.accent_color) && !accent)
    return { ok: false, error: "Accent Color Must Be A Hex Value Like #1A1A1A." };

  const logo = filled(input.logo_url) ? sanitizeHttpsUrl(input.logo_url) : null;
  if (filled(input.logo_url) && !logo)
    return { ok: false, error: "Logo URL Must Be A Secure Link Starting With https://" };

  const website = filled(input.website_url) ? sanitizeHttpsUrl(input.website_url) : null;
  if (filled(input.website_url) && !website)
    return { ok: false, error: "Website URL Must Be A Secure Link Starting With https://" };

  const email = filled(input.contact_email) ? sanitizeEmail(input.contact_email) : null;
  if (filled(input.contact_email) && !email)
    return { ok: false, error: "Enter A Valid Contact Email." };

  const phone = filled(input.contact_phone) ? sanitizePhone(input.contact_phone) : null;
  if (filled(input.contact_phone) && !phone)
    return { ok: false, error: "Enter A Valid Contact Phone Number." };

  return {
    ok: true,
    value: {
      name,
      company_name: company,
      logo_url: logo,
      primary_color: primary,
      accent_color: accent,
      contact_name: sanitizeText(input.contact_name, BRAND_LIMITS.contactName),
      contact_email: email,
      contact_phone: phone,
      website_url: website,
      hide_realdesigns_branding: input.hide_realdesigns_branding === true,
      is_default: input.is_default === true,
    },
  };
}

/* ---------------- entitlements ---------------- */

export type BrandAccount = {
  plan?: unknown;
  isAdmin?: boolean | null;
  isFounding?: boolean | null;
};

export type BrandEntitlement = {
  plan: PlanTier;
  canManage: boolean;
  canWhiteLabel: boolean;
};

/** Saving presets: any paid plan, an admin, or a founding member. */
export function canManageBrandPresets(account: BrandAccount | null | undefined): boolean {
  if (!account) return false;
  if (account.isAdmin === true || account.isFounding === true) return true;
  const plan = normalizePlan(account.plan);
  return plan === "starter" || plan === "pro" || plan === "studio";
}

/** Hiding REAL DESIGNS branding: Studio, an admin, or a founding member only. */
export function canUseWhiteLabel(account: BrandAccount | null | undefined): boolean {
  if (!account) return false;
  if (account.isAdmin === true || account.isFounding === true) return true;
  return normalizePlan(account.plan) === "studio";
}

export function brandEntitlement(account: BrandAccount | null | undefined): BrandEntitlement {
  return {
    plan: resolveSubscriptionPlan(account?.plan),
    canManage: canManageBrandPresets(account),
    canWhiteLabel: canUseWhiteLabel(account),
  };
}

/**
 * White-label is live only when the preset asks for it AND the presentation
 * owner is entitled to it right now. A downgrade turns it off without anyone
 * touching the preset.
 */
export function isWhiteLabelActive(
  preset: { hide_realdesigns_branding?: unknown } | null | undefined,
  owner: BrandAccount | null | undefined,
): boolean {
  return preset?.hide_realdesigns_branding === true && canUseWhiteLabel(owner);
}

/* ---------------- recipient-facing shape ---------------- */

/** The only preset fields a share link ever returns to a recipient. */
export type SharedBrandPreset = {
  company_name: string;
  logo_url: string | null;
  primary_color: string;
  accent_color: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  /** Server-verified against the owner's current plan, role and founding seat. */
  white_label: boolean;
};

/** Re-sanitizes a stored row for a recipient. Returns null when it has no usable company name. */
export function toSharedBrandPreset(
  row: Record<string, unknown> | null | undefined,
  owner: BrandAccount | null | undefined,
): SharedBrandPreset | null {
  if (!row) return null;
  const company = sanitizeText(row["company_name"], BRAND_LIMITS.company);
  if (!company) return null;
  return {
    company_name: company,
    logo_url: sanitizeHttpsUrl(row["logo_url"]),
    primary_color: sanitizeHex(row["primary_color"]) ?? DEFAULT_PRIMARY_COLOR,
    accent_color: sanitizeHex(row["accent_color"]),
    contact_name: sanitizeText(row["contact_name"], BRAND_LIMITS.contactName),
    contact_email: sanitizeEmail(row["contact_email"]),
    contact_phone: sanitizePhone(row["contact_phone"]),
    website_url: sanitizeHttpsUrl(row["website_url"]),
    white_label: isWhiteLabelActive(row, owner),
  };
}
