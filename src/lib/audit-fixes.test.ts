import { describe, expect, it } from "vitest";
import { sourceUuid } from "@/lib/presentation-packages.schemas";
import {
  allowedShopCategories,
  dotLabelSide,
  outdoorShopQuery,
  sellerLine,
  shopCategoriesFor,
  shopSpaceOf,
} from "@/lib/shop-space";
import {
  buildShopQuery,
  dropWindowFalsePositives,
  isArchitecturalWindow,
} from "@/lib/product-search.server";
import { historyHeading } from "@/lib/canvas-result";
import { VISION_STAGES, visionCredits, visionRenderStages } from "@/lib/sketch-brief";
import { SPACE_APP_SAMPLE, SPACE_SAMPLES, SPACE_SAMPLE_ROOM } from "@/lib/sample-gallery";
import * as budgetCopy from "@/lib/budget-copy";

const ID = "3f2b8c1e-9a4d-4e7b-8c21-5d6f7a8b9c0d";

describe("presentation source ids", () => {
  it("strips the builder prefix so only a uuid reaches the uuid column", () => {
    for (const prefix of ["d_", "m_", "v_", "b_"]) expect(sourceUuid(prefix + ID)).toBe(ID);
    expect(sourceUuid(ID)).toBe(ID);
    expect(sourceUuid(ID.toUpperCase())).toBe(ID);
  });
  it("writes null for anything that is not a uuid", () => {
    for (const bad of ["d_", "manual-1700000000", "", null, undefined, 42])
      expect(sourceUuid(bad)).toBeNull();
  });
});

describe("Shop This Design space context", () => {
  const INDOOR = ["Flooring", "Rug", "Sofa", "Tile", "Countertop"];
  it("reads exterior and landscape from the hint or the room label", () => {
    expect(shopSpaceOf("Living Room")).toBe("interior");
    expect(shopSpaceOf("Front Exterior")).toBe("exterior");
    expect(shopSpaceOf("Backyard")).toBe("landscape");
    expect(shopSpaceOf("Kitchen", "garden")).toBe("landscape");
    expect(shopSpaceOf("Kitchen", "exterior")).toBe("exterior");
  });
  it("never offers indoor flooring, rugs or furniture for an outdoor image", () => {
    for (const space of ["exterior", "landscape"] as const) {
      const cats = shopCategoriesFor(space);
      for (const c of INDOOR) expect(cats).not.toContain(c);
      expect(cats).toContain("Lawn");
      expect(cats).toContain("Landscaping");
      expect(cats).toContain("Outdoor Lighting");
      /* Even when the caller asks for the indoor list, the server drops it. */
      const allowed = allowedShopCategories(space, [...INDOOR, "Lawn"]);
      expect(allowed).toEqual(["Lawn"]);
      expect(allowedShopCategories(space, INDOOR)).toEqual(cats);
    }
    expect(shopCategoriesFor("exterior")).toContain("Siding");
    expect(allowedShopCategories("interior", INDOOR)).toEqual(INDOOR);
  });
  it("searches outdoor goods for outdoor images and leaves interior queries alone", () => {
    expect(outdoorShopQuery("Lawn", "Lawn", "landscape")).toMatch(/lawn|sod/);
    expect(outdoorShopQuery("Lawn", "Lawn", "landscape")).not.toMatch(/rug|hardwood|flooring/);
    expect(outdoorShopQuery("Planter", "Planter", "exterior")).toMatch(/outdoor/);
    expect(outdoorShopQuery("Fire Pit", "Fire Pit", "landscape")).toBe("outdoor Fire Pit");
    expect(outdoorShopQuery("Rug", "Rug", "interior")).toBe("Rug");
    expect(buildShopQuery({ query: "Lawn", category: "Lawn", space: "exterior" })).toMatch(/sod/);
    expect(buildShopQuery({ query: "Rug", category: "Rug" })).toBe("Rug");
  });
  it("shows a retailer once when brand and retailer are the same", () => {
    expect(sellerLine({ brand: "Lowe's", merchant: "Lowe's" })).toBe("Lowe's");
    expect(sellerLine({ brand: "Home Depot", merchant: "home depot " })).toBe("Home Depot");
    expect(sellerLine({ brand: "Kohler", merchant: "Lowe's" })).toBe("Kohler \u00b7 Lowe's");
    expect(sellerLine({ brand: "", merchant: "IKEA" })).toBe("IKEA");
  });
  it("flips a hotspot label that would run off the right edge", () => {
    expect(dotLabelSide(0.95, 0.5)).toContain("lbl-left");
    expect(dotLabelSide(0.2, 0.5)).toBe("");
  });
});

