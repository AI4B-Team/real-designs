// @vitest-environment jsdom
(globalThis as Record<string, unknown>)["IS_REACT_ACT_ENVIRONMENT"] = true;
/** Owner preview must render the recipient view read-only. */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const decideMock = vi.hoisted(() => vi.fn(async (_input: unknown) => ({ ok: true })));
vi.mock("@/lib/presentation-packages.functions", () => ({
  commentOnPackage: vi.fn(),
  decideOnPackage: decideMock,
  getSharedPackage: vi.fn(),
}));

import { PackageReport } from "./PackageReport";

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = vi.fn();
}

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

describe("Scope Of Work & Budget Proposal on the client link", () => {
  const line = (over: Record<string, unknown>) => ({
    id: "b1",
    property_id: "p1",
    room_name: "Kitchen",
    category: "Kitchen",
    item_name: "Quartz Countertops",
    estimated_cents: 400000,
    actual_cents: null,
    vendor: "Stone Depot",
    status: "planned",
    notes: null,
    sort_order: 0,
    ...over,
  });
  const budget = {
    items: [
      line({}),
      line({
        id: "b2",
        category: "Labor & Permits",
        item_name: "Install Countertops",
        estimated_cents: 100000,
        vendor: null,
      }),
    ],
    room_thumbnails: { kitchen: "https://cdn.test/kitchen.jpg" },
    meta: { preparedFor: "Dana", preparedBy: "Harbor Homes", contingencyPct: 10 },
  };

  it("shows the proposal with totals, contingency and approval actions", async () => {
    const text = await draw(
      <PackageReport token="abcdef0123456789" pack={{ ...pack, budget_proposal: budget }} />,
    );
    expect(text).toContain("Scope Of Work & Budget Proposal");
    expect(text).toContain("Products, Labor & 10% Contingency");
    expect(text).toContain("Approval To Finish");
    expect(text).toContain("Prepared By Harbor Homes");
    expect(text).toContain("Ready For Review");
    expect(text).toContain("Quartz Countertops");
    expect(text).toContain("Install Countertops");
    expect(text).toContain("Contingency (10%)");
    // $4,000 products + $1,000 labor, plus 10%.
    expect(host!.querySelector(".sbp-kpi-dark b")?.textContent).toBe("$5,500");
    expect(host!.querySelector(".sbp-grand dd")?.textContent).toBe("$5,500");
    expect(host!.querySelector(".sbp-room-img")?.getAttribute("src")).toBe("https://cdn.test/kitchen.jpg");
    expect(text).toContain("View Redesigned Rooms");
    expect(text).toContain("Request Revisions");
    expect(text).toContain("Shared Securely Through REAL DESIGNS. No Account Needed.");
    expect(text).not.toContain("Approve Presentation");
  });

  it("renders a proposal that has no design photos instead of the unavailable message", async () => {
    const text = await draw(
      <PackageReport token="abcdef0123456789" pack={{ ...pack, assets: [], budget_proposal: budget }} />,
    );
    expect(text).not.toContain("temporarily unavailable");
    expect(text).toContain("Grand Total");
    expect(text).not.toContain("View Redesigned Rooms");
  });

  it("opens the confirm box from Approve Scope & Budget and keeps actions off in preview", async () => {
    await draw(<PackageReport token="abcdef0123456789" pack={{ ...pack, budget_proposal: budget }} />);
    const approve = host!.querySelector(".sbp-decide .sbp-btn-red") as HTMLButtonElement;
    await act(async () => {
      approve.click();
    });
    expect(host!.textContent).toContain("Confirm Approval");
    host?.remove();
    const preview = await draw(<PackageReport pack={{ ...pack, budget_proposal: budget }} preview />);
    expect(preview).toContain("Owner Preview");
    expect(host!.querySelector(".sbp-decide")).toBeNull();
  });

  it("sends an approval without sign-in and shows the Approved status", async () => {
    decideMock.mockClear();
    await draw(<PackageReport token="abcdef0123456789" pack={{ ...pack, budget_proposal: budget }} />);
    await act(async () => {
      (host!.querySelector(".sbp-decide .sbp-btn-red") as HTMLButtonElement).click();
    });
    const confirm = [...host!.querySelectorAll("button")].find((b) => b.textContent === "Confirm Approval")!;
    await act(async () => {
      confirm.click();
    });
    expect(decideMock).toHaveBeenCalledTimes(1);
    const sent = (decideMock.mock.calls[0]![0] as { data: Record<string, string> }).data;
    expect(sent["token"]).toBe("abcdef0123456789");
    expect(sent["decision"]).toBe("approved");
    expect(sent["note"]).toContain("Grand Total $5,500");
    expect(host!.querySelector(".sp-pill")?.textContent).toBe("Approved");
    expect(host!.textContent).toContain("Scope & Budget Approved");
    expect(host!.querySelector(".sbp-decide")).toBeNull();
  });

  it("requires a note to request revisions, then shows Revisions Requested", async () => {
    decideMock.mockClear();
    await draw(<PackageReport token="abcdef0123456789" pack={{ ...pack, budget_proposal: budget }} />);
    await act(async () => {
      (host!.querySelector(".sbp-decide .sbp-btn-line") as HTMLButtonElement).click();
    });
    const send = () =>
      [...host!.querySelectorAll("button")].find((b) => b.textContent === "Send Revision Request") as HTMLButtonElement;
    expect(send().disabled).toBe(true);
    const box = host!.querySelector("#sp-rev-note") as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(box, "Swap the pendant lights");
      box.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(send().disabled).toBe(false);
    await act(async () => {
      send().click();
    });
    const sent = (decideMock.mock.calls[0]![0] as { data: Record<string, string> }).data;
    expect(sent["decision"]).toBe("changes");
    expect(sent["note"]).toContain("Swap the pendant lights");
    expect(host!.querySelector(".sp-pill")?.textContent).toBe("Revisions Requested");
  });

  it("keeps the existing presentation when the proposal has no lines", async () => {
    const text = await draw(
      <PackageReport token="abcdef0123456789" pack={{ ...pack, budget_proposal: { ...budget, items: [] } }} />,
    );
    expect(text).not.toContain("Scope Of Work & Budget Proposal");
    expect(text).toContain("Shared securely through REAL DESIGNS");
  });
});
