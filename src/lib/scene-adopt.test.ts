/* Regression: a saved video project with eight selected scenes from mixed
   sources must render eight cards, never "8 of 0 selected". */
import { describe, expect, it } from "vitest";
import { adoptSavedScenes, adoptSceneKeys } from "./scene-adopt";
import { reconcileTransitions } from "./transitions";
import { reconcileScenes } from "./scene-dedupe";

const savedScene = (i: number, extra: Record<string, any> = {}) => ({
  key: `scene-${i}`,
  path: `photos/p${i}.jpg`,
  room: i % 3 === 0 ? "" : "Kitchen",
  kind: "Original",
  scene_type: "original",
  ...extra,
});

describe("adoptSavedScenes", () => {
  it("hydrates eight saved scenes from mixed sources into eight grid cards", () => {
    const w: any = {
      /* Only two of the eight photos are still exposed by the live loaders. */
      available: [
        { key: "m-1", path: "photos/p1.jpg", room: "Kitchen" },
        { key: "u-2", path: "photos/p2.jpg", room: "Unsorted" },
      ],
      gridOrder: ["m-1", "u-2"],
      scenes: [
        savedScene(1),
        savedScene(2),
        savedScene(3, { kind: "Design", scene_type: "design", compare: "photos/b3.jpg" }),
        savedScene(4, { room: "Zen Nook" }),
        savedScene(5, { room: "" }),
        savedScene(6),
        savedScene(7, { path: "" }),
        savedScene(8),
      ],
    };
    adoptSavedScenes(w);

    const ordered = w.gridOrder.map((k: string) => w.available.find((a: any) => a.key === k));
    expect(ordered.filter(Boolean)).toHaveLength(8);

    const selectedKeys = new Set(w.scenes.map((s: any) => s.key));
    const selectedCount = ordered.filter((a: any) => selectedKeys.has(a.key)).length;
    expect(`${selectedCount} of ${ordered.length} selected`).toBe("8 of 8 selected");

    /* Existing assets adopt the saved identity instead of duplicating a card. */
    expect(new Set(w.gridOrder).size).toBe(8);
    expect(w.available.find((a: any) => a.path === "photos/p1.jpg").key).toBe("scene-1");
    /* A scene with no preview still renders. */
    expect(w.available.some((a: any) => a.key === "scene-7")).toBe(true);
    /* A missing or custom room type never removes a card. */
    expect(w.available.find((a: any) => a.key === "scene-4").room).toBe("Zen Nook");
    expect(w.available.find((a: any) => a.key === "scene-5").room).toBe("Unsorted");
  });

  it("keeps every scene after reconciliation, so counts share one array", () => {
    const w: any = { available: [], gridOrder: [], scenes: [savedScene(1), savedScene(2)] };
    adoptSavedScenes(w);
    const scenes = reconcileScenes(w.scenes, w.available, w.gridOrder);
    expect(scenes).toHaveLength(2);
    expect(w.available).toHaveLength(2);
  });

  it("is idempotent across re-hydration", () => {
    const w: any = { available: [], gridOrder: [], scenes: [savedScene(1)] };
    adoptSavedScenes(w);
    adoptSavedScenes(w);
    expect(w.available).toHaveLength(1);
    expect(w.gridOrder).toEqual(["scene-1"]);
  });
});

/* Regression: a manually chosen transition vanished after Review → Scenes.
   The grid reloaded once the property had finished loading, the same two
   photos came back under property keys (o-/d-), the grid order was rebuilt
   from scratch and the two scenes swapped places, so the saved pair no longer
   matched and was pruned as stale. */
describe("grid reload keeps scene order and its transition", () => {
  const HOME = "u1/home.jpg";
  const RENDER = "u1/renders/r.png";
  /** The tail of loadWizardAssets, with or without the identity step. */
  function reload(w: any, out: any[], withFix: boolean) {
    if (withFix) adoptSceneKeys(out, w.scenes);
    w.available = out;
    const keep = new Set(out.map((a) => a.key));
    const prev = (w.gridOrder || []).filter((k: string) => keep.has(k));
    const seen = new Set(prev);
    w.gridOrder = prev.concat(out.filter((a) => !seen.has(a.key)).map((a) => a.key));
    adoptSavedScenes(w);
    w.scenes = reconcileScenes(w.scenes, w.available, w.gridOrder);
  }
  const start = () => ({
    /* First load, before the property arrived: design first, then the photo. */
    gridOrder: ["sd-v1", "sp-room1"],
    scenes: [
      { key: "sd-v1", path: RENDER },
      { key: "sp-room1", path: HOME },
    ],
  });
  /* What the property exposes for the same two files, original first. */
  const fromProperty = () => [
    { key: "o-room1", path: HOME },
    { key: "d-room1", path: RENDER },
  ];
  const dissolve = [
    { from_key: "sd-v1", to_key: "sp-room1", type: "dissolve", duration_ms: 600 },
  ];

  it("reproduces the loss without the identity step", () => {
    const w: any = start();
    reload(w, fromProperty(), false);
    expect(w.scenes.map((s: any) => s.key)).toEqual(["sp-room1", "sd-v1"]);
    expect(reconcileTransitions(w.scenes, dissolve).stale).toHaveLength(1);
  });

  it("keeps the order and the chosen transition with it", () => {
    const w: any = start();
    reload(w, fromProperty(), true);
    expect(w.scenes.map((s: any) => s.key)).toEqual(["sd-v1", "sp-room1"]);
    expect(w.gridOrder).toEqual(["sd-v1", "sp-room1"]);
    expect(w.available.map((a: any) => a.key).sort()).toEqual(["sd-v1", "sp-room1"]);
    const r = reconcileTransitions(w.scenes, dissolve);
    expect(r.keep).toHaveLength(1);
    expect(r.stale).toHaveLength(0);
  });

  it("never gives one asset to two scenes or renames a key already present", () => {
    const out = [
      { key: "o-room1", path: HOME },
      { key: "sd-v1", path: RENDER },
    ];
    adoptSceneKeys(out, [
      { key: "sp-room1", path: HOME },
      { key: "sp-room1~dup", path: HOME },
      { key: "sd-v1", path: RENDER },
    ]);
    expect(out.map((a) => a.key)).toEqual(["sp-room1", "sd-v1"]);
  });
});
