import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  COMPARISON_BY_SLUG,
  COMPARISON_PAGES,
  COMPARISON_PATHS,
  getComparisonPage,
} from "@/content/seo/comparisons";
import { withAffiliate } from "@/lib/affiliate.server";
import {
  buildReferralAuthUrl,
  buildShopRoomUrl,
  DEFAULT_SHOP_ROOM_SLUG,
  getDemoShopRoom,
  sanitizeRef,
  sumShopRoomProducts,
} from "@/lib/shop-room";

const publicFile = (name: string) => readFileSync(resolve(process.cwd(), "public", name), "utf8");

describe("robots.txt", () => {
  const robots = publicFile("robots.txt");

  it.each([
    "Googlebot",
    "Bingbot",
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "PerplexityBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot",
    "Applebot-Extended",
    "*",
  ])("allows %s", (agent) => {
    expect(robots).toContain(`User-agent: ${agent}\nAllow: /`);
  });

  it("blocks nothing and points to the sitemap", () => {
    expect(robots).not.toMatch(/^Disallow:/m);
    expect(robots).toContain("Sitemap: https://realdesigns.ai/sitemap.xml");
  });
});

describe("llms files", () => {
  const llms = publicFile("llms.txt");
  const full = publicFile("llms-full.txt");

  it("llms.txt opens with the site name and a summary", () => {
    expect(llms.startsWith("# REAL DESIGNS\n\n> ")).toBe(true);
  });

  it("llms.txt links every comparison page and the demo room", () => {
    for (const path of COMPARISON_PATHS) expect(llms).toContain(`https://realdesigns.ai${path}`);
    expect(llms).toContain(`https://realdesigns.ai/room/${DEFAULT_SHOP_ROOM_SLUG}`);
    expect(llms).toContain("https://realdesigns.ai/llms-full.txt");
  });

  it("llms-full.txt links every comparison page and the demo room", () => {
    for (const path of COMPARISON_PATHS) expect(full).toContain(`https://realdesigns.ai${path}`);
    expect(full).toContain(`https://realdesigns.ai/room/${DEFAULT_SHOP_ROOM_SLUG}`);
  });

  it("lists no signed-in, admin or API address", () => {
    for (const text of [llms, full]) {
      expect(text).not.toMatch(/realdesigns\.ai\/(app|auth|api|welcome|checkout)\b/);
    }
  });
});

