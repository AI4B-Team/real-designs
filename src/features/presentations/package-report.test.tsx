// @vitest-environment jsdom
(globalThis as Record<string, unknown>)["IS_REACT_ACT_ENVIRONMENT"] = true;
/** Owner preview must render the recipient view read-only. */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/presentation-packages.functions", () => ({
  commentOnPackage: vi.fn(),
  decideOnPackage: vi.fn(),
  getSharedPackage: vi.fn(),
}));

import { PackageReport } from "./PackageReport";

const pack = {
  title: "Maple Street Renovation",
  property_label: "18 Maple St",
  client_name: "Dana",
  accent: "#CC0000",
  settings: {},
  created_at: new Date().toISOString(),
  sections: [{ key: "designs", title: "Design Concepts" }],
  assets: [
    {
      id: "a1",
      section_key: "designs",
      kind: "image",
      title: "Kitchen",
      url: "https://cdn.test/a.jpg",
    },
  ],
  comments: [],
  decision: null,
};

let host: HTMLDivElement | null = null;

async function draw(node: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(node);
  });
  return host.textContent ?? "";
}

afterEach(() => {
  host?.remove();
  host = null;
});

describe("PackageReport", () => {
  it("shows the owner banner and no comment box in preview mode", async () => {
    const text = await draw(<PackageReport pack={pack} preview />);
    expect(text).toContain("Owner Preview");
    expect(text).toContain("Maple Street Renovation");
    expect(host!.querySelector("textarea")).toBeNull();
  });

  it("renders the same designs for a recipient, without the owner banner", async () => {
    const text = await draw(<PackageReport token="abcdef0123456789" pack={pack} />);
    expect(text).not.toContain("Owner Preview");
    expect(text).toContain("Kitchen");
  });

  it("treats an empty presentation as unavailable in both modes", async () => {
    const empty = { ...pack, assets: [] };
    expect(await draw(<PackageReport pack={empty} preview />)).toContain(
      "temporarily unavailable",
    );
    host?.remove();
    expect(await draw(<PackageReport token="abcdef0123456789" pack={empty} />)).toContain(
      "temporarily unavailable",
    );
  });
});

describe("brand preset on the recipient view", () => {
  const preset = {
    company_name: "Harbor Homes",
    logo_url: "https://agency.test/logo.png",
    primary_color: "#1a2b3c",
    accent_color: "#ffaa00",
    contact_name: "Dana Reyes",
    contact_email: "dana@agency.test",
    contact_phone: "813-555-0142",
    website_url: "https://agency.test/",
    white_label: false,
  };

  it("shows the agency header, colors and contact card with the powered-by line", async () => {
    const text = await draw(<PackageReport token="abc" pack={{ ...pack, brand_preset: preset }} />);
    expect(text).toContain("Harbor Homes");
    expect(text).toContain("Powered by REAL DESIGNS");
    const wrap = host!.querySelector(".sp-wrap") as HTMLElement;
    expect(wrap.style.getPropertyValue("--sp-accent")).toBe("#1a2b3c");
    expect(wrap.style.getPropertyValue("--sp-accent-2")).toBe("#ffaa00");
    expect(host!.querySelector(".sb-logo")?.getAttribute("src")).toBe("https://agency.test/logo.png");
    expect(host!.querySelector('a[href="mailto:dana@agency.test"]')).not.toBeNull();
    expect(host!.querySelector('a[href="tel:8135550142"]')).not.toBeNull();
    const site = host!.querySelector('a[href="https://agency.test/"]');
    expect(site?.getAttribute("rel")).toContain("noopener");
  });

  it("removes every REAL DESIGNS mark under verified white-label", async () => {
    const text = await draw(
      <PackageReport token="abc" pack={{ ...pack, brand_preset: { ...preset, white_label: true } }} />,
    );
    expect(text).toContain("Harbor Homes");
    expect(text).toContain("dana@agency.test");
    expect(text.toLowerCase()).not.toContain("real designs");
    expect(text.toLowerCase()).not.toContain("powered by");
  });

  it("keeps the agency brand on a locked link", async () => {
    const text = await draw(
      <PackageReport
        token="abc"
        pack={{ error: "code_required", brand_preset: { ...preset, white_label: true } }}
      />,
    );
    expect(text).toContain("Harbor Homes");
    expect(text.toLowerCase()).not.toContain("real designs");
  });

  it("keeps the official branding when no preset is linked", async () => {
    const text = await draw(<PackageReport token="abc" pack={pack} />);
    expect(text).toContain("Shared securely through REAL DESIGNS");
    expect(text).not.toContain("Powered by REAL DESIGNS");
  });
});

