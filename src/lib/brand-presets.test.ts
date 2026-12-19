import { describe, expect, it } from "vitest";

import {
  DEFAULT_PRIMARY_COLOR,
  WHITE_LABEL_ERROR,
  brandEntitlement,
  canManageBrandPresets,
  canUseWhiteLabel,
  isWhiteLabelActive,
  phoneHref,
  sanitizeEmail,
  sanitizeHex,
  sanitizeHttpsUrl,
  sanitizePhone,
  sanitizeText,
  toSharedBrandPreset,
  validateBrandPreset,
} from "@/lib/brand-presets";
import { POWERED_BY, brandFromPreset, brandingPreviewLine, resolveShareBranding } from "@/lib/share-branding";

describe("hex color sanitization", () => {
  it("accepts six digit hex values and lowercases them", () => {
    expect(sanitizeHex("#C8102E")).toBe("#c8102e");
    expect(sanitizeHex("  #0a0b0c ")).toBe("#0a0b0c");
  });

  it("rejects anything that is not a six digit hex value", () => {
    for (const bad of ["#fff", "c8102e", "#c8102g", "#c8102e;color:red", "red", "", null, 12, "#c8102e00"])
      expect(sanitizeHex(bad)).toBeNull();
  });
});

describe("URL sanitization", () => {
  it("accepts only secure absolute links", () => {
    expect(sanitizeHttpsUrl("https://agency.com/logo.png")).toBe("https://agency.com/logo.png");
    expect(sanitizeHttpsUrl("  https://agency.com  ")).toBe("https://agency.com/");
  });

  it("rejects insecure, scripted, credentialed and malformed links", () => {
    for (const bad of [
      "http://agency.com/logo.png",
      "javascript:alert(1)",
      "data:image/png;base64,AAAA",
      "//agency.com/logo.png",
      "agency.com/logo.png",
      "https://user:pass@agency.com/",
      "https://localhost/logo.png",
      'https://agency.com/"><script>',
      "https://agency.com/a b.png",
      "",
      null,
    ])
      expect(sanitizeHttpsUrl(bad)).toBeNull();
  });

  it("rejects links over the length limit", () => {
    expect(sanitizeHttpsUrl("https://agency.com/" + "a".repeat(700))).toBeNull();
  });
});

describe("text, email and phone sanitization", () => {
  it("trims, strips markup and caps length", () => {
    expect(sanitizeText("  Harbor <b>Homes</b>  ", 80)).toBe("Harbor Homes");
    expect(sanitizeText("x".repeat(200), 60)).toHaveLength(60);
    expect(sanitizeText("   ", 60)).toBeNull();
  });

  it("validates contact email and phone", () => {
    expect(sanitizeEmail(" hello@agency.com ")).toBe("hello@agency.com");
    expect(sanitizeEmail("hello@agency")).toBeNull();
    expect(sanitizeEmail("a@b.com?subject=x<script>")).toBeNull();
    expect(sanitizePhone("(813) 555-0142")).toBe("(813) 555-0142");
    expect(sanitizePhone("call me")).toBeNull();
    expect(sanitizePhone("123")).toBeNull();
    expect(phoneHref("+1 (813) 555-0142")).toBe("tel:+18135550142");
  });
});