describe("comparison pages", () => {
  it("has exactly the seven competitors", () => {
    expect(COMPARISON_PAGES.map((p) => p.slug)).toEqual([
      "reimaginehome",
      "virtual-staging-ai",
      "interior-ai",
      "homedesigns-ai",
      "collov-ai",
      "boxbrownie",
      "apply-design",
    ]);
    expect(COMPARISON_PATHS).toEqual([
      "/compare/reimaginehome",
      "/compare/virtual-staging-ai",
      "/compare/interior-ai",
      "/compare/homedesigns-ai",
      "/compare/collov-ai",
      "/compare/boxbrownie",
      "/compare/apply-design",
    ]);
  });

  it("looks pages up by slug and rejects anything else", () => {
    expect(getComparisonPage("interior-ai")).toBe(COMPARISON_BY_SLUG["interior-ai"]);
    expect(getComparisonPage("nope")).toBeUndefined();
    expect(getComparisonPage("constructor")).toBeUndefined();
  });

  it.each(COMPARISON_PAGES)("$slug carries a table, questions and its sources", (page) => {
    expect(page.rows.length).toBeGreaterThanOrEqual(8);
    expect(page.advantages).toHaveLength(3);
    expect(page.faqs.length).toBeGreaterThanOrEqual(3);
    expect(page.sources.length).toBeGreaterThan(0);
    for (const s of page.sources) expect(s.href).toMatch(/^https:\/\//);
    expect(page.checked).toMatch(/\d{4}/);
    expect(page.theirStrengths.length).toBeGreaterThan(0);
  });

  it("states no dollar price for REAL DESIGNS, which the catalog owns", () => {
    for (const page of COMPARISON_PAGES) {
      for (const row of page.rows) expect(row.us).not.toMatch(/\$\d/);
    }
  });
});

describe("sanitizeRef", () => {
  it("keeps a plain handle, lowercased, without a leading @", () => {
    expect(sanitizeRef("dolmar")).toBe("dolmar");
    expect(sanitizeRef("@Studio_North")).toBe("studio_north");
    expect(sanitizeRef("  jane.doe-1  ")).toBe("jane.doe-1");
  });

  it("rejects anything that is not a handle", () => {
    for (const bad of [
      "",
      "   ",
      "@",
      "<script>alert(1)</script>",
      "a b",
      "a/b",
      "a&mode=signin",
      "https://evil.example",
      "-lead",
      "trail.",
      "x".repeat(33),
      undefined,
      null,
      42,
      ["a"],
    ]) {
      expect(sanitizeRef(bad)).toBeUndefined();
    }
  });
});

describe("buildShopRoomUrl", () => {
  it("builds the canonical room link", () => {
    expect(buildShopRoomUrl({ slug: "modern-organic-living" })).toBe(
      "https://realdesigns.ai/room/modern-organic-living",
    );
  });

  it("adds a valid creator handle and drops an invalid one", () => {
    expect(buildShopRoomUrl({ slug: "modern-organic-living", ref: "@Dolmar" })).toBe(
      "https://realdesigns.ai/room/modern-organic-living?ref=dolmar",
    );
    expect(buildShopRoomUrl({ slug: "modern-organic-living", ref: "a b<c>" })).toBe(
      "https://realdesigns.ai/room/modern-organic-living",
    );
  });

  it("uses the given origin and encodes the slug", () => {
    expect(buildShopRoomUrl({ slug: "a b", origin: "http://localhost:8080/" })).toBe(
      "http://localhost:8080/room/a%20b",
    );
  });
});

describe("buildReferralAuthUrl", () => {
  it("opens sign up, with the handle only when it is valid", () => {
    expect(buildReferralAuthUrl()).toBe("/auth?mode=signup");
    expect(buildReferralAuthUrl("@Dolmar")).toBe("/auth?mode=signup&ref=dolmar");
    expect(buildReferralAuthUrl("bad handle")).toBe("/auth?mode=signup");
  });
});

describe("modern-organic-living demo room", () => {
  const room = getDemoShopRoom(DEFAULT_SHOP_ROOM_SLUG);

  it("exists with six pins numbered 1 to 6, each inside the image", () => {
    expect(room).not.toBeNull();
    expect(room!.products.map((p) => p.pin)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const p of room!.products) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
      expect(p.productUrl).toMatch(/^https:\/\//);
    }
    expect(getDemoShopRoom("nope")).toBeNull();
    expect(getDemoShopRoom("constructor")).toBeNull();
  });

  it("invents no price", () => {
    for (const p of room!.products) expect(p.price).toBeUndefined();
    expect(sumShopRoomProducts(room!.products)).toBe(0);
  });

  it("sums only products that carry a price", () => {
    const [a, b, c] = room!.products;
    expect(sumShopRoomProducts([{ ...a!, price: 120 }, { ...b!, price: 80.5 }, c!])).toBe(200.5);
  });

  it("leaves every link unchanged when no affiliate program is set", () => {
    for (const p of room!.products) {
      expect(withAffiliate(p, {})).toBe(p);
    }
  });

  it("tags Amazon links and wraps the rest when programs are set", () => {
    const cfg = { amazonTag: "realdesigns-20", skimlinksId: "123X456" };
    for (const p of room!.products) {
      const out = withAffiliate(p, cfg);
      expect(out.productUrl).toBe(p.productUrl);
      const aff = new URL(out.affiliateUrl!);
      if (p.merchant === "Amazon") {
        expect(aff.hostname).toBe("www.amazon.com");
        expect(aff.searchParams.get("tag")).toBe("realdesigns-20");
      } else {
        expect(aff.hostname).toBe("go.skimresources.com");
        expect(aff.searchParams.get("url")).toBe(p.productUrl);
      }
    }
  });
});
