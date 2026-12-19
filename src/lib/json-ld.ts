import { absoluteUrl } from "@/lib/site";

export type JsonLdScript = { type: "application/ld+json"; children: string };

/** Serialises one schema.org object for a route's head() scripts. */
export function jsonLd(data: Record<string, unknown>): JsonLdScript {
  return {
    type: "application/ld+json",
    // "<" is escaped so no text value can close the script tag early.
    children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
      /</g,
      "\\u003c",
    ),
  };
}

/** Breadcrumb trail; each item is [name, site path]. */
export function breadcrumbLd(items: [string, string][]): JsonLdScript {
  return jsonLd({
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: absoluteUrl(path),
    })),
  });
}

export function faqLd(faqs: { q: string; a: string }[]): JsonLdScript {
  return jsonLd({
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });
}

/** Shared description of the product itself. */
export const APP_LD = {
  "@type": "SoftwareApplication",
  name: "REAL DESIGNS",
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  url: absoluteUrl("/"),
} as const;
