/**
 * Affiliate link wrapping (server-side only).
 *
 * Reads affiliate ids from the server environment and rewrites outbound
 * retailer URLs so REAL DESIGNS can earn a commission. When nothing is
 * configured the original URL is returned unchanged, so links always work.
 *
 * Supported settings (any combination):
 * - AMAZON_AFFILIATE_TAG: Amazon Associates tracking id, applied to Amazon links.
 * - SKIMLINKS_PUBLISHER_ID: wraps non-Amazon links via go.skimresources.com.
 * - SOVRN_API_KEY: wraps non-Amazon links via redirect.viglink.com (Sovrn Commerce).
 * - AFFILIATE_LINK_TEMPLATE: custom fallback containing {url} (encoded) or {url_raw}.
 */

export interface AffiliateConfig {
  amazonTag?: string | undefined;
  skimlinksId?: string | undefined;
  sovrnKey?: string | undefined;
  template?: string | undefined;
}

type EnvLike = Record<string, string | undefined>;

function clean(v: string | undefined): string | undefined {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s : undefined;
}

export function readAffiliateConfig(
  env: EnvLike = process.env as EnvLike,
): AffiliateConfig {
  return {
    amazonTag: clean(env["AMAZON_AFFILIATE_TAG"]),
    skimlinksId: clean(env["SKIMLINKS_PUBLISHER_ID"]),
    sovrnKey: clean(env["SOVRN_API_KEY"]),
    template: clean(env["AFFILIATE_LINK_TEMPLATE"]),
  };
}

export function isAffiliateConfigured(
  cfg: AffiliateConfig = readAffiliateConfig(),
): boolean {
  return !!(cfg.amazonTag || cfg.skimlinksId || cfg.sovrnKey || cfg.template);
}

const AMAZON_HOST =
  /(^|\.)amazon\.(com|ca|co\.uk|de|fr|it|es|co\.jp|in|com\.mx|com\.au|com\.br|nl|se|pl|sg|ae|sa)$|(^|\.)amzn\.(to|eu)$/i;

const WRAPPER_HOSTS = new Set([
  "go.skimresources.com",
  "go.skimlinks.com",
  "redirect.viglink.com",
]);

export function isAmazonUrl(url: URL): boolean {
  return AMAZON_HOST.test(url.hostname);
}

function parseHttp(raw: string): URL | null {
  try {
    const u = new URL(String(raw || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

/** True when the URL already carries one of our affiliate wrappers or tags. */
export function isAlreadyWrapped(
  raw: string,
  cfg: AffiliateConfig = readAffiliateConfig(),
): boolean {
  const u = parseHttp(raw);
  if (!u) return false;
  if (WRAPPER_HOSTS.has(u.hostname.toLowerCase())) return true;
  if (
    isAmazonUrl(u) &&
    cfg.amazonTag &&
    u.searchParams.get("tag") === cfg.amazonTag
  )
    return true;
  return false;
}

/**
 * Returns the affiliate version of a retailer URL, or the original URL when no
 * affiliate program applies. Never throws and never changes non-http(s) input.
 */
export function wrapAffiliateUrl(
  rawUrl: string,
  cfg: AffiliateConfig = readAffiliateConfig(),
): string {
  const raw = String(rawUrl || "");
  const u = parseHttp(raw);
  if (!u) return raw;
  if (WRAPPER_HOSTS.has(u.hostname.toLowerCase())) return raw;

  if (isAmazonUrl(u)) {
    if (!cfg.amazonTag) return raw;
    if (u.searchParams.get("tag") === cfg.amazonTag) return raw;
    u.searchParams.set("tag", cfg.amazonTag);
    return u.toString();
  }

  const target = u.toString();
  if (cfg.skimlinksId) {
    return (
      "https://go.skimresources.com/?id=" +
      encodeURIComponent(cfg.skimlinksId) +
      "&url=" +
      encodeURIComponent(target)
    );
  }
  if (cfg.sovrnKey) {
    return (
      "https://redirect.viglink.com/?key=" +
      encodeURIComponent(cfg.sovrnKey) +
      "&u=" +
      encodeURIComponent(target)
    );
  }
  if (
    cfg.template &&
    (cfg.template.includes("{url}") || cfg.template.includes("{url_raw}"))
  ) {
    const out = cfg.template
      .split("{url}")
      .join(encodeURIComponent(target))
      .split("{url_raw}")
      .join(target);
    return parseHttp(out) ? out : raw;
  }
  return raw;
}

/** Adds affiliateUrl to a product when wrapping changes its link. */
export function withAffiliate<
  T extends { productUrl?: string; affiliateUrl?: string | undefined },
>(p: T, cfg: AffiliateConfig = readAffiliateConfig()): T & { affiliateUrl?: string | undefined } {
  const base = p.productUrl || "";
  if (!base) return p;
  const wrapped = wrapAffiliateUrl(base, cfg);
  if (wrapped && wrapped !== base) return { ...p, affiliateUrl: wrapped };
  return p;
}
