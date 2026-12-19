/**
 * Client helper that swaps outbound retailer links for their affiliate
 * versions. The affiliate ids live only on the server; this asks the server
 * to wrap the URLs and updates the anchors in place. Links keep working
 * unchanged when no affiliate program is configured or the call fails.
 */

const wrapped = new Map<string, string>();
let affiliateOff = false;

const SELECTOR = 'a[href^="http"]';

function isOutboundRetailerLink(a: HTMLAnchorElement): boolean {
  const rel = a.getAttribute("rel") || "";
  if (!/sponsored|nofollow/.test(rel)) return false;
  try {
    const u = new URL(a.href);
    return u.origin !== window.location.origin;
  } catch {
    return false;
  }
}

export async function decorateAffiliateLinks(
  root?: ParentNode | null,
): Promise<void> {
  if (affiliateOff || typeof document === "undefined") return;
  const scope: ParentNode = root || document;
  const anchors = Array.from(
    scope.querySelectorAll<HTMLAnchorElement>(SELECTOR),
  ).filter(isOutboundRetailerLink);
  if (!anchors.length) return;

  const pending = new Set<string>();
  for (const a of anchors) {
    const href = a.getAttribute("href") || "";
    if (wrapped.has(href)) a.setAttribute("href", wrapped.get(href)!);
    else if (!a.hasAttribute("data-aff-checked")) pending.add(href);
  }
  if (!pending.size) return;

  try {
    const { wrapAffiliateLinks } =
      await import("@/lib/product-search.functions");
    const res = await wrapAffiliateLinks({
      data: { urls: Array.from(pending).slice(0, 100) },
    });
    const map = res?.urls || {};
    if (!Object.keys(map).length) {
      // Nothing configured (or nothing wrappable): stop asking for these links.
      for (const a of anchors) a.setAttribute("data-aff-checked", "1");
      return;
    }
    for (const [from, to] of Object.entries(map)) wrapped.set(from, to);
    for (const a of anchors) {
      const href = a.getAttribute("href") || "";
      a.setAttribute("data-aff-checked", "1");
      if (wrapped.has(href)) a.setAttribute("href", wrapped.get(href)!);
    }
  } catch {
    affiliateOff = true;
  }
}

let watching = false;

/** Re-runs decoration whenever product links are re-rendered anywhere in the app. */
export function watchAffiliateLinks(): void {
  if (
    watching ||
    typeof document === "undefined" ||
    typeof MutationObserver === "undefined"
  )
    return;
  watching = true;
  let timer: number | undefined;
  const obs = new MutationObserver(() => {
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      decorateAffiliateLinks(document).catch(() => {});
    }, 250);
  });
  obs.observe(document.body, { childList: true, subtree: true });
  decorateAffiliateLinks(document).catch(() => {});
}
