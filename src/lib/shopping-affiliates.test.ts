import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isAlreadyWrapped,
  isAffiliateConfigured,
  readAffiliateConfig,
  wrapAffiliateUrl,
  withAffiliate,
} from "@/lib/affiliate.server";
import {
  buildShopQuery,
  clearShopSearchCache,
  mapSerpApiResults,
  mapSerperResults,
  parsePrice,
  productSearchProviderId,
  runShopSearch,
} from "@/lib/product-search.server";

describe("affiliate wrapping", () => {
  it("returns the original link when nothing is configured", () => {
    const cfg = readAffiliateConfig({});
    expect(isAffiliateConfigured(cfg)).toBe(false);
    expect(wrapAffiliateUrl("https://www.wayfair.com/x", cfg)).toBe(
      "https://www.wayfair.com/x",
    );
  });

  it("adds the Amazon tag to Amazon links only", () => {
    const cfg = readAffiliateConfig({ AMAZON_AFFILIATE_TAG: "realdesigns-20" });
    expect(wrapAffiliateUrl("https://www.amazon.com/dp/B01?psc=1", cfg)).toBe(
      "https://www.amazon.com/dp/B01?psc=1&tag=realdesigns-20",
    );
    expect(wrapAffiliateUrl("https://www.amazon.co.uk/dp/B01", cfg)).toContain(
      "tag=realdesigns-20",
    );
    expect(wrapAffiliateUrl("https://www.wayfair.com/x", cfg)).toBe(
      "https://www.wayfair.com/x",
    );
    expect(wrapAffiliateUrl("https://notamazon.com/x", cfg)).toBe(
      "https://notamazon.com/x",
    );
  });

  it("replaces an existing Amazon tag", () => {
    const cfg = readAffiliateConfig({ AMAZON_AFFILIATE_TAG: "realdesigns-20" });
    expect(
      wrapAffiliateUrl("https://www.amazon.com/dp/B01?tag=other-20", cfg),
    ).toBe("https://www.amazon.com/dp/B01?tag=realdesigns-20");
  });

  it("wraps other retailers with Skimlinks, then Sovrn, then a custom template", () => {
    const skim = readAffiliateConfig({
      SKIMLINKS_PUBLISHER_ID: "123X",
      SOVRN_API_KEY: "k",
    });
    expect(wrapAffiliateUrl("https://www.wayfair.com/a b", skim)).toBe(
      "https://go.skimresources.com/?id=123X&url=" +
        encodeURIComponent("https://www.wayfair.com/a%20b"),
    );
    const sovrn = readAffiliateConfig({ SOVRN_API_KEY: "abc" });
    expect(wrapAffiliateUrl("https://www.lowes.com/p", sovrn)).toBe(
      "https://redirect.viglink.com/?key=abc&u=" +
        encodeURIComponent("https://www.lowes.com/p"),
    );
    const tpl = readAffiliateConfig({
      AFFILIATE_LINK_TEMPLATE: "https://go.example.com/?u={url}",
    });
    expect(wrapAffiliateUrl("https://www.cb2.com/p", tpl)).toBe(
      "https://go.example.com/?u=" +
        encodeURIComponent("https://www.cb2.com/p"),
    );
  });

  it("does not double wrap and leaves non-http input alone", () => {
    const cfg = readAffiliateConfig({ SKIMLINKS_PUBLISHER_ID: "123X" });
    const once = wrapAffiliateUrl("https://www.wayfair.com/x", cfg);
    expect(wrapAffiliateUrl(once, cfg)).toBe(once);
    expect(isAlreadyWrapped(once, cfg)).toBe(true);
    expect(wrapAffiliateUrl("javascript:alert(1)", cfg)).toBe(
      "javascript:alert(1)",
    );
    expect(wrapAffiliateUrl("", cfg)).toBe("");
  });

  it("sets affiliateUrl on a product only when the link changes", () => {
    const cfg = readAffiliateConfig({ AMAZON_AFFILIATE_TAG: "rd-20" });
    expect(
      withAffiliate({ productUrl: "https://www.amazon.com/dp/B1" }, cfg)
        .affiliateUrl,
    ).toContain("tag=rd-20");
    expect(
      withAffiliate({ productUrl: "https://www.ikea.com/p" }, cfg).affiliateUrl,
    ).toBeUndefined();
  });
});

