/**
 * Public "Shop This Room" share pages (/room/:slug): the showcase data shape,
 * the demo room, and the link builders shared by the page, the Shop the Design
 * tool and sign-up attribution. Client-safe: no secrets, no server imports.
 */
import beforeImage from "@/assets/shop-room/modern-organic-before.jpg.asset.json";
import afterImage from "@/assets/shop-room/modern-organic-after.jpg.asset.json";
import { SITE_URL } from "@/lib/site";

export interface ShopRoomProduct {
  id: string;
  /** Number shown on the pin and the card. */
  pin: number;
  name: string;
  category: string;
  merchant: string;
  /** Retailer link before affiliate wrapping. */
  productUrl: string;
  /** Set on the server when an affiliate program applies to productUrl. */
  affiliateUrl?: string | undefined;
  /** Pin position as a percentage of the After image's width and height. */
  x: number;
  y: number;
  /**
   * Retailer price in whole currency units. Left unset unless it was read from
   * the retailer: the page never shows an invented price.
   */
  price?: number;
  currency?: string;
}

export interface ShopRoomShowcase {
  slug: string;
  title: string;
  style: string;
  roomType: string;
  description: string;
  beforeImage: string;
  afterImage: string;
  /** Intrinsic pixel sizes, so the frame reserves its space before load. */
  beforeWidth: number;
  beforeHeight: number;
  afterWidth: number;
  afterHeight: number;
  /** Shown under the product cards; says what the links lead to. */
  linkNote: string;
  products: ShopRoomProduct[];
}

export const DEFAULT_SHOP_ROOM_SLUG = "modern-organic-living";

/** localStorage key holding the creator handle a visitor arrived with. */
export const REFERRAL_STORAGE_KEY = "rd_referral_code";

const REF_MAX = 32;

/**
 * Normalises a creator handle from a URL or storage: drops a leading "@",
 * lowercases, and accepts only letters, digits, "_", "-" and ".". Anything
 * else returns undefined so a hostile value never reaches a link or the page.
 */
export function sanitizeRef(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const value = input.trim().replace(/^@+/, "").toLowerCase();
  if (!value || value.length > REF_MAX) return undefined;
  return /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(value) ? value : undefined;
}

/** Absolute link to a public room page, carrying the creator handle when valid. */
export function buildShopRoomUrl(opts: { slug: string; ref?: unknown; origin?: string }): string {
  const origin = (opts.origin || SITE_URL).replace(/\/+$/, "");
  const ref = sanitizeRef(opts.ref);
  const base = `${origin}/room/${encodeURIComponent(opts.slug)}`;
  return ref ? `${base}?ref=${encodeURIComponent(ref)}` : base;
}

/** Sign-up link that keeps the creator handle for attribution. */
export function buildReferralAuthUrl(ref?: unknown): string {
  const clean = sanitizeRef(ref);
  return clean ? `/auth?mode=signup&ref=${encodeURIComponent(clean)}` : "/auth?mode=signup";
}

/**
 * Demo rooms. Each product is a description of a piece visible in the photo and
 * links to that retailer's live search for it, so no listing, price or stock
 * level is invented here.
 */
export const DEMO_SHOP_ROOMS: Record<string, ShopRoomShowcase> = {
  "modern-organic-living": {
    slug: "modern-organic-living",
    title: "Modern Organic Living Room",
    style: "Modern Organic",
    roomType: "Living Room",
    description:
      "A living room redesigned in a modern organic style: a cream boucle curved sofa, round stone coffee table, textured rug, sculptural floor lamp, abstract plaster framed art and an olive tree.",
    beforeImage: beforeImage.url,
    afterImage: afterImage.url,
    beforeWidth: 1280,
    beforeHeight: 720,
    afterWidth: 1280,
    afterHeight: 720,
    linkNote:
      "Each link opens that retailer's current results for a similar piece. Prices and availability are set by the retailer.",
    products: [
      {
        id: "sofa",
        pin: 1,
        name: "Cream Boucle Curved Sofa",
        category: "Sofa",
        merchant: "Wayfair",
        productUrl: "https://www.wayfair.com/keyword.php?keyword=cream+boucle+curved+sofa",
        x: 41,
        y: 66,
      },
      {
        id: "coffee-table",
        pin: 2,
        name: "Round Travertine Coffee Table",
        category: "Coffee Table",
        merchant: "Amazon",
        productUrl: "https://www.amazon.com/s?k=round+travertine+stone+coffee+table",
        x: 51,
        y: 77,
      },
      {
        id: "floor-lamp",
        pin: 3,
        name: "Sculptural Ribbed Floor Lamp",
        category: "Lighting",
        merchant: "Target",
        productUrl: "https://www.target.com/s?searchTerm=sculptural+ribbed+floor+lamp",
        x: 22,
        y: 50,
      },
      {
        id: "rug",
        pin: 4,
        name: "Rectangular Natural Woven Jute Rug",
        category: "Rug",
        merchant: "IKEA",
        productUrl: "https://www.ikea.com/us/en/search/?q=rectangular%20natural%20woven%20jute%20rug",
        x: 60,
        y: 86,
      },
      {
        id: "wall-art",
        pin: 5,
        name: "Framed Abstract Wall Art In Warm Neutrals",
        category: "Wall Art",
        merchant: "Etsy",
        productUrl: "https://www.etsy.com/search?q=framed+abstract+neutral+wall+art",
        x: 41,
        y: 37,
      },
      {
        id: "olive-tree",
        pin: 6,
        name: "Faux Olive Tree In Ceramic Pot",
        category: "Plants & Decor",
        merchant: "Amazon",
        productUrl: "https://www.amazon.com/s?k=faux+olive+tree+ceramic+pot",
        x: 61,
        y: 44,
      },
    ],
  },
};

export function getDemoShopRoom(slug: string): ShopRoomShowcase | null {
  return Object.hasOwn(DEMO_SHOP_ROOMS, slug) ? (DEMO_SHOP_ROOMS[slug] ?? null) : null;
}

/** Total of the products that carry a retailer price; unpriced ones add nothing. */
export function sumShopRoomProducts(products: readonly ShopRoomProduct[]): number {
  return products.reduce(
    (sum, p) => (typeof p.price === "number" && p.price > 0 ? sum + p.price : sum),
    0,
  );
}
