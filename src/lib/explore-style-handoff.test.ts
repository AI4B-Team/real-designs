import { describe, expect, it } from "vitest";

import { DIRECTIONS, builderSpace, builderSpaceForName } from "@/content/directions";
import { resolveStyle } from "@/lib/style-catalog";

const byName = (n: string) => DIRECTIONS.find((d) => d.name === n)!;

describe("Explore style carried into the builder and Studio", () => {
  it("resolves all 16 Explore styles to a real Studio style, never Auto", () => {
    expect(DIRECTIONS).toHaveLength(16);
    for (const d of DIRECTIONS) {
      const rec = resolveStyle(d.name);
      expect(rec.isAuto, d.name).toBeFalsy();
      expect(rec.isActive, d.name).toBe(true);
    }
  });

  it("maps the renamed Explore styles to the right Studio records and spaces", () => {
    expect(resolveStyle("Craftsman Revival").displayName).toBe("Craftsman");
    expect(resolveStyle("Mid-Century").displayName).toBe("Mid-Century Modern");
    expect(resolveStyle("Resort Landscape").displayName).toBe("Resort");
    expect(resolveStyle("Painted Brick").compatibleProjectTypes).toContain("exterior");
    expect(resolveStyle("Low Maintenance Yard").compatibleProjectTypes).toContain("garden");
    expect(resolveStyle("Craftsman Revival").compatibleProjectTypes).toContain("exterior");
    expect(resolveStyle("Resort Landscape").compatibleProjectTypes).toContain("garden");
  });

  it("opens the builder on the style's first space when no filter applies", () => {
    expect(builderSpace(byName("Organic Modern"))).toBe("interior");
    expect(builderSpace(byName("Painted Brick"))).toBe("exterior");
    expect(builderSpace(byName("Craftsman Revival"))).toBe("exterior");
    expect(builderSpace(byName("Mediterranean"))).toBe("exterior");
    expect(builderSpace(byName("Resort Landscape"))).toBe("landscape");
    expect(builderSpace(byName("Low Maintenance Yard"))).toBe("landscape");
    expect(builderSpace(byName("Modern Farmhouse"))).toBe("interior");
    expect(builderSpace(byName("Coastal"))).toBe("interior");
  });

  it("uses the active Explore filter only when the style supports it", () => {
    expect(builderSpace(byName("Modern Farmhouse"), "Exterior")).toBe("exterior");
    expect(builderSpace(byName("Coastal"), "Exterior")).toBe("exterior");
    expect(builderSpace(byName("Mediterranean"), "Landscape")).toBe("landscape");
    expect(builderSpace(byName("Organic Modern"), "Exterior")).toBe("interior");
    expect(builderSpace(byName("Coastal"), "Virtual Staging")).toBe("interior");
    expect(builderSpace(byName("Coastal"), "All")).toBe("interior");
  });

  it("infers the space from the style name when the link has no space", () => {
    expect(builderSpaceForName("painted brick")).toBe("exterior");
    expect(builderSpaceForName("Low Maintenance Yard")).toBe("landscape");
    expect(builderSpaceForName("Not A Style")).toBeNull();
  });
});