describe("live product search mapping", () => {
  afterEach(() => clearShopSearchCache());

  it("detects which provider is configured", () => {
    expect(productSearchProviderId({})).toBeNull();
    expect(productSearchProviderId({ SERPER_API_KEY: "s" })).toBe("serper");
    expect(
      productSearchProviderId({ SERPAPI_API_KEY: "a", SERPER_API_KEY: "s" }),
    ).toBe("serpapi");
  });

  it("builds a query from the object label and category", () => {
    expect(
      buildShopQuery({ query: "Boucle Accent Chair", category: "Chair" }),
    ).toBe("Boucle Accent Chair");
    expect(buildShopQuery({ query: "Boucle", category: "Chair" })).toBe(
      "Boucle Chair",
    );
    expect(
      buildShopQuery({
        category: "Sofa",
        colors: ["Green"],
        materials: ["Velvet"],
      }),
    ).toBe("Green Velvet Sofa");
  });

  it("parses prices", () => {
    expect(parsePrice("$1,299.00")).toBe(1299);
    expect(parsePrice(42)).toBe(42);
    expect(parsePrice("")).toBeUndefined();
  });

  it("maps SerpAPI shopping results to real, non-sample products with affiliate links", () => {
    const out = mapSerpApiResults(
      {
        shopping_results: [
          {
            title: "Velvet Sofa",
            source: "Wayfair",
            price: "$899.99",
            extracted_price: 899.99,
            thumbnail: "https://img.example/s.jpg",
            product_link: "https://www.wayfair.com/sofa",
            product_id: "111",
          },
          { title: "No link" },
        ],
      },
      "Sofa",
      readAffiliateConfig({ SKIMLINKS_PUBLISHER_ID: "123X" }),
      "2026-12-18T00:00:00.000Z",
    );
    expect(out).toHaveLength(1);
    const p = out[0]!;
    expect(p.merchant).toBe("Wayfair");
    expect(p.regularPrice).toBe(899.99);
    expect(p.images).toEqual(["https://img.example/s.jpg"]);
    expect(p.productUrl).toBe("https://www.wayfair.com/sofa");
    expect(p.affiliateUrl).toContain("go.skimresources.com");
    expect(p.source).toBe("visual_search");
    expect(p.sample).toBe(false);
    expect(p.category).toBe("Sofa");
  });

  it("maps Serper shopping results", () => {
    const out = mapSerperResults(
      {
        shopping: [
          {
            title: "Brass Lamp",
            source: "Amazon.com",
            price: "$59.00",
            imageUrl: "https://img.example/l.jpg",
            link: "https://www.amazon.com/dp/LAMP",
          },
        ],
      },
      "Lamp",
      readAffiliateConfig({ AMAZON_AFFILIATE_TAG: "rd-20" }),
    );
    expect(out[0]!.affiliateUrl).toContain("tag=rd-20");
    expect(out[0]!.regularPrice).toBe(59);
    expect(out[0]!.provider).toBe("serper");
  });

  it("returns configured:false with no products when no key is set", async () => {
    const f = vi.fn();
    const res = await runShopSearch(
      { category: "Sofa" },
      { env: {}, fetchImpl: f as never },
    );
    expect(res.configured).toBe(false);
    expect(res.products).toEqual([]);
    expect(f).not.toHaveBeenCalled();
  });

  it("calls Serper and caches the result briefly", async () => {
    const f = vi.fn(async () =>
      Response.json({
        shopping: [
          {
            title: "Rug",
            source: "Target",
            price: "$120",
            link: "https://www.target.com/r",
          },
        ],
      }),
    );
    const env = { SERPER_API_KEY: "secret" };
    const a = await runShopSearch(
      { query: "rug", category: "Rug" },
      { env, fetchImpl: f as never },
    );
    const b = await runShopSearch(
      { query: "rug", category: "Rug" },
      { env, fetchImpl: f as never },
    );
    expect(a.configured).toBe(true);
    expect(a.products).toHaveLength(1);
    expect(b.cached).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://google.serper.dev/shopping");
    expect((init.headers as Record<string, string>)["X-API-KEY"]).toBe(
      "secret",
    );
  });

  it("calls SerpAPI google_shopping", async () => {
    const f = vi.fn(async () => Response.json({ shopping_results: [] }));
    await runShopSearch(
      { category: "Lamp" },
      { env: { SERPAPI_API_KEY: "k" }, fetchImpl: f as never },
    );
    const [url] = f.mock.calls[0] as unknown as [string];
    expect(url).toContain("engine=google_shopping");
    expect(url).toContain("q=Lamp");
  });
});
