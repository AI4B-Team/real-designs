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
  {
    slug: "homedesigns-ai",
    competitor: "HomeDesigns AI",
    competitorUrl: "https://homedesigns.ai",
    metaTitle: "REAL DESIGNS Vs. HomeDesigns AI | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and HomeDesigns AI: redesign, virtual staging, structure preservation, video, 3D floor plans, proposals and pricing.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. HomeDesigns AI",
    lede: "Both redesign interiors and exteriors and virtually stage rooms. REAL DESIGNS extends the work into property workspaces, shoppable products, client proposals and presentations.",
    intro: [
      "Best For: HomeDesigns AI suits users who want AI redesign and virtual staging with StructureLock, plus video walkthroughs and 3D floor plans on its Expert plan. REAL DESIGNS is best for property professionals who want those visual assets connected to property workspaces, retailer product links, client approvals and shareable presentations.",
      "HomeDesigns AI publishes Standard, Pro and Expert plans with different monthly credit allowances. REAL DESIGNS organizes rooms, designs, products, proposals and presentations around each property, with monthly plans and one-time purchase options.",
    ],
    beforePhoto: "before",
    afterPhoto: "after",
    beforeCaption: "Original living room photo, as uploaded.",
    afterCaption: "The same room redesigned in REAL DESIGNS, walls and windows unchanged.",
    rows: [
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "7-day trial",
      },
      {
        feature: "Paid Plans",
        us: "Monthly and annual plans, plus one-time credit top-ups and project packs",
        them: "Standard $22/mo, Pro $29/mo and Expert $37/mo, with annual billing discounts",
      },
      {
        feature: "Monthly Plan Credits",
        us: "Credits vary by plan and can be supplemented with one-time bundles",
        them: "100 on Standard, 1,000 on Pro and 2,000 on Expert",
      },
      {
        feature: "Interior & Exterior Redesign",
        us: "Yes, including landscape design",
        them: "Yes",
      },
      {
        feature: "Structure Preservation",
        us: "Reality Lock preserves walls, windows, doors and rooflines",
        them: "StructureLock",
      },
      {
        feature: "Virtual Staging",
        us: "Yes, with visible MLS disclosure labels",
        them: "Yes",
      },
      {
        feature: "Video Walkthroughs",
        us: "Marketing videos and motion clips",
        them: "Available on Expert",
      },
      {
        feature: "3D Floor Plans",
        us: "2D-to-3D floor plan conversion",
        them: "Available on Expert",
      },
      {
        feature: "Shoppable Products",
        us: "Shop The Design pins link furniture to matching retailer products",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Scope, Budget & Client Approval",
        us: "Visual Scope Of Work And Budget Proposal with client approval",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Commercial License",
        us: "Included on paid plans and project packs",
        them: "Included on paid plans",
      },
    ],
    advantages: [
      {
        title: "From Design To Client Approval",
        text: "A design can become a visual scope and budget proposal, a client presentation and an approved scope without leaving the property workflow.",
      },
      {
        title: "Shop The Finished Room",
        text: "Shop The Design connects furniture in the finished image to matching retailer products and a public shoppable room page.",
      },
      {
        title: "One Property Workspace",
        text: "Rooms, exterior designs, selected products, proposals, presentations and videos stay organized by property with a shared Design DNA direction.",
      },
    ],
    theirStrengths: [
      "You want a 7-day trial and a published entry paid plan with 100 monthly credits.",
      "You want video walkthroughs and 3D floor plans included together on the Expert plan.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS A HomeDesigns AI Alternative?",
        a: "Yes. Both offer AI interior and exterior redesign and virtual staging. REAL DESIGNS adds property workspaces, shoppable product links, visual scope and budget proposals, client approvals and presentations.",
      },
      {
        q: "Do Both Tools Preserve The Room Structure?",
        a: "Yes. REAL DESIGNS calls its architectural preservation feature Reality Lock. HomeDesigns AI publishes a feature called StructureLock.",
      },
      {
        q: "How Does HomeDesigns AI Pricing Work?",
        a: "Its published monthly prices are Standard at $22 with 100 credits, Pro at $29 with 1,000 credits and Expert at $37 with 2,000 credits. It also lists a 7-day trial and annual billing discounts.",
      },
      {
        q: "Do Both Tools Offer Video And 3D Floor Plans?",
        a: "Yes. HomeDesigns AI lists video walkthroughs and 3D floor plans on Expert. REAL DESIGNS offers marketing videos, motion clips and 2D-to-3D floor plan conversion.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "HomeDesigns AI Realtor Page", href: "https://homedesigns.ai/realtor" },
      { label: "HomeDesigns AI Features", href: "https://homedesigns.ai/ai-features" },
    ],
  },
  {
    slug: "collov-ai",
    competitor: "Collov AI",
    competitorUrl: "https://collov.ai",
    metaTitle: "REAL DESIGNS Vs. Collov AI | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and Collov AI: virtual staging, listing edits, regeneration, commercial rights, property workflows and yearly pricing.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. Collov AI",
    lede: "Both support virtual staging and listing photo edits. Collov AI publishes yearly billed plans, while REAL DESIGNS connects staging to a broader property and client workflow.",
    intro: [
      "Best For: Collov AI suits agents who want virtual staging and listing photo tools with yearly billing, unlimited regeneration and a one-click disclaimer. REAL DESIGNS is best for users who also need property workspaces, Design DNA, shoppable rooms, visual scope and budget proposals, client approvals and presentations.",
      "Collov AI lists Standard, Advanced, Premium and Enterprise plans billed yearly. Its Advanced plan adds exterior edits, AI chat editing and 3D staging. REAL DESIGNS combines interior, exterior and landscape work with product sourcing and client deliverables.",
    ],
    beforePhoto: "before",
    afterPhoto: "after",
    beforeCaption: "Original living room photo, as uploaded.",
    afterCaption: "The same room redesigned in REAL DESIGNS, walls and windows unchanged.",
    rows: [
      {
        feature: "How It Is Sold",
        us: "Monthly and annual plans, plus one-time credit top-ups and project packs",
        them: "Plans billed yearly",
      },
      {
        feature: "Published Plan Prices",
        us: "Free, Starter, Pro and Studio plans",
        them: "Standard $19/mo, Advanced $49/mo, Premium $79/mo and Enterprise $127/mo",
      },
      {
        feature: "Plan Credits",
        us: "Credits vary by plan and can be supplemented with one-time bundles",
        them: "60 on Standard, 150 on Advanced and 263 on Premium",
      },
      {
        feature: "Virtual Staging",
        us: "Yes, with visible MLS disclosure labels",
        them: "Yes, with a one-click disclaimer",
      },
      {
        feature: "Furniture Removal",
        us: "Yes, with Declutter",
        them: "Included on Standard",
      },
      {
        feature: "Regeneration",
        us: "Designs can be regenerated with credits",
        them: "Unlimited regeneration on Standard",
      },
      {
        feature: "Exterior Listing Edits",
        us: "Pool, lawn, sky, season and twilight tools",
        them: "Twilight, lawn, pool and season edits on Advanced",
      },
      {
        feature: "AI Chat Editing",
        us: "Guided design tools and reusable Design DNA",
        them: "Available on Advanced",
      },
      {
        feature: "3D Staging",
        us: "3D angles and 2D-to-3D floor plan conversion",
        them: "Available on Advanced",
      },
      {
        feature: "Commercial License",
        us: "Included on paid plans and project packs",
        them: "Included on Standard",
      },
      {
        feature: "Shoppable Products",
        us: "Shop The Design pins link furniture to matching retailer products",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Scope, Budget & Client Approval",
        us: "Visual Scope Of Work And Budget Proposal with client approval",
        them: NOT_DESCRIBED,
      },
    ],
    advantages: [
      {
        title: "A Complete Property Workflow",
        text: "REAL DESIGNS keeps interior, exterior and landscape designs together with products, proposals, presentations and videos for each property.",
      },
      {
        title: "From Image To Product Links",
        text: "Shop The Design turns furniture in a redesigned image into clickable retailer product links and a public shoppable room page.",
      },
      {
        title: "Scope And Approval Built In",
        text: "A visual scope and budget proposal can include product and labor lines, room thumbnails and client approval in one shared link.",
      },
    ],
    theirStrengths: [
      "You want unlimited regeneration, furniture removal, a commercial license and a one-click disclaimer on the entry yearly billed plan.",
      "You prefer editing through AI chat, which Collov AI lists on its Advanced plan.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS A Collov AI Alternative?",
        a: "Yes. Both provide virtual staging and listing photo tools. REAL DESIGNS also includes property workspaces, Design DNA, shoppable product links, client proposals, approvals and presentations.",
      },
      {
        q: "How Does Collov AI Pricing Work?",
        a: "Its published plans are billed yearly: Standard at $19 per month with 60 credits, Advanced at $49 with 150 credits, Premium at $79 with 263 credits and Enterprise at $127 per month.",
      },
      {
        q: "Do Both Tools Edit Exteriors?",
        a: "Yes. Collov AI lists twilight, lawn, pool and season edits on Advanced. REAL DESIGNS offers pool, lawn, sky, season and twilight exterior tools.",
      },
      {
        q: "Do Both Support Staging Disclosures?",
        a: "Yes. Collov AI lists a one-click disclaimer on Standard. REAL DESIGNS supports visible virtual staging disclosure labels for MLS and state requirements.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "Collov AI Home", href: "https://collov.ai/" },
      { label: "Collov AI Pricing", href: "https://collov.ai/pricing" },
    ],
  },
  {
    slug: "boxbrownie",
    competitor: "BoxBrownie",
    competitorUrl: "https://www.boxbrownie.com",
    metaTitle: "REAL DESIGNS Vs. BoxBrownie | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and BoxBrownie: AI design versus human editing, virtual staging prices, revisions, turnaround and client workflows.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. BoxBrownie",
    lede: "BoxBrownie provides human-edited real estate photos and virtual staging on a pay-as-you-go basis. REAL DESIGNS provides an AI property workspace for design, sourcing and client delivery.",
    intro: [
      "Best For: BoxBrownie suits users who want human-edited virtual staging with pay-as-you-go pricing, a 48-hour turnaround and unlimited revisions within 2 months. REAL DESIGNS is best for users who want to create and iterate designs themselves, then add product links, proposals, client approvals, presentations and videos.",
      "BoxBrownie publishes virtual staging at $30 per image and 360 staging at $60, with 9 furniture styles and a free trial image. It also lists image enhancement at $2 and day-to-dusk editing at $5. REAL DESIGNS uses plans and credits for its AI design workflow.",
    ],
    beforePhoto: "before",
    afterPhoto: "after",
    beforeCaption: "Original living room photo, as uploaded.",
    afterCaption: "The same room redesigned in REAL DESIGNS, walls and windows unchanged.",
    rows: [
      {
        feature: "Service Model",
        us: "Self-serve AI design and editing tools",
        them: "Human-edited real estate photo editing and virtual staging",
      },
      {
        feature: "How It Is Sold",
        us: "Monthly and annual plans, plus one-time credit top-ups and project packs",
        them: "Pay-as-you-go with no subscription",
      },
      {
        feature: "Virtual Staging Price",
        us: "Uses plan credits or one-time purchase options",
        them: "$30 per image, or $60 for 360 staging",
      },
      {
        feature: "Turnaround",
        us: "AI-generated inside the design workspace",
        them: "48-hour turnaround",
      },
      {
        feature: "Revisions",
        us: "Regenerate and compare design versions with credits",
        them: "Unlimited revisions within 2 months",
      },
      {
        feature: "Furniture Styles",
        us: "Multiple interior design styles and intensities",
        them: "9 furniture styles",
      },
      {
        feature: "Day To Dusk",
        us: "Sky, season and twilight exterior tools",
        them: "$5 per image",
      },
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "Free trial image",
      },
      {
        feature: "Shoppable Products",
        us: "Shop The Design pins link furniture to matching retailer products",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Scope, Budget & Client Approval",
        us: "Visual Scope Of Work And Budget Proposal with client approval",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Property Workspace",
        us: "Rooms, designs, products, proposals, presentations and videos grouped by property",
        them: NOT_DESCRIBED,
      },
    ],
    advantages: [
      {
        title: "Create And Iterate Directly",
        text: "You can explore interior, exterior and landscape directions in the same workspace instead of submitting each image for external editing.",
      },
      {
        title: "Connect Design To Products",
        text: "Shop The Design matches furniture in the image to retailer products and publishes a clickable room page for clients and buyers.",
      },
      {
        title: "Deliver The Whole Proposal",
        text: "The finished work can include a visual scope, product and labor budget lines, client approval, a presentation and marketing video clips.",
      },
    ],
    theirStrengths: [
      "You want a human editor rather than directing an AI tool yourself.",
      "You prefer pay-as-you-go staging with a 48-hour turnaround and unlimited revisions within 2 months.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS A BoxBrownie Alternative?",
        a: "Yes for virtual staging and real estate image workflows. BoxBrownie uses human editors, while REAL DESIGNS provides self-serve AI tools plus property workspaces, product sourcing, proposals, approvals and presentations.",
      },
      {
        q: "How Much Does BoxBrownie Virtual Staging Cost?",
        a: "BoxBrownie publishes virtual staging at $30 per image and 360 staging at $60. It offers pay-as-you-go ordering with no subscription and a free trial image.",
      },
      {
        q: "Does BoxBrownie Use Human Editors?",
        a: "Yes. BoxBrownie describes its real estate photo editing and virtual staging as human-edited services. REAL DESIGNS uses AI design tools that users direct themselves.",
      },
      {
        q: "What Is The BoxBrownie Turnaround And Revision Policy?",
        a: "BoxBrownie publishes a 48-hour turnaround and unlimited revisions within 2 months for virtual staging.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "BoxBrownie Pricing", href: "https://www.boxbrownie.com/pricing" },
      {
        label: "BoxBrownie Virtual Staging",
        href: "https://www.boxbrownie.com/services/virtual-staging",
      },
    ],
  },
  {
    slug: "apply-design",
    competitor: "Apply Design",
    competitorUrl: "https://www.applydesign.io",
    metaTitle: "REAL DESIGNS Vs. Apply Design | Feature Comparison",
    metaDescription:
      "A factual comparison of REAL DESIGNS and Apply Design: DIY and automatic staging, Apply Coins, revisions, multi-angle consistency and property workflows.",
    eyebrow: "Compare",
    h1: "REAL DESIGNS Vs. Apply Design",
    lede: "Both support virtual staging. Apply Design combines AI and DIY drag-and-drop staging, while REAL DESIGNS connects AI design to property workspaces, sourcing and client delivery.",
    intro: [
      "Best For: Apply Design suits users who want DIY drag-and-drop control or one-click automatic staging with multi-angle consistency and unlimited revisions. REAL DESIGNS is best for users who want interior, exterior and landscape redesign connected to shoppable products, scope and budget proposals, client approvals and presentations.",
      "Apply Design uses Apply Coins and includes free furniture removal, a catalog of more than 18,000 furniture items and a first photo free. Its published turnaround is about 10 minutes. REAL DESIGNS uses plans and credits across a broader property visualization workflow.",
    ],
    beforePhoto: "before",
    afterPhoto: "after",
    beforeCaption: "Original living room photo, as uploaded.",
    afterCaption: "The same room redesigned in REAL DESIGNS, walls and windows unchanged.",
    rows: [
      {
        feature: "Staging Methods",
        us: "AI virtual staging with visible MLS disclosure labels",
        them: "AI one-click staging and DIY drag-and-drop staging",
      },
      {
        feature: "How It Is Sold",
        us: "Monthly and annual plans, plus one-time credit top-ups and project packs",
        them: "Apply Coins: $10 each for 1 to 9, $8 each for 10 to 19 and $7 each for 20 or more",
      },
      {
        feature: "DIY 2D Staging",
        us: "AI staging and guided design controls",
        them: "1 coin, or $7 to $10 per image",
      },
      {
        feature: "One-Click Auto Staging",
        us: "Yes",
        them: "1.5 coins, or $10.50 to $15 per image",
      },
      {
        feature: "Turnaround",
        us: "AI-generated inside the design workspace",
        them: "About 10 minutes",
      },
      {
        feature: "Furniture Removal",
        us: "Yes, with Declutter",
        them: "Free",
      },
      {
        feature: "Revisions",
        us: "Regenerate and compare design versions with credits",
        them: "Unlimited revisions",
      },
      {
        feature: "Furniture Catalog",
        us: "AI-generated designs with matching retailer product links",
        them: "More than 18,000 furniture items",
      },
      {
        feature: "Multi-Angle Consistency",
        us: "Design DNA keeps one material and color direction across a property",
        them: "Yes",
      },
      {
        feature: "Free Start",
        us: "5 designs a day on the Free plan",
        them: "First photo free",
      },
      {
        feature: "Shoppable Products",
        us: "Shop The Design pins link furniture to matching retailer products",
        them: NOT_DESCRIBED,
      },
      {
        feature: "Scope, Budget & Client Approval",
        us: "Visual Scope Of Work And Budget Proposal with client approval",
        them: NOT_DESCRIBED,
      },
    ],
    advantages: [
      {
        title: "Beyond Room Staging",
        text: "REAL DESIGNS also redesigns exteriors and landscapes, converts sketches and 3D angles, and creates marketing videos and motion clips.",
      },
      {
        title: "Retailer Links From The Design",
        text: "Shop The Design matches furniture in the finished image to retailer products instead of stopping at a visual furniture catalog.",
      },
      {
        title: "A Client Approval Workflow",
        text: "Product and labor lines can become a visual scope and budget proposal that a client reviews, approves or returns with revision requests.",
      },
    ],
    theirStrengths: [
      "You want direct DIY drag-and-drop control as an alternative to one-click AI staging.",
      "You need multi-angle consistency and a catalog of more than 18,000 furniture items with unlimited revisions.",
    ],
    faqs: [
      {
        q: "Is REAL DESIGNS An Apply Design Alternative?",
        a: "Yes for virtual staging and property visualization. REAL DESIGNS also covers exterior and landscape redesign, product sourcing, scope and budget proposals, client approvals, presentations and marketing videos.",
      },
      {
        q: "How Do Apply Coins Work?",
        a: "Apply Design publishes Apply Coins at $10 each for 1 to 9 coins, $8 each for 10 to 19 and $7 each for 20 or more. DIY 2D staging uses 1 coin and one-click auto staging uses 1.5 coins.",
      },
      {
        q: "Does Apply Design Offer DIY And Automatic Staging?",
        a: "Yes. It offers DIY drag-and-drop staging and one-click automatic staging. Its published prices are $7 to $10 per DIY image and $10.50 to $15 per automatic image, depending on the coin quantity purchased.",
      },
      {
        q: "Does Apply Design Include Revisions And Furniture Removal?",
        a: "Yes. Apply Design lists free furniture removal and unlimited revisions, along with multi-angle consistency and a first photo free.",
      },
    ],
    checked: "December 2026",
    sources: [
      { label: "Apply Design Pricing", href: "https://www.applydesign.io/our-pricing" },
      {
        label: "Apply Design Virtual Staging",
        href: "https://www.applydesign.io/virtual-staging",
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