describe("homepage builder samples", () => {
  it("never shows a living room for Exterior or Landscape", () => {
    for (const space of ["exterior", "landscape"] as const) {
      expect(SPACE_SAMPLES[space].length).toBeGreaterThan(0);
      for (const s of SPACE_SAMPLES[space]) {
        expect(s.name + s.room + s.alt).not.toMatch(/living room/i);
        expect(s.src).toBeTruthy();
      }
      expect(SPACE_SAMPLE_ROOM[space].value).not.toMatch(/living/i);
      expect(SPACE_APP_SAMPLE[space]).not.toBe("living");
    }
    expect(SPACE_SAMPLE_ROOM.interior.value).toBe("Living Room");
    expect(SPACE_APP_SAMPLE.exterior).toBe("exterior");
    expect(SPACE_APP_SAMPLE.landscape).toBe("yard");
  });
});

describe("budget copy", () => {
  it("has no em dash and keeps the live tracker apart from priced budgets", () => {
    for (const v of Object.values(budgetCopy)) expect(String(v)).not.toMatch(/\u2014|&mdash;/);
    expect(budgetCopy.PROJECT_BUDGET_TITLE).toBe("Budget");
    expect(budgetCopy.PROJECT_BUDGET_COST).not.toMatch(/coming soon/i);
    expect(budgetCopy.BUDGET_TITLE).not.toBe(budgetCopy.PROJECT_BUDGET_TITLE);
    expect(budgetCopy.BUDGET_BADGE).toBe("Coming Soon");
  });
});

describe("window searches find house windows", () => {
  it("rewrites an architectural window query for the space it is in", () => {
    expect(buildShopQuery({ query: "Window", category: "Window", space: "exterior" })).toBe(
      "exterior house window residential",
    );
    expect(buildShopQuery({ label: "window", roomType: "Living Room" })).toBe(
      "residential house window",
    );
  });

  it("leaves curtains and blinds as their own products", () => {
    expect(isArchitecturalWindow({ query: "linen window curtain", category: "Curtains" })).toBe(false);
    expect(buildShopQuery({ query: "Rug", category: "Rug" })).toBe("Rug");
  });

  it("drops software, computer and book listings", () => {
    const item = (name: string, merchant = "Home Depot") => ({ name, merchant });
    const kept = dropWindowFalsePositives([
      item("36 x 48 Double Hung Vinyl Window"),
      item("Windows 11 Pro License Key"),
      item("Windows 10 For Dummies", "Barnes & Noble"),
      item("HP 15 Laptop"),
      item("Replacement Windows Guide (Paperback)"),
      item("Casement Window", "Microsoft Store"),
      item("Home Operating System Software"),
      item("Window View Greeting Card"),
      item("Stained Glass Window Postcards, Set Of 12"),
      item("Window Scene Stationery Notecards"),
    ]);
    expect(kept.map((p) => p.name)).toEqual(["36 x 48 Double Hung Vinyl Window"]);
  });
});

describe("version history heading", () => {
  it("counts an unsaved concept, so one render reads 1 Version", () => {
    const saved = 0;
    const concepts = 1;
    expect(historyHeading(saved + concepts, saved + concepts)).toBe("1 Version");
    expect(historyHeading(0, 0)).toBe("No Versions Yet");
  });
});

describe("sketch to vision", () => {
  it("runs four stages in order and charges one credit per rendered stage", () => {
    expect(VISION_STAGES.map((s) => s.label)).toEqual([
      "Rough Sketch",
      "Digitized Plan",
      "Furnished Plan",
      "Photoreal View",
    ]);
    expect(visionRenderStages().map((s) => s.mode)).toEqual([
      "digitized_plan",
      "floor_plan_3d_furnished",
      "interior_perspective",
    ]);
    expect(visionCredits()).toBe(3);
  });
});
