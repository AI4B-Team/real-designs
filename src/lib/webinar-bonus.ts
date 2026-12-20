import { buildShopRoomUrl, DEFAULT_SHOP_ROOM_SLUG, sanitizeRef } from "./shop-room";

/**
 * Webinar bonus: client-safe constants, return-to handling and the copy for
 * the First-Client Launch Bundle. No server code and no secrets live here.
 */

export const WEBINAR_BONUS_PATH = "/claim/webinar-bonus" as const;
export const WEBINAR_BONUS_CREDITS = 25;

/** sessionStorage key holding the page to return to after sign-in. */
export const AUTH_NEXT_STORAGE_KEY = "rd_auth_next";

/** Opens Studio on the Sketch tool, used by the homepage Sketch To Vision button. */
export const SKETCH_TOOL_PATH = "/app?tool=sketch" as const;

export type AuthNext = typeof WEBINAR_BONUS_PATH | typeof SKETCH_TOOL_PATH;

/**
 * The only return-to values sign-in accepts: the webinar bonus page and Studio
 * opened on the Sketch tool. Anything else, including other in-app paths,
 * absolute URLs and protocol-relative URLs, is dropped, so ?next= can never be
 * used as an open redirect.
 */
export function sanitizeAuthNext(input: unknown): AuthNext | undefined {
  if (input === WEBINAR_BONUS_PATH) return WEBINAR_BONUS_PATH;
  if (input === SKETCH_TOOL_PATH) return SKETCH_TOOL_PATH;
  return undefined;
}

/** Where a sign-in return-to value leads, in the shape the router navigates with. */
export function authNextTarget(
  next: AuthNext,
): { to: "/app"; search: { tool: "sketch" } } | { to: typeof WEBINAR_BONUS_PATH } {
  return next === SKETCH_TOOL_PATH
    ? { to: "/app", search: { tool: "sketch" } }
    : { to: WEBINAR_BONUS_PATH };
}

export function storeAuthNext(next: AuthNext): void {
  try {
    window.sessionStorage.setItem(AUTH_NEXT_STORAGE_KEY, next);
  } catch {
    // Storage can be blocked; the value on the link is still used.
  }
}

