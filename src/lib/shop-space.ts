/**
 * Space context for Shop This Design.
 *
 * An exterior or landscape image is scanned and searched with outdoor
 * categories only. Indoor labels (Flooring, Rug, Sofa and so on) are never
 * offered for one, so a lawn can never come back as indoor flooring and its
 * matches can never be area rugs or hardwood.
 *
 * Client-safe: the Shop screen picks the list and the server enforces it.
 */

export type ShopSpace = "interior" | "exterior" | "landscape";

export const INTERIOR_SHOP_CATEGORIES: string[] = [
  "Sofa",
  "Chair",
  "Coffee Table",
  "Side Table",
  "Rug",
  "Lamp",
  "Chandelier",
  "Artwork",
  "Plant",
  "Cabinet",
  "Vanity",
  "Faucet",
  "Flooring",
  "Tile",
  "Countertop",
  "Paint Color",
];

export const EXTERIOR_SHOP_CATEGORIES: string[] = [
  "Siding",
  "Exterior Paint Color",
  "Front Door",
  "Garage Door",
  "Window",
  "Roofing",
  "Outdoor Lighting",
  "House Numbers",
  "Mailbox",
  "Planter",
  "Patio Furniture",
  "Pavers",
  "Fencing",
  "Lawn",
  "Landscaping",
];

export const LANDSCAPE_SHOP_CATEGORIES: string[] = [
  "Lawn",
  "Landscaping",
  "Planter",
  "Mulch",
  "Pavers",
  "Patio Furniture",
  "Outdoor Lighting",
  "Fire Pit",
  "Pergola",
  "Fencing",
  "Outdoor Rug",
  "Water Feature",
];

const EXTERIOR_WORDS =
  /\b(facade|exterior|front of house|back of house|side of house|curb appeal|porch|deck|garage|siding|roof|driveway)\b/;
const LANDSCAPE_WORDS =
  /\b(yard|backyard|front yard|garden|landscape|landscaping|lawn|pool|courtyard|terrace|patio|outdoor)\b/;

/** The space a design belongs to, from an explicit hint or its room label. */
export function shopSpaceOf(roomType: unknown, hint?: unknown): ShopSpace {
  const h = String(hint ?? "").trim().toLowerCase();
  if (h === "exterior") return "exterior";
  if (h === "landscape" || h === "garden") return "landscape";
  if (h === "interior") return "interior";
  const text = String(roomType ?? "").toLowerCase().replace(/[_-]+/g, " ");
  if (EXTERIOR_WORDS.test(text)) return "exterior";
  if (LANDSCAPE_WORDS.test(text)) return "landscape";
  return "interior";
}

export function shopCategoriesFor(space: ShopSpace): string[] {
  if (space === "exterior") return EXTERIOR_SHOP_CATEGORIES;
  if (space === "landscape") return LANDSCAPE_SHOP_CATEGORIES;
  return INTERIOR_SHOP_CATEGORIES;
}

/** The labels a scan may return: only the ones that belong to this space. */
export function allowedShopCategories(space: ShopSpace, requested: string[]): string[] {
  if (space === "interior") return requested;
  const ok = new Set(shopCategoriesFor(space).map((c) => c.toLowerCase()));
  const kept = requested.filter((c) => ok.has(c.toLowerCase()));
  return kept.length ? kept : shopCategoriesFor(space);
}

/** Search wording for outdoor categories whose name alone finds indoor goods. */
const OUTDOOR_QUERY: Record<string, string> = {
  lawn: "lawn sod grass seed",
  landscaping: "landscaping shrubs plants outdoor",
  siding: "exterior house siding",
  pavers: "patio pavers",
  mulch: "landscape mulch",
  window: "exterior house window",
  roofing: "roofing shingles",
  fencing: "outdoor fence panels",
  planter: "outdoor planter",
  "front door": "exterior front door",
  "exterior paint color": "exterior house paint",
};

const OUTDOOR_HINT = /\b(outdoor|exterior|patio|lawn|garden|landscap|yard|deck|porch)\w*/i;

/** Rewrites a product query so an outdoor image only finds outdoor goods. */
export function outdoorShopQuery(query: string, category: string, space: ShopSpace): string {
  if (space === "interior") return query;
  const mapped = OUTDOOR_QUERY[category.trim().toLowerCase()];
  if (mapped) return mapped;
  return OUTDOOR_HINT.test(query) ? query : "outdoor " + query;
}

/** "Lowe's · Lowe's" is one seller: brand and retailer are shown once. */
export function sellerLine(p: { brand?: unknown; merchant?: unknown }): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [p.brand, p.merchant]) {
    const s = String(raw ?? "").trim();
    const k = s.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (!s || !k || seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out.join(" \u00b7 ");
}

/** Keeps a hotspot label inside the image: it flips to the side with room. */
export function dotLabelSide(centerX: number, centerY: number): string {
  const side = centerX > 0.62 ? "lbl-left" : "";
  const vert = centerY < 0.06 ? "lbl-down" : centerY > 0.94 ? "lbl-up" : "";
  return [side, vert].filter(Boolean).join(" ");
}
