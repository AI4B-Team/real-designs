/**
 * Search-param cleanup shared by the order confirmation pages.
 *
 * The router writes string values that look like numbers with JSON quotes
 * (bump="0" becomes bump=%220%22), so the on/off flags are kept as numbers and
 * any quotes that arrive on an old link are stripped.
 */

export type CheckoutFlag = 0 | 1;

export function stripQuotes(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/^(?:"|'|%22|%27)+|(?:"|'|%22|%27)+$/gi, "");
}

export function checkoutFlag(value: unknown): CheckoutFlag {
  return stripQuotes(value) === "1" ? 1 : 0;
}