describe("preset validation", () => {
  const base = { name: "Main Brand", company_name: "Harbor Homes" };

  it("fills the default primary color and clears empty optional fields", () => {
    const r = validateBrandPreset(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.primary_color).toBe(DEFAULT_PRIMARY_COLOR);
    expect(r.value.accent_color).toBeNull();
    expect(r.value.logo_url).toBeNull();
    expect(r.value.hide_realdesigns_branding).toBe(false);
    expect(r.value.is_default).toBe(false);
  });

  it("requires a preset name and a company name", () => {
    expect(validateBrandPreset({ ...base, name: " " }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, company_name: "" }).ok).toBe(false);
  });

  it("rejects a filled in field that is not valid instead of dropping it", () => {
    expect(validateBrandPreset({ ...base, primary_color: "red" }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, accent_color: "#12" }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, logo_url: "http://agency.com/l.png" }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, website_url: "agency.com" }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, contact_email: "nope" }).ok).toBe(false);
    expect(validateBrandPreset({ ...base, contact_phone: "abc" }).ok).toBe(false);
  });

  it("normalizes a complete preset", () => {
    const r = validateBrandPreset({
      ...base,
      logo_url: "https://agency.com/logo.png",
      primary_color: "#1A2B3C",
      accent_color: "#FFAA00",
      contact_name: " Dana Reyes ",
      contact_email: "dana@agency.com",
      contact_phone: "813-555-0142",
      website_url: "https://agency.com",
      hide_realdesigns_branding: true,
      is_default: true,
    });
    expect(r).toEqual({
      ok: true,
      value: {
        name: "Main Brand",
        company_name: "Harbor Homes",
        logo_url: "https://agency.com/logo.png",
        primary_color: "#1a2b3c",
        accent_color: "#ffaa00",
        contact_name: "Dana Reyes",
        contact_email: "dana@agency.com",
        contact_phone: "813-555-0142",
        website_url: "https://agency.com/",
        hide_realdesigns_branding: true,
        is_default: true,
      },
    });
  });
});

describe("plan gating", () => {
  it("lets paid plans, admins and founding members save presets", () => {
    expect(canManageBrandPresets({ plan: "free" })).toBe(false);
    expect(canManageBrandPresets({ plan: null })).toBe(false);
    expect(canManageBrandPresets(null)).toBe(false);
    expect(canManageBrandPresets({ plan: "starter" })).toBe(true);
    expect(canManageBrandPresets({ plan: "pro" })).toBe(true);
    expect(canManageBrandPresets({ plan: "studio" })).toBe(true);
    expect(canManageBrandPresets({ plan: "free", isAdmin: true })).toBe(true);
    expect(canManageBrandPresets({ plan: "free", isFounding: true })).toBe(true);
  });

  it("limits white-label to Studio, admins and founding members", () => {
    expect(canUseWhiteLabel({ plan: "free" })).toBe(false);
    expect(canUseWhiteLabel({ plan: "starter" })).toBe(false);
    expect(canUseWhiteLabel({ plan: "pro" })).toBe(false);
    expect(canUseWhiteLabel({ plan: "studio" })).toBe(true);
    expect(canUseWhiteLabel({ plan: " Studio " })).toBe(true);
    expect(canUseWhiteLabel({ plan: "pro", isAdmin: true })).toBe(true);
    expect(canUseWhiteLabel({ plan: "starter", isFounding: true })).toBe(true);
    expect(canUseWhiteLabel(undefined)).toBe(false);
  });

  it("summarizes the entitlement for the workspace", () => {
    expect(brandEntitlement({ plan: "pro" })).toEqual({
      plan: "pro",
      canManage: true,
      canWhiteLabel: false,
    });
    expect(brandEntitlement({ plan: "" })).toEqual({
      plan: "free",
      canManage: false,
      canWhiteLabel: false,
    });
    expect(WHITE_LABEL_ERROR).toBe("White-Label Mode Requires The Studio Plan.");
  });

  it("turns white-label on only when the preset asks AND the owner is entitled today", () => {
    const on = { hide_realdesigns_branding: true };
    expect(isWhiteLabelActive(on, { plan: "studio" })).toBe(true);
    expect(isWhiteLabelActive(on, { plan: "pro" })).toBe(false);
    expect(isWhiteLabelActive(on, null)).toBe(false);
    expect(isWhiteLabelActive({ hide_realdesigns_branding: false }, { plan: "studio" })).toBe(false);
    expect(isWhiteLabelActive({ hide_realdesigns_branding: "true" }, { plan: "studio" })).toBe(false);
    expect(isWhiteLabelActive(null, { plan: "studio" })).toBe(false);
  });
});