export function readAuthNext(): AuthNext | undefined {
  try {
    return sanitizeAuthNext(window.sessionStorage.getItem(AUTH_NEXT_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

export function clearAuthNext(): void {
  try {
    window.sessionStorage.removeItem(AUTH_NEXT_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}

/** Reads the stored return-to page and forgets it, so it is used once. */
export function takeAuthNext(): AuthNext | undefined {
  const next = readAuthNext();
  if (next) clearAuthNext();
  return next;
}

/** Short share handle for a member: the first 8 characters of their id. */
export function bonusRefFromUserId(userId: unknown): string | undefined {
  if (typeof userId !== "string") return undefined;
  return sanitizeRef(userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8));
}

/** The member's own "Shop This Room" demo link on the live site. */
export function buildBonusRoomLink(userId: unknown): string {
  return buildShopRoomUrl({ slug: DEFAULT_SHOP_ROOM_SLUG, ref: bonusRefFromUserId(userId) });
}

export function buildBonusTextMessage(link: string): string {
  return [
    "Hi [Name], I put together a quick example of what a staged room can look like for a listing.",
    "It is a before and after you can slide between, and every piece in the room is tappable so buyers can shop the look:",
    link,
    "Want me to do one for [Listing Address]? I can have it back to you within 24 hours.",
  ].join("\n");
}

export interface PlaybookStep {
  title: string;
  minutes: string;
  points: string[];
}

export const LEAD_FINDER_STEPS: PlaybookStep[] = [
  {
    title: "Zillow: Find Listings That Read As Empty Or Dated",
    minutes: "Minutes 0 To 4",
    points: [
      "Search your city or ZIP code and set the listing type to For Sale.",
      "Open More, then set Days On Zillow to the longest window offered so listings that have sat stay in the results.",
      "Still under More, type one keyword at a time into Keywords: vacant, as-is, estate, original owner, needs updating, TLC.",
      "Set Year Built to a maximum of 1995 to favor original kitchens, baths and flooring.",
      "Open each result and check the photos: bare rooms, phone photos and dark interiors are your best leads.",
    ],
  },
  {
    title: "Redfin: Find Listings That Have Sat Or Dropped In Price",
    minutes: "Minutes 4 To 8",
    points: [
      "Search the same area and open the full filter panel.",
      "Set the status to active listings only and the home type to House, Condo and Townhouse.",
      "Use the time on market filter to keep homes listed for more than 30 days.",
      "Turn on the price reduced filter to surface sellers who are already adjusting.",
      "Use the keyword filter with the same words: vacant, as-is, estate, needs updating.",
    ],
  },
  {
    title: "Build A Shortlist Of 10",
    minutes: "Minutes 8 To 10",
    points: [
      "Keep listings with empty rooms, fewer than 15 photos, or a price cut in the last 30 days.",
      "Copy the address, the listing agent name and the brokerage for each one.",
      "Stage one photo from your top three listings so every message opens with a real before and after.",
    ],
  },
];

export interface OutreachMessage {
  channel: "Email" | "DM" | "Text";
  title: string;
  body: string;
}

export function buildOutreachMessages(link: string): OutreachMessage[] {
  return [
    {
      channel: "Email",
      title: "Email To The Listing Agent",
      body: [
        "Subject: A Staged Version Of [Listing Address]",
        "",
        "Hi [Agent Name],",
        "",
        "I came across your listing at [Listing Address]. The rooms photograph empty, so I staged the living room virtually to show how it could look to buyers scrolling on their phones.",
        "",
        "Here is an example of the format, with a before and after slider and pieces buyers can shop:",
        link,
        "",
        "If it helps, I can stage the full listing and send the photos back within 24 hours. Would you like to see the living room first?",
        "",
        "[Your Name]",
        "[Your Phone]",
      ].join("\n"),
    },
    {
      channel: "DM",
      title: "Instagram Or Facebook DM",
      body: [
        "Hi [Agent Name], I saw your listing at [Listing Address] and staged one of the empty rooms virtually. Here is the format I use, with a before and after slider:",
        link,
        "Happy to send your room over if you would like to see it. No cost for the first one.",
      ].join("\n"),
    },
    {
      channel: "Text",
      title: "Text Message",
      body: [
        "Hi [Agent Name], this is [Your Name]. I staged a room from your [Listing Address] listing virtually. Example of the format:",
        link,
        "Want me to send yours?",
      ].join("\n"),
    },
  ];
}

export interface PricingTier {
  name: string;
  price: string;
  cadence: string;
  bestFor: string;
  deliverables: string[];
  featured?: boolean;
}

export const FIRST_CLIENT_PRICING: PricingTier[] = [
  {
    name: "Starter Refresh",
    price: "$297",
    cadence: "Per Listing",
    bestFor: "One or two key rooms on a listing that needs a quick lift.",
    deliverables: [
      "Up to 3 staged photos",
      "1 design style, matched to the home",
      "Before and after pair for each photo",
      "1 round of revisions",
      "Delivered within 48 hours",
    ],
  },
  {
    name: "Full Listing Showcase",
    price: "$497",
    cadence: "Per Listing",
    bestFor: "A vacant or dated listing that needs the whole story told.",
    featured: true,
    deliverables: [
      "Up to 8 staged photos across the home",
      "Shareable Shop This Room link for the hero room",
      "Before and after client presentation",
      "1 short room video for social posts",
      "2 rounds of revisions",
      "Delivered within 48 hours",
    ],
  },
  {
    name: "Agency Monthly Retainer",
    price: "$997",
    cadence: "Per Month",
    bestFor: "An agent or team that lists several homes every month.",
    deliverables: [
      "Up to 4 listings each month",
      "Up to 8 staged photos per listing",
      "Shop This Room link and presentation for each listing",
      "Priority 24 hour turnaround",
      "One monthly planning call",
    ],
  },
];
