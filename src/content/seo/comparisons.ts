/**
 * Competitor comparison pages served at /compare/:slug.
 *
 * Every statement about a competitor comes from the pages in its `sources`
 * list, read on the `checked` date: the company's own pages, plus one dated
 * third-party reading of Interior AI's prices. A row we could not confirm says so instead of guessing.
 */
import type { Faq, PhotoKey } from "@/content/seo/types";

export type ComparisonRow = {
  /** Row label, Title Case. */
  feature: string;
  us: string;
  them: string;
};

export type ComparisonPage = {
  slug: string;
  competitor: string;
  competitorUrl: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  lede: string;
  /** Answers "how do they differ" in the first paragraph. */
  intro: string[];
  beforePhoto: PhotoKey;
  afterPhoto: PhotoKey;
  beforeCaption: string;
  afterCaption: string;
  rows: ComparisonRow[];
  /** Where REAL DESIGNS does more. Exactly three. */
  advantages: { title: string; text: string }[];
  /** Where the competitor may suit the reader better. */
  theirStrengths: string[];
  faqs: Faq[];
  /** Month the competitor's public pages were read. */
  checked: string;
  sources: { label: string; href: string }[];
};

const NOT_DESCRIBED = "Not described on the pages we reviewed";

export const COMPARISON_PAGES: ComparisonPage[] = [
  {
    slug: "reimaginehome",
    competitor: "REimagineHome",
    competitorUrl: "https://www.reimaginehome.ai",
    metaTitle: "REAL DESIGNS Vs. REimagineHome | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and REimagineHome: redesign and staging tools, shoppable products, property workspaces, presentations and how each one is sold.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. REimagineHome",
    lede: "Both turn a property photo into a redesigned or staged image. They differ in how the work is organized and how you pay for it.",
    intro: [
      "REimagineHome and REAL DESIGNS cover much of the same ground: virtual staging, interior redesign, landscaping, decluttering and sky changes from a single photo. REimagineHome is built around a chat-style design flow on its Pro plan and above. REAL DESIGNS is built around the property: rooms, designs, presentations and videos are grouped by address so a whole listing or renovation stays together.",
      "The table below lists what each product publishes about itself. Where REimagineHome's public pages did not mention something, we say so rather than assume.",
    ],
    beforePhoto: "before",
    afterPhoto: "after",
    beforeCaption: "Original living room photo, as uploaded.",
    afterCaption: "The same room redesigned in REAL DESIGNS, walls and windows unchanged.",
    rows: [
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "5 free designs for new users",
      },
      {
        feature: "How It Is Sold",
        us: "Starter, Pro and Studio monthly plans, plus one-time credit top-ups and project packs",
        them: "Essential, Pro, Advanced and Agency monthly plans with 30 to 900 credits a month",
      },
      {
        feature: "Interior Redesign & Virtual Staging",
        us: "Yes",
        them: "Yes",
      },
      {
        feature: "Exterior & Landscape",
        us: "Yes",
        them: "Yes, including gardens, patios and yards",
      },
      {
        feature: "Declutter Or Empty A Room",
        us: "Yes",
        them: "Yes",
      },
      {
        feature: "Sky Swap",
        us: "Yes",
        them: "Yes, with day to dusk",
      },
      {
        feature: "Shoppable Products",
        us: "Shop the Design pins match furniture in the image to retailer product links",
        them: "Real Products discovery on Pro and above; not on Essential",
      },
      {
        feature: "Batch Listing Staging",
        us: "On Pro and Studio",
        them: "Listing batch processing on Pro and above",
      },
      {
        feature: "Property Workspaces & Design DNA",
        us: "Rooms, designs, presentations and videos grouped by property, with one shared material and color direction",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Client Presentation Link",
        us: "Shareable before-and-after presentation on paid plans",
        them: "Before/after comparison and shareable images",
      },
      {
        feature: "Staging Disclosure Label",
        us: "Visible label on staged exports",
        them: NOT_DESCRIBED,
      },
    ],
    advantages: [
      {
        title: "Organized By Property",
        text: "Every photo, version, presentation and video sits under the property it belongs to, and Design DNA keeps flooring, trim and paint consistent from room to room.",
      },
      {
        title: "Pay Once When You Need To",
        text: "Alongside monthly plans there are one-time credit top-ups and project packs, so a single listing does not have to become a subscription.",
      },
      {
        title: "A Link Clients Can Open",
        text: "A before-and-after presentation goes out as one link, with the staging disclosure label already on the exported images.",
      },
    ],
    theirStrengths: [
      "You prefer to design by chatting: REimagineHome's Pro plan and above use a conversational flow with step-by-step edits.",
      "You want to guide a result with reference photos, which REimagineHome lists on Pro and above.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS A REimagineHome Alternative?",
        a: "Yes. Both redesign and virtually stage rooms, exteriors and yards from a photo. REAL DESIGNS adds property-level workspaces, Design DNA and shareable client presentations.",
      },
      {
        q: "Do Both Tools Offer Shoppable Products?",
        a: "Yes. REAL DESIGNS has Shop the Design pins that link furniture in the image to retailer products. REimagineHome lists Real Products discovery on its Pro plan and above.",
      },
      {
        q: "Can I Try Either One For Free?",
        a: "REAL DESIGNS has a Free plan with 5 designs a day. REimagineHome gives new users 5 free designs.",
      },
      {
        q: "Can I Pay Once Instead Of Subscribing?",
        a: "REAL DESIGNS sells one-time credit top-ups and project packs alongside its monthly plans. REimagineHome's pricing page lists monthly plans.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "REimagineHome Pricing", href: "https://www.reimaginehome.ai/pricing" },
      { label: "REimagineHome FAQs", href: "https://www.reimaginehome.ai/faqs" },
    ],
  },
  {
    slug: "virtual-staging-ai",
    competitor: "Virtual Staging AI",
    competitorUrl: "https://www.virtualstagingai.app",
    metaTitle: "REAL DESIGNS Vs. Virtual Staging AI | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and Virtual Staging AI: staging, redesign, exteriors, shoppable products, presentations, video and pricing models.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. Virtual Staging AI",
    lede: "Virtual Staging AI does one job: furnish listing photos. REAL DESIGNS stages too, and also covers redesign, exteriors, yards, presentations and video for the whole property.",
    intro: [
      "Virtual Staging AI is a focused tool. You upload a listing photo, it removes or adds furniture, and you pay for a set number of photos each month with unlimited renders of each one. If staging a few vacant rooms is the whole job, that is a simple way to buy it.",
      "REAL DESIGNS treats staging as one step in a larger property workflow: restyle the interior, redesign the exterior and yard, match furniture to retailer products, then send the result as a presentation or a video walkthrough.",
    ],
    beforePhoto: "wfOriginal",
    afterPhoto: "wfDesigned",
    beforeCaption: "Original room photo, as uploaded.",
    afterCaption: "The same room furnished and styled in REAL DESIGNS.",
    rows: [
      {
        feature: "Main Focus",
        us: "Property visualization workspace: redesign, staging, products, presentations and video",
        them: "One-click virtual staging for listing photos",
      },
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "Free upload without sign up or card",
      },
      {
        feature: "How Usage Is Counted",
        us: "Credits: 1 credit per design, restyle, staging or declutter",
        them: "Photos a month, 6 to 150, with unlimited renders of each photo",
      },
      {
        feature: "Entry Price",
        us: "Free plan, then monthly plans or one-time top-ups and project packs",
        them: "From $16 a month billed yearly for 6 photos",
      },
      {
        feature: "Virtual Staging",
        us: "Yes",
        them: "Yes, with 50+ design styles",
      },
      {
        feature: "Furniture Removal",
        us: "Yes, with Declutter",
        them: "Yes, included on every plan",
      },
      {
        feature: "Exterior & Landscape Redesign",
        us: "Yes",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Shoppable Products",
        us: "Shop the Design pins match furniture in the image to retailer product links",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Client Presentation Link",
        us: "Shareable before-and-after presentation on paid plans",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Video Walkthroughs",
        us: "On Studio",
        them: NOT_DESCRIBED,
      },
      {
        feature: "API Access",
        us: "Not available",
        them: "On Enterprise",
      },
    ],
    advantages: [
      {
        title: "More Than Staging",
        text: "The same photo can be restyled, decluttered, given new materials or a new sky, and the exterior and yard can be redesigned alongside the rooms.",
      },
      {
        title: "From Image To Shopping List",
        text: "Shop the Design pins the furniture in a finished image and links each piece to matching retailer products.",
      },
      {
        title: "Ready To Send",
        text: "Designs go out as a before-and-after presentation link, and Studio adds video walkthroughs for listings and social.",
      },
    ],
    theirStrengths: [
      "You only need a few listing photos staged each month and want unlimited re-renders of each photo for a flat price.",
      "You need API access, which Virtual Staging AI lists on its Enterprise plan and REAL DESIGNS does not offer.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS A Virtual Staging AI Alternative?",
        a: "Yes for staging, and it goes further. REAL DESIGNS virtually stages and declutters listing photos, and also redesigns interiors, exteriors and yards, links furniture to retailer products and builds client presentations.",
      },
      {
        q: "How Is Pricing Different?",
        a: "Virtual Staging AI sells a number of photos a month, from 6 to 150, with unlimited renders of each photo. REAL DESIGNS uses credits, where one design, restyle or staging costs 1 credit, and also sells one-time top-ups and project packs.",
      },
      {
        q: "Does REAL DESIGNS Label Virtually Staged Photos?",
        a: "Yes. Staged exports can carry a visible disclosure label so agents and sellers can follow their MLS and state rules.",
      },
      {
        q: "Does REAL DESIGNS Have An API?",
        a: "No. Virtual Staging AI lists API access on its Enterprise plan. REAL DESIGNS does not offer an API today.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "Virtual Staging AI Pricing", href: "https://www.virtualstagingai.app/prices" },
      { label: "Virtual Staging AI Home Page", href: "https://www.virtualstagingai.app/" },
    ],
  },
  {
    slug: "interior-ai",
    competitor: "Interior AI",
    competitorUrl: "https://interiorai.com",
    metaTitle: "REAL DESIGNS Vs. Interior AI | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and Interior AI: redesign, staging, structure preservation, property consistency, presentations, shoppable products and plans.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. Interior AI",
    lede: "Both restyle a room from a photo. Interior AI is a high-volume render generator; REAL DESIGNS is a property workspace built for client and listing work.",
    intro: [
      "Interior AI redesigns interiors, exteriors and gardens from a photo, turns sketches into renders, stages empty rooms and makes 3D flythrough videos. Its plans are sized for volume, from 1,000 to 25,000 designs a month.",
      "REAL DESIGNS covers the same core jobs and adds what a property project needs around them: Reality Lock to keep walls, windows and rooflines in place, Design DNA so every room in a home shares one direction, product links for the furniture, and a presentation link for the client.",
    ],
    beforePhoto: "kitchenBefore",
    afterPhoto: "kitchenAfter",
    beforeCaption: "Original kitchen photo, as uploaded.",
    afterCaption: "The same kitchen redesigned in REAL DESIGNS, layout and windows unchanged.",
    rows: [
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "No free plan listed",
      },
      {
        feature: "How It Is Sold",
        us: "Starter, Pro and Studio monthly plans, plus one-time credit top-ups and project packs",
        them: "Pro, Premium and Ultra plans, from $49 a month for 1,000 designs",
      },
      {
        feature: "Interior Redesign",
        us: "Yes",
        them: "Yes",
      },
      {
        feature: "Exterior & Garden",
        us: "Yes",
        them: "Yes",
      },
      {
        feature: "Virtual Staging",
        us: "Yes, with a visible disclosure label",
        them: "Yes",
      },
      {
        feature: "Sketch To Render",
        us: "Yes",
        them: "Yes, including SketchUp files",
      },
      {
        feature: "Keeping The Room's Structure",
        us: "Reality Lock preserves walls, windows, doors and rooflines",
        them: "A 3D Vision mode that tries to maintain the current room",
      },
      {
        feature: "Video",
        us: "Video walkthroughs on Studio",
        them: "3D flythrough videos",
      },
      {
        feature: "Property Workspaces & Design DNA",
        us: "Rooms, designs, presentations and videos grouped by property, with one shared material and color direction",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Shoppable Products",
        us: "Shop the Design pins match furniture in the image to retailer product links",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Client Presentation Link",
        us: "Shareable before-and-after presentation on paid plans",
        them: NOT_DESCRIBED,
      },
    ],
    advantages: [
      {
        title: "One Home, One Direction",
        text: "Design DNA carries the same flooring, trim, paint and furniture direction across every room of a property instead of treating each render on its own.",
      },
      {
        title: "Built For Client Work",
        text: "Designs are grouped by property and go out as a before-and-after presentation link the client can open.",
      },
      {
        title: "From Image To Shopping List",
        text: "Shop the Design pins the furniture in a finished image and links each piece to matching retailer products.",
      },
    ],
    theirStrengths: [
      "You need very high volume: Interior AI's plans run from 1,000 to 25,000 designs a month.",
      "You want a wide range of novelty styles to explore ideas quickly rather than deliver a property project.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS An Interior AI Alternative?",
        a: "Yes. Both redesign rooms, exteriors and gardens from a photo and offer virtual staging. REAL DESIGNS adds property workspaces, Design DNA, shoppable product links and client presentations.",
      },
      {
        q: "Can I Try Either One For Free?",
        a: "REAL DESIGNS has a Free plan with 5 designs a day. Interior AI did not list a free plan when we checked in December 2026.",
      },
      {
        q: "Do Both Keep The Room's Layout?",
        a: "REAL DESIGNS uses Reality Lock to preserve walls, windows, doors and rooflines. Interior AI describes a 3D Vision mode that tries to maintain the current room while changing its style.",
      },
      {
        q: "Do Both Make Videos?",
        a: "Yes. REAL DESIGNS includes video walkthroughs on its Studio plan. Interior AI lists 3D flythrough videos.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "Interior AI Home Page", href: "https://interiorai.com/" },
      { label: "Interior AI FAQ", href: "https://interiorai.com/faq" },
      {
        label: "Interior AI Pricing As Read By Archome AI",
        href: "https://archome.ai/prices/interior-ai",
      },
    ],
  },
];

export const COMPARISON_BY_SLUG: Record<string, ComparisonPage> = Object.fromEntries(
  COMPARISON_PAGES.map((p) => [p.slug, p]),
);

export const COMPARISON_PATHS: string[] = COMPARISON_PAGES.map((p) => `/compare/${p.slug}`);

export function getComparisonPage(slug: string): ComparisonPage | undefined {
  return Object.hasOwn(COMPARISON_BY_SLUG, slug) ? COMPARISON_BY_SLUG[slug] : undefined;
}