describe("recipient-facing preset", () => {
  const row = {
    id: "p1",
    user_id: "u1",
    name: "Internal Name",
    company_name: "Harbor Homes",
    logo_url: "https://agency.com/logo.png",
    primary_color: "#1A2B3C",
    accent_color: "#FFAA00",
    contact_name: "Dana Reyes",
    contact_email: "dana@agency.com",
    contact_phone: "813-555-0142",
    website_url: "https://agency.com",
    hide_realdesigns_branding: true,
    is_default: true,
  };

  it("returns only safe public fields and never the internal ones", () => {
    const shared = toSharedBrandPreset(row, { plan: "studio" });
    expect(shared).toEqual({
      company_name: "Harbor Homes",
      logo_url: "https://agency.com/logo.png",
      primary_color: "#1a2b3c",
      accent_color: "#ffaa00",
      contact_name: "Dana Reyes",
      contact_email: "dana@agency.com",
      contact_phone: "813-555-0142",
      website_url: "https://agency.com/",
      white_label: true,
    });
  });

  it("drops white-label after a downgrade without touching the preset", () => {
    expect(toSharedBrandPreset(row, { plan: "pro" })?.white_label).toBe(false);
    expect(toSharedBrandPreset(row, null)?.white_label).toBe(false);
  });

  it("re-sanitizes stored values and rejects a preset without a company name", () => {
    const dirty = toSharedBrandPreset(
      { ...row, logo_url: "http://agency.com/l.png", primary_color: "red", website_url: "javascript:x" },
      { plan: "studio" },
    );
    expect(dirty?.logo_url).toBeNull();
    expect(dirty?.primary_color).toBe(DEFAULT_PRIMARY_COLOR);
    expect(dirty?.website_url).toBeNull();
    expect(toSharedBrandPreset({ ...row, company_name: "  " }, { plan: "studio" })).toBeNull();
    expect(toSharedBrandPreset(null, { plan: "studio" })).toBeNull();
  });
});

describe("resolveShareBranding", () => {
  const preset = {
    company_name: "Harbor Homes",
    logo_url: "https://agency.com/logo.png",
    primary_color: "#1a2b3c",
    accent_color: "#ffaa00",
    contact_name: "Dana Reyes",
    contact_email: "dana@agency.com",
    contact_phone: "813-555-0142",
    website_url: "https://agency.com/",
    white_label: false,
  };

  it("shows the official REAL DESIGNS branding when no brand is configured", () => {
    expect(resolveShareBranding(null)).toEqual({
      kind: "official",
      name: null,
      logoUrl: null,
      poweredBy: false,
      accent: "#CC0000",
      accentSecondary: null,
      contact: null,
      whiteLabel: false,
    });
  });

  it("never honors white-label or a contact card on an unverified brand", () => {
    const b = resolveShareBranding({
      name: "Harbor Homes",
      white_label: true,
      contact: { email: "dana@agency.com" },
    });
    expect(b.kind).toBe("official");
    expect(b.whiteLabel).toBe(false);
    expect(b.contact).toBeNull();
  });

  it("shows a workspace brand with the powered-by line, colors and contact card", () => {
    const b = resolveShareBranding(brandFromPreset(preset));
    expect(b).toEqual({
      kind: "workspace",
      name: "Harbor Homes",
      logoUrl: "https://agency.com/logo.png",
      poweredBy: true,
      accent: "#1a2b3c",
      accentSecondary: "#ffaa00",
      contact: {
        name: "Dana Reyes",
        email: "dana@agency.com",
        phone: "813-555-0142",
        website: "https://agency.com/",
      },
      whiteLabel: false,
    });
    expect(brandingPreviewLine(brandFromPreset(preset))).toContain(POWERED_BY);
  });

  it("suppresses the powered-by line under verified white-label", () => {
    const b = resolveShareBranding(brandFromPreset({ ...preset, white_label: true }));
    expect(b.kind).toBe("workspace");
    expect(b.whiteLabel).toBe(true);
    expect(b.poweredBy).toBe(false);
    expect(brandingPreviewLine(brandFromPreset({ ...preset, white_label: true }))).not.toContain(
      POWERED_BY,
    );
  });

  it("omits the contact card when nothing valid is in it", () => {
    const b = resolveShareBranding(
      brandFromPreset({
        ...preset,
        contact_name: null,
        contact_email: "nope",
        contact_phone: null,
        website_url: "http://agency.com",
      }),
    );
    expect(b.contact).toBeNull();
  });
});
