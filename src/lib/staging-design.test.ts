import { describe, expect, it } from "vitest";

import {
  canEnterReview,
  combineNotes,
  creditCost,
  designBlockers,
  designGroups,
  effectiveStyleId,
  newDesignModel,
  normalizeDesignModel,
  pruneIncompatible,
  reviewBlockers,
  toDirection,
} from "@/lib/staging-design";
import { STYLES } from "@/lib/style-catalog";

const interiorStyle = STYLES.find((s) => s.compatibleProjectTypes.includes("interior"))!;
const exteriorStyle = STYLES.find((s) => s.compatibleProjectTypes.includes("exterior"))!;

const photos = [
  { key: "a", room: "Kitchen", selected: true, status: "ready" },
  { key: "b", room: "Bedroom", selected: true, status: "ready" },
  { key: "c", room: "Front Elevation", selected: true, status: "ready" },
];

describe("multi-photo design model", () => {
  it("groups mixed spaces so one style is never forced across them", () => {
    const groups = designGroups(photos) as any[];
    expect(groups.map((g) => g.space)).toEqual(["interior", "exterior"]);
    expect(groups[0].items).toHaveLength(2);
  });

  it("blocks the next step until every group has a style", () => {
    const model = newDesignModel() as any;
    expect(designBlockers(photos, model).length).toBeGreaterThan(0);
    model.styleBySpace.interior = interiorStyle.id;
    model.styleBySpace.exterior = exteriorStyle.id;
    expect(designBlockers(photos, model)).toEqual([]);
    expect(canEnterReview(photos, model)).toBe(true);
  });

  it("lets one photo override its group style", () => {
    const model = newDesignModel() as any;
    model.styleBySpace.interior = interiorStyle.id;
    model.overrides.b = (STYLES.filter((s) => s.compatibleProjectTypes.includes("interior"))[1] as any).id;
    expect(effectiveStyleId(model, photos[0])).toBe(interiorStyle.id);
    expect(effectiveStyleId(model, photos[1])).toBe(model.overrides.b);
  });

  it("clears only the choice a room-type change made impossible", () => {
    const model = newDesignModel() as any;
    model.styleBySpace.interior = interiorStyle.id;
    model.notes = "Warm oak floors";
    model.direction = "renovation";
    const gardenOnly = STYLES.find(
      (s) =>
        s.compatibleProjectTypes.filter((t) => t !== "concept").every((t) => t === "garden") &&
        s.compatibleProjectTypes.includes("garden"),
    );
    if (!gardenOnly) return;
    model.styleBySpace.exterior = gardenOnly.id;
    const out = pruneIncompatible(model, photos) as any;
    expect(out.model.styleBySpace.exterior).toBeUndefined();
    expect(out.model.styleBySpace.interior).toBe(interiorStyle.id);
    expect(out.model.notes).toBe("Warm oak floors");
    expect(out.model.direction).toBe("renovation");
    expect(out.cleared.length).toBe(1);
  });

  it("charges one credit per photo and explains a short balance", () => {
    expect(creditCost(photos)).toBe(3);
    const model = newDesignModel() as any;
    model.styleBySpace.interior = interiorStyle.id;
    model.styleBySpace.exterior = exteriorStyle.id;
    expect(reviewBlockers({ items: photos, model, balance: 10 })).toEqual([]);
    const short = reviewBlockers({ items: photos, model, balance: 1 });
    expect(short.join(" ")).toContain("2 more credits");
  });

  it("measures the free plan against the daily allowance, not the balance", () => {
    const model = newDesignModel() as any;
    model.styleBySpace.interior = interiorStyle.id;
    model.styleBySpace.exterior = exteriorStyle.id;
    // Zero credit balance is normal on the free plan and must not block.
    expect(
      reviewBlockers({ items: photos, model, balance: 0, plan: "free", remainingToday: 5 }),
    ).toEqual([]);
    const partial = reviewBlockers({
      items: photos,
      model,
      balance: 0,
      plan: "free",
      remainingToday: 2,
    });
    expect(partial.join(" ")).toContain("Only 2 free designs left today");
    const none = reviewBlockers({
      items: photos,
      model,
      balance: 0,
      plan: "free",
      remainingToday: 0,
    });
    expect(none.join(" ")).toContain("used all 5 free designs");
  });

  it("lets the free plan spend its credit balance once the daily designs run out", () => {
    const model = newDesignModel() as any;
    model.styleBySpace.interior = interiorStyle.id;
    model.styleBySpace.exterior = exteriorStyle.id;
    const free = (balance: number | undefined, remainingToday: number) =>
      reviewBlockers({
        items: photos,
        model,
        plan: "free",
        remainingToday,
        ...(balance === undefined ? {} : { balance }),
      });
    // 3 photos: daily designs used up, 25 bonus credits cover them.
    expect(free(25, 0)).toEqual([]);
    // Daily designs and credits add up: 2 + 1 covers 3.
    expect(free(1, 2)).toEqual([]);
    // 1 + 1 does not cover 3.
    expect(free(1, 1).join(" ")).toContain(
      "Only 1 free design left today and 1 credit. Remove 1 photo or upgrade.",
    );
    // Credits only, not enough of them.
    expect(free(2, 0).join(" ")).toContain("Only 2 credits. Remove 1 photo or upgrade.");
    // A missing balance counts as 0.
    expect(free(undefined, 0).join(" ")).toContain("have no credits left");
    expect(free(undefined, 3)).toEqual([]);
  });


  it("sends every chosen style to the render payload", () => {
    const model = normalizeDesignModel({
      styleBySpace: { interior: interiorStyle.id, exterior: exteriorStyle.id },
      overrides: { b: exteriorStyle.id },
      direction: "refresh",
      grade: "premium",
      preserve: false,
    }) as any;
    const dir = toDirection(model, photos, "1:1") as any;
    expect(dir.styleBySpace.interior.id).toBe(interiorStyle.id);
    expect(dir.styleByPhoto.b.id).toBe(exteriorStyle.id);
    expect(dir.intensity).toBe("Refresh");
    expect(dir.grade).toBe("Premium Grade");
    expect(dir.preserve).toBe(false);
    expect(dir.outputRatio).toBe("1:1");
  });
});

/**
 * A per-photo note once overwrote the shared instructions for that photo, so
 * "keep the flooring" quietly stopped applying wherever a note was added.
 */
describe("instruction merging", () => {
  it("adds the photo note to the shared instructions", () => {
    expect(combineNotes("Keep the flooring.", "Leave the fireplace.")).toBe(
      "Keep the flooring. Leave the fireplace.",
    );
  });

  it("falls back cleanly when either side is empty", () => {
    expect(combineNotes("Keep the flooring.", "  ")).toBe("Keep the flooring.");
    expect(combineNotes("", "Leave the fireplace.")).toBe("Leave the fireplace.");
    expect(combineNotes("", undefined)).toBe(null);
  });
});
