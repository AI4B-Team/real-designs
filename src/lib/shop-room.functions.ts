import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getDemoShopRoom, type ShopRoomShowcase } from "@/lib/shop-room";

const Input = z.object({ slug: z.string().min(1).max(80) });

/**
 * Public room showcase for /room/:slug, with every retailer link passed through
 * affiliate wrapping on the server (the affiliate ids never reach the browser).
 * Returns null for an unknown room. Holds no private data.
 */
export const getShopRoomShowcase = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<ShopRoomShowcase | null> => {
    const room = getDemoShopRoom(data.slug);
    if (!room) return null;
    const { withAffiliate } = await import("@/lib/affiliate.server");
    return { ...room, products: room.products.map((p) => withAffiliate(p)) };
  });
