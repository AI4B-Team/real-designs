/**
 * Live product search for Shop the Design (server-side).
 *
 * Queries Google Shopping through SerpAPI (SERPAPI_API_KEY) or Serper.dev
 * (SERPER_API_KEY), maps results to NormalizedProduct and caches them briefly.
 * With no key configured it returns configured:false and no products, so the
 * workspace keeps its honest "save a retailer link" empty state.
 */

import type { NormalizedProduct } from "@/lib/product-catalog";
import { outdoorShopQuery, shopSpaceOf, type ShopSpace } from "@/lib/shop-space";
import {
  wrapAffiliateUrl,
  type AffiliateConfig,
  readAffiliateConfig,
} from "@/lib/affiliate.server";

type EnvLike = Record<string, string | undefined>;

export type SearchProviderId = "serpapi" | "serper";

export interface ShopSearchInput {
  query?: string | undefined;
  category?: string | undefined;
  label?: string | undefined;
  colors?: string[] | undefined;
  materials?: string[] | undefined;
  roomType?: string | undefined;
  /** Interior, exterior or landscape. Outdoor images only search outdoor goods. */
  space?: ShopSpace | undefined;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 200;
const cache = new Map<string, { at: number; products: NormalizedProduct[] }>();

function key(env: EnvLike, name: string): string {
  const v = env[name];
  return typeof v === "string" ? v.trim() : "";
}

export function productSearchProviderId(
  env: EnvLike = process.env as EnvLike,
): SearchProviderId | null {
  if (key(env, "SERPAPI_API_KEY")) return "serpapi";
  if (key(env, "SERPER_API_KEY")) return "serper";
  return null;
}

export function isLiveProductSearchConfigured(
  env: EnvLike = process.env as EnvLike,
): boolean {
  return productSearchProviderId(env) !== null;
}

function uniq(parts: (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const s = String(p || "").trim();
    if (!s) continue;
    const k = s.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

/** Builds the shopping query from the detected object and design traits. */
export function buildShopQuery(input: ShopSearchInput): string {
  const space = shopSpaceOf(input.roomType, input.space);
  if (isArchitecturalWindow(input)) {
    const lead = uniq([
      ...(input.colors || []).slice(0, 1),
      ...(input.materials || []).slice(0, 1),
    ]).join(" ");
    const core =
      space === "interior" ? "residential house window" : "exterior house window residential";
    return (lead ? lead + " " + core : core).slice(0, 160);
  }
  const base = baseShopQuery(input);
  return outdoorShopQuery(base, String(input.category || input.label || ""), space).slice(0, 160);
}

const WINDOW_WORD = /^windows?$/i;
/** Things that go on or beside a window, which are their own products. */
const WINDOW_ACCESSORY =
  /\b(curtain|drape|blind|shade|shutter|treatment|valance|rod|film|seat|box|screen|air condition|fan|cleaner|decal|cling)/i;

/**
 * True when the item is the window itself (glass and frame in the wall), as
 * opposed to a curtain, blind or other window accessory.
 */
export function isArchitecturalWindow(input: ShopSearchInput): boolean {
  const category = String(input.category || "").trim();
  const label = String(input.label || "").trim();
  const query = String(input.query || "").trim();
  if (WINDOW_ACCESSORY.test(category + " " + label + " " + query)) return false;
  if (WINDOW_WORD.test(category) || WINDOW_WORD.test(label)) return true;
  return /\bwindows?\b/i.test(query);
}

const WINDOW_FALSE_POSITIVE =
  /\b(laptops?|windows\s*(?:7|8(?:\.1)?|10|11|xp|vista)|microsoft|(?:for\s+)?dummies|e-?books?|paperback|hardcover|books?|software|licen[sc]e\s+keys?|operating\s+systems?|greeting\s+cards?|postcards?|stationery|notecards?)\b/i;

/** Drops computer, software and book listings from a search for house windows. */
export function dropWindowFalsePositives<T extends { name: string; merchant: string }>(
  products: T[],
): T[] {
  return products.filter((p) => !WINDOW_FALSE_POSITIVE.test(p.name + " " + p.merchant));
}

function baseShopQuery(input: ShopSearchInput): string {
  const q = String(input.query || "").trim();
  const cat = String(input.category || "").trim();
  if (q) {
    const addCat = cat && !q.toLowerCase().includes(cat.toLowerCase());
    return (addCat ? q + " " + cat : q).slice(0, 160);
  }
  const label = String(input.label || "").trim();
  const category = String(input.category || "").trim();
  const parts = uniq([
    ...(input.colors || []).slice(0, 1),
    ...(input.materials || []).slice(0, 1),
    label && label.toLowerCase() !== category.toLowerCase() ? label : "",
    category,
  ]);
  return parts.join(" ").slice(0, 160) || "furniture";
}

export function parsePrice(v: unknown): number | undefined {
  if (typeof v === "number" && isFinite(v) && v >= 0) return v;
  if (typeof v !== "string") return undefined;
  const m = v.replace(/,/g, "").match(/\d+(\.\d+)?/);
  if (!m) return undefined;
  const n = Number(m[0]);
  return isFinite(n) ? n : undefined;
}

function currencyOf(v: unknown): string {
  const s = typeof v === "string" ? v : "";
  if (/€/.test(s)) return "EUR";
  if (/£/.test(s)) return "GBP";
  if (/CA\$|C\$/.test(s)) return "CAD";
  return "USD";
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function httpUrl(v: unknown): string {
  const s = typeof v === "string" ? v.trim() : "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? s : "";
  } catch {
    return "";
  }
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

interface RawItem {
  title?: unknown;
  merchant?: unknown;
  price?: unknown;
  extractedPrice?: unknown;
  oldPrice?: unknown;
  image?: unknown;
  link?: unknown;
  id?: unknown;
  delivery?: unknown;
}

function normalize(
  item: RawItem,
  provider: SearchProviderId,
  category: string,
  aff: AffiliateConfig,
  now: string,
): NormalizedProduct | null {
  const link = httpUrl(item.link);
  const name = typeof item.title === "string" ? item.title.trim() : "";
  if (!link || !name) return null;
  const merchant =
    (typeof item.merchant === "string" && item.merchant.trim()) ||
    hostOf(link) ||
    "Retailer";
  const price = parsePrice(item.extractedPrice ?? item.price);
  const old = parsePrice(item.oldPrice);
  const image = httpUrl(item.image);
  const externalId =
    item.id != null && String(item.id) ? String(item.id) : hash(link);
  const wrapped = wrapAffiliateUrl(link, aff);
  const onSale = old != null && price != null && old > price;
  return {
    id: provider + "-" + externalId,
    merchant,
    merchantProductId: externalId,
    brand: merchant,
    name,
    category: category || "Other",
    description: "",
    images: image ? [image] : [],
    unit: "in",
    colors: [],
    materials: [],
    regularPrice: onSale ? old : price,
    salePrice: onSale ? price : undefined,
    currency: currencyOf(item.price),
    availability: "unknown",
    delivery:
      typeof item.delivery === "string" && item.delivery
        ? item.delivery
        : undefined,
    productUrl: link,
    affiliateUrl: wrapped !== link ? wrapped : undefined,
    lastVerified: now,
    source: "visual_search",
    provider,
    externalId,
    matchType: "similar",
    matchStrength: "good",
    matchNotes: ["Google Shopping result for this item."],
    verifiedSku: false,
    sample: false,
  };
}

export function mapSerpApiResults(
  json: any,
  category: string,
  aff: AffiliateConfig = readAffiliateConfig(),
  now: string = new Date().toISOString(),
): NormalizedProduct[] {
  const list: any[] = Array.isArray(json?.shopping_results)
    ? json.shopping_results
    : [];
  return list
    .map((r) =>
      normalize(
        {
          title: r?.title,
          merchant: r?.source,
          price: r?.price,
          extractedPrice: r?.extracted_price,
          oldPrice: r?.extracted_old_price,
          image: r?.thumbnail,
          link: r?.product_link || r?.link,
          id: r?.product_id,
          delivery: r?.delivery,
        },
        "serpapi",
        category,
        aff,
        now,
      ),
    )
    .filter((p): p is NormalizedProduct => !!p);
}

export function mapSerperResults(
  json: any,
  category: string,
  aff: AffiliateConfig = readAffiliateConfig(),
  now: string = new Date().toISOString(),
): NormalizedProduct[] {
  const list: any[] = Array.isArray(json?.shopping) ? json.shopping : [];
  return list
    .map((r) =>
      normalize(
        {
          title: r?.title,
          merchant: r?.source,
          price: r?.price,
          image: r?.imageUrl,
          link: r?.link,
          id: r?.productId,
          delivery: r?.delivery,
        },
        "serper",
        category,
        aff,
        now,
      ),
    )
    .filter((p): p is NormalizedProduct => !!p);
}

async function fetchSerpApi(
  q: string,
  apiKey: string,
  f: typeof fetch,
): Promise<any> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", q);
  url.searchParams.set("gl", "us");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);
  const res = await f(url.toString(), { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Product search failed (" + res.status + ").");
  return res.json();
}

async function fetchSerper(
  q: string,
  apiKey: string,
  f: typeof fetch,
): Promise<any> {
  const res = await f("https://google.serper.dev/shopping", {
    method: "POST",
    headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ q, gl: "us", hl: "en" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error("Product search failed (" + res.status + ").");
  return res.json();
}

export interface ShopSearchResult {
  configured: boolean;
  provider: SearchProviderId | null;
  query: string;
  products: NormalizedProduct[];
  cached: boolean;
}

export async function runShopSearch(
  input: ShopSearchInput,
  opts: { env?: EnvLike; fetchImpl?: typeof fetch; now?: number } = {},
): Promise<ShopSearchResult> {
  const env = opts.env ?? (process.env as EnvLike);
  const provider = productSearchProviderId(env);
  const query = buildShopQuery(input);
  if (!provider)
    return {
      configured: false,
      provider: null,
      query,
      products: [],
      cached: false,
    };
  const now = opts.now ?? Date.now();
  const ck =
    provider + "::" + query.toLowerCase() + "::" + String(input.category || "");
  const hit = cache.get(ck);
  if (hit && now - hit.at < CACHE_TTL_MS) {
    return {
      configured: true,
      provider,
      query,
      products: hit.products,
      cached: true,
    };
  }
  const f = opts.fetchImpl ?? fetch;
  const aff = readAffiliateConfig(env);
  const category = String(input.category || "");
  let products: NormalizedProduct[];
  if (provider === "serpapi") {
    products = mapSerpApiResults(
      await fetchSerpApi(query, key(env, "SERPAPI_API_KEY"), f),
      category,
      aff,
    );
  } else {
    products = mapSerperResults(
      await fetchSerper(query, key(env, "SERPER_API_KEY"), f),
      category,
      aff,
    );
  }
  if (isArchitecturalWindow(input)) products = dropWindowFalsePositives(products);
  products = products.slice(0, 24);
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(ck, { at: now, products });
  return { configured: true, provider, query, products, cached: false };
}

export function clearShopSearchCache() {
  cache.clear();
}
