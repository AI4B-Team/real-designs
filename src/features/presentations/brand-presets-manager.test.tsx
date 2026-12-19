// @vitest-environment jsdom
(globalThis as Record<string, unknown>)["IS_REACT_ACT_ENVIRONMENT"] = true;
/** Brand Presets manager: plan notices, the locked white-label toggle and the live preview. */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { BrandEntitlement, BrandPreset } from "@/lib/brand-presets";

import { BrandPresetsManager, type BrandPresetsDeps } from "./BrandPresetsManager";

let host: HTMLDivElement | null = null;
let root: Root | null = null;

const preset: BrandPreset = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Main Brand",
  company_name: "Harbor Homes",
  logo_url: null,
  primary_color: "#1a2b3c",
  accent_color: "#ffaa00",
  contact_name: null,
  contact_email: null,
  contact_phone: null,
  website_url: null,
  hide_realdesigns_branding: true,
  is_default: true,
  created_at: "",
  updated_at: "",
};

function deps(entitlement: BrandEntitlement, presets: BrandPreset[] = []): BrandPresetsDeps {
  return {
    load: vi.fn(async () => ({ presets, entitlement })),
    save: vi.fn(async () => ({ ok: true as const, preset })),
    setDefault: vi.fn(async () => ({ ok: true as const, preset })),
    remove: vi.fn(async () => ({ ok: true })),
  };
}

async function draw(d: BrandPresetsDeps) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<BrandPresetsManager {...d} />);
  });
  return host;
}

const button = (name: string) =>
  Array.from(host!.querySelectorAll("button")).find((b) => b.textContent?.trim() === name) as
    | HTMLButtonElement
    | undefined;

async function type(el: Element | null, value: string) {
  const input = el as HTMLInputElement;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  host = null;
  root = null;
});

describe("BrandPresetsManager", () => {
  it("lists presets with their default and white-label badges", async () => {
    await draw(deps({ plan: "studio", canManage: true, canWhiteLabel: true }, [preset]));
    const text = host!.textContent ?? "";
    expect(text).toContain("Main Brand");
    expect(text).toContain("Default");
    expect(text).toContain("White-Label");
    expect(button("Set Default")).toBeUndefined();
  });

  it("shows a free account the upgrade notice and refuses to save without calling the server", async () => {
    const d = deps({ plan: "free", canManage: false, canWhiteLabel: false });
    await draw(d);
    expect(host!.textContent).toContain("Brand Presets Are A Paid Feature.");
    await act(async () => button("New Brand Preset")!.click());
    const inputs = host!.querySelectorAll('.bp-form input[type="text"]');
    await type(inputs[0] ?? null, "Main Brand");
    await type(inputs[1] ?? null, "Harbor Homes");
    expect(host!.querySelector('[data-testid="bp-preview"]')?.textContent).toContain("Harbor Homes");
    await act(async () => button("Save Brand Preset")!.click());
    expect(d.save).not.toHaveBeenCalled();
    expect(host!.querySelector('[role="alert"]')?.textContent).toContain("Upgrade to save");
  });

  it("locks the white-label toggle below Studio and links to pricing", async () => {
    await draw(deps({ plan: "pro", canManage: true, canWhiteLabel: false }));
    await act(async () => button("New Brand Preset")!.click());
    const toggle = host!.querySelector(".bp-wl input") as HTMLInputElement;
    expect(toggle.disabled).toBe(true);
    expect(host!.querySelector('.bp-wl a[href="/pricing"]')?.textContent).toBe("Upgrade To Studio");
    expect(host!.querySelector('[data-testid="bp-preview"]')?.textContent).toContain(
      "Powered by REAL DESIGNS",
    );
  });

  it("updates the preview live and drops REAL DESIGNS when Studio turns white-label on", async () => {
    const d = deps({ plan: "studio", canManage: true, canWhiteLabel: true });
    await draw(d);
    await act(async () => button("New Brand Preset")!.click());
    const inputs = host!.querySelectorAll('.bp-form input[type="text"]');
    await type(inputs[0] ?? null, "Main Brand");
    await type(inputs[1] ?? null, "Harbor Homes");
    const preview = () => host!.querySelector('[data-testid="bp-preview"]')?.textContent ?? "";
    expect(preview()).toContain("Harbor Homes");
    expect(preview()).toContain("Powered by REAL DESIGNS");
    await act(async () => (host!.querySelector(".bp-wl input") as HTMLInputElement).click());
    expect(preview().toLowerCase()).not.toContain("real designs");
    await act(async () => button("Save Brand Preset")!.click());
    expect(d.save).toHaveBeenCalledTimes(1);
    expect((d.save as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]).toMatchObject({
      name: "Main Brand",
      company_name: "Harbor Homes",
      hide_realdesigns_branding: true,
    });
  });

  it("shows the server's refusal when white-label is not allowed", async () => {
    const d = deps({ plan: "studio", canManage: true, canWhiteLabel: true });
    d.save = vi.fn(async () => ({
      ok: false as const,
      code: "white_label_required" as const,
      message: "White-Label Mode Requires The Studio Plan.",
    }));
    await draw(d);
    await act(async () => button("New Brand Preset")!.click());
    const inputs = host!.querySelectorAll('.bp-form input[type="text"]');
    await type(inputs[0] ?? null, "Main Brand");
    await type(inputs[1] ?? null, "Harbor Homes");
    await act(async () => button("Save Brand Preset")!.click());
    expect(host!.querySelector('[role="alert"]')?.textContent).toContain(
      "White-Label Mode Requires The Studio Plan.",
    );
  });
});
