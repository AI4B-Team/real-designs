import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { NormalizedProduct } from "@/lib/product-catalog";

const SearchInput = z.object({
  query: z.string().max(160).optional(),
  category: z.string().max(60).optional(),
  label: z.string().max(80).optional(),
  colors: z.array(z.string().max(40)).max(8).optional(),
  materials: z.array(z.string().max(40)).max(8).optional(),
  roomType: z.string().max(60).optional(),
  space: z.enum(["interior", "exterior", "landscape"]).optional(),
});

export interface ShopSearchResponse {
  configured: boolean;
  products: NormalizedProduct[];
  query: string;
}

/** Live Google Shopping search for one detected object. Free to the user (no credits). */
export const searchShopProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => SearchInput.parse(input))
  .handler(async ({ data }): Promise<ShopSearchResponse> => {
    const { runShopSearch } = await import("@/lib/product-search.server");
    try {
      const res = await runShopSearch(data);
      return {
        configured: res.configured,
        products: res.products,
        query: res.query,
      };
    } catch {
      return { configured: true, products: [], query: "" };
    }
  });

export interface ShoppingConfigResponse {
  searchConfigured: boolean;
  affiliateConfigured: boolean;
}

/** Whether live product search and affiliate wrapping are configured. Presence only. */
export const getShoppingConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<ShoppingConfigResponse> => {
    const { isLiveProductSearchConfigured } =
      await import("@/lib/product-search.server");
    const { isAffiliateConfigured } = await import("@/lib/affiliate.server");
    return {
      searchConfigured: isLiveProductSearchConfigured(),
      affiliateConfigured: isAffiliateConfigured(),
    };
  });

const WrapInput = z.object({ urls: z.array(z.string().max(2048)).max(100) });

/** Wraps outbound retailer links with the configured affiliate ids. */
export const wrapAffiliateLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => WrapInput.parse(input))
  .handler(async ({ data }): Promise<{ urls: Record<string, string> }> => {
    const { wrapAffiliateUrl, readAffiliateConfig, isAffiliateConfigured } =
      await import("@/lib/affiliate.server");
    const cfg = readAffiliateConfig();
    const urls: Record<string, string> = {};
    if (!isAffiliateConfigured(cfg)) return { urls };
    for (const u of data.urls) {
      const w = wrapAffiliateUrl(u, cfg);
      if (w && w !== u) urls[u] = w;
    }
    return { urls };
  });
