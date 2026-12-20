import { describe, expect, it } from "vitest";

import {
  BUDGET_CSV_HEADER,
  STARTER_TEMPLATE,
  budgetCsvFilename,
  budgetRooms,
  budgetToCsv,
  buildBudgetProposal,
  budgetSummaryFormatter,
  centsToInput,
  decodeBudgetItemNotes,
  defaultProposalMeta,
  DEFAULT_PROPOSAL_NOTES,
  encodeBudgetItemNotes,
  BUDGET_LIMITS,
  filterBudgetItems,
  formatCents,
  formatWholeDollars,
  isBudgetCategory,
  itemVariance,
  parseCurrencyToCents,
  sanitizeProposalMeta,
  summarizeBudget,
  syncedUnitPriceCents,
  validateBudgetItem,
  type BudgetItem,
  type BudgetItemInput,
} from "./budget-math";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
let seq = 0;
function item(over: Partial<BudgetItem> = {}): BudgetItem {
  seq++;
  return {
    id: `item-${seq}`,
    property_id: PROPERTY,
    room_name: "General",
    category: "Other",
    item_name: `Item ${seq}`,
    estimated_cents: 0,
    actual_cents: null,
    vendor: null,
    status: "planned",
    notes: null,
    sort_order: seq,
    ...over,
  };
}

const ITEMS: BudgetItem[] = [
  item({ room_name: "Kitchen", category: "Kitchen", estimated_cents: 500000, actual_cents: 450000, status: "completed" }),
  item({ room_name: "Kitchen", category: "Kitchen", estimated_cents: 120000, actual_cents: 150000, status: "purchased" }),
  item({ room_name: "Bathroom", category: "Bath", estimated_cents: 200000, status: "quoted" }),
  item({ room_name: "General", category: "Flooring", estimated_cents: 80050, actual_cents: 80050, status: "completed" }),
];

describe("parseCurrencyToCents", () => {
  it("reads plain, formatted and partial amounts", () => {
    expect(parseCurrencyToCents("1234.50")).toBe(123450);
    expect(parseCurrencyToCents("$1,234.5")).toBe(123450);
    expect(parseCurrencyToCents(" 1,000 ")).toBe(100000);
    expect(parseCurrencyToCents("0")).toBe(0);
    expect(parseCurrencyToCents(".99")).toBe(99);
    expect(parseCurrencyToCents(19.99)).toBe(1999);
  });

  it("avoids floating point drift", () => {
    expect(parseCurrencyToCents("0.29")).toBe(29);
    expect(parseCurrencyToCents("1.15")).toBe(115);
    expect(parseCurrencyToCents("4.35")).toBe(435);
  });

  it("refuses empty, negative, malformed and oversized input", () => {
    for (const bad of ["", "   ", "-5", "abc", "1.234", "1..2", "1e5", "12 dollars", null, undefined, NaN, -1]) {
      expect(parseCurrencyToCents(bad)).toBeNull();
    }
    expect(parseCurrencyToCents("20000000.00")).toBe(2_000_000_000);
    expect(parseCurrencyToCents("20000000.01")).toBeNull();
  });
});

describe("formatCents and centsToInput", () => {
  it("formats dollars with separators and two decimals", () => {
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(5)).toBe("$0.05");
    expect(formatCents(123450)).toBe("$1,234.50");
    expect(formatCents(100000000)).toBe("$1,000,000.00");
    expect(formatCents(-30000)).toBe("-$300.00");
    expect(formatCents(null)).toBe("$0.00");
  });

  it("round trips through the amount field", () => {
    expect(centsToInput(123450)).toBe("1234.50");
    expect(centsToInput(null)).toBe("");
    expect(parseCurrencyToCents(centsToInput(80050))).toBe(80050);
  });
});

describe("itemVariance", () => {
  it("is estimated minus actual, and unknown until an actual is entered", () => {
    expect(itemVariance({ estimated_cents: 500000, actual_cents: 450000 })).toBe(50000);
    expect(itemVariance({ estimated_cents: 120000, actual_cents: 150000 })).toBe(-30000);
    expect(itemVariance({ estimated_cents: 120000, actual_cents: 0 })).toBe(120000);
    expect(itemVariance({ estimated_cents: 120000, actual_cents: null })).toBeNull();
  });
});

describe("summarizeBudget", () => {
  it("totals estimated, actual, remaining, variance and completed lines", () => {
    const s = summarizeBudget(ITEMS);
    expect(s.itemCount).toBe(4);
    expect(s.completedCount).toBe(2);
    expect(s.totalEstimated).toBe(900050);
    expect(s.totalActual).toBe(680050);
    expect(s.remaining).toBe(220000);
    // Only lines with an actual count toward variance: 50000 - 30000 + 0.
    expect(s.variance).toBe(20000);
    expect(s.actualCount).toBe(3);
  });

  it("breaks totals down by category in the fixed category order", () => {
    expect(summarizeBudget(ITEMS).byCategory).toEqual([
      { category: "Flooring", count: 1, estimated_cents: 80050, actual_cents: 80050 },
      { category: "Kitchen", count: 2, estimated_cents: 620000, actual_cents: 600000 },
      { category: "Bath", count: 1, estimated_cents: 200000, actual_cents: 0 },
    ]);
  });

  it("is all zeros for an empty budget", () => {
    expect(summarizeBudget([])).toEqual({
      itemCount: 0,
      completedCount: 0,
      totalEstimated: 0,
      totalActual: 0,
      remaining: 0,
      variance: 0,
      actualCount: 0,
      byCategory: [],
    });
  });

  it("goes negative when spend passes the estimate", () => {
    const s = summarizeBudget([item({ estimated_cents: 10000, actual_cents: 25000 })]);
    expect(s.remaining).toBe(-15000);
    expect(s.variance).toBe(-15000);
  });
});

describe("filters", () => {
  it("lists rooms once, alphabetically", () => {
    expect(budgetRooms(ITEMS)).toEqual(["Bathroom", "General", "Kitchen"]);
  });

  it("combines room, category and status", () => {
    expect(filterBudgetItems(ITEMS, { room: "", category: "", status: "" })).toHaveLength(4);
    expect(filterBudgetItems(ITEMS, { room: "Kitchen", category: "", status: "" })).toHaveLength(2);
    expect(filterBudgetItems(ITEMS, { room: "Kitchen", category: "Kitchen", status: "completed" })).toHaveLength(1);
    expect(filterBudgetItems(ITEMS, { room: "Bathroom", category: "Kitchen", status: "" })).toHaveLength(0);
  });
});

describe("validateBudgetItem", () => {
  const base: BudgetItemInput = {
    property_id: PROPERTY,
    room_name: "  Kitchen  ",
    category: "Kitchen",
    item_name: "  Quartz   Countertops ",
    estimated_cents: 450000,
    actual_cents: null,
    vendor: "  ",
    status: "quoted",
    notes: "",
  };

  it("trims text and turns blanks into defaults", () => {
    const r = validateBudgetItem({ ...base, room_name: "   " });
    expect(r).toEqual({
      ok: true,
      value: {
        property_id: PROPERTY,
        room_name: "General",
        category: "Kitchen",
        item_name: "Quartz Countertops",
        estimated_cents: 450000,
        actual_cents: null,
        vendor: null,
        status: "quoted",
        notes: null,
      },
    });
  });

  it("requires an item name, a known category and a known status", () => {
    expect(validateBudgetItem({ ...base, item_name: "  " })).toEqual({ ok: false, error: "Enter An Item Name." });
    expect(validateBudgetItem({ ...base, category: "Pool" })).toEqual({ ok: false, error: "Choose A Category." });
    expect(validateBudgetItem({ ...base, status: "paid" })).toEqual({ ok: false, error: "Choose A Status." });
  });

  it("refuses negative, fractional and oversized amounts", () => {
    for (const bad of [-1, 10.5, 2_000_000_001, NaN]) {
      expect(validateBudgetItem({ ...base, estimated_cents: bad }).ok).toBe(false);
      expect(validateBudgetItem({ ...base, actual_cents: bad }).ok).toBe(false);
    }
    expect(validateBudgetItem({ ...base, actual_cents: 0 }).ok).toBe(true);
  });

  it("caps long text", () => {
    const r = validateBudgetItem({ ...base, item_name: "x".repeat(500), notes: "n".repeat(5000) });
    expect(r.ok && r.value.item_name.length).toBe(120);
    expect(r.ok && r.value.notes?.length).toBe(2000);
  });

  it("re-syncs stale product prices without changing the entered total or note", () => {
    const notes = encodeBudgetItemNotes("Keep this note.", { lineType: "product", quantity: 3, unitPriceCents: 10000 });
    const r = validateBudgetItem({ ...base, estimated_cents: 45000, notes });
    expect(r.ok && r.value.estimated_cents).toBe(45000);
    expect(r.ok && decodeBudgetItemNotes(r.value.notes)).toEqual({
      note: "Keep this note.", meta: { lineType: "product", quantity: 3, unitPriceCents: 15000 },
    });
  });

  it("leaves matching, metadata-free and labor notes alone", () => {
    for (const notes of [
      "Plain written note.", null,
      encodeBudgetItemNotes("Matching", { lineType: "product", quantity: 3, unitPriceCents: 150000 }),
      encodeBudgetItemNotes("No unit price", { lineType: "product", quantity: 3 }),
      encodeBudgetItemNotes("Labor", { lineType: "labor", quantity: 3, unitPriceCents: 100 }),
    ]) {
      const r = validateBudgetItem({ ...base, notes });
      expect(r.ok && r.value.notes).toBe(notes);
      expect(r.ok && r.value.estimated_cents).toBe(base.estimated_cents);
    }
  });
});

describe("starter template", () => {
  it("only uses known categories and never carries an amount", () => {
    expect(STARTER_TEMPLATE.length).toBeGreaterThan(0);
    for (const line of STARTER_TEMPLATE) {
      expect(isBudgetCategory(line.category)).toBe(true);
      expect(line.item_name.trim()).not.toBe("");
      expect(Object.keys(line).sort()).toEqual(["category", "item_name", "room_name"]);
    }
  });
});

describe("CSV export", () => {
  it("writes a header, one row per line and a total row", () => {
    const lines = budgetToCsv(ITEMS).trimEnd().split("\r\n");
    expect(lines).toHaveLength(6);
    expect(lines[0]).toBe(BUDGET_CSV_HEADER.join(","));
    expect(lines[1]).toBe(`Kitchen,Kitchen,${ITEMS[0]!.item_name},,Completed,5000.00,4500.00,500.00,`);
    expect(lines[3]).toBe(`Bathroom,Bath,${ITEMS[2]!.item_name},,Quoted,2000.00,,,`);
    expect(lines[5]).toBe("Total,,,,,9000.50,6800.50,200.00,");
  });

  it("quotes commas, quotes and line breaks, and defuses spreadsheet formulas", () => {
    const csv = budgetToCsv([
      item({
        room_name: 'Den, "Front"',
        item_name: "=SUM(A1:A9)",
        vendor: "+1 813 555 0100",
        notes: "Line one\nLine two",
        category: "Paint & Finishes",
      }),
    ]);
    const row = csv.split("\r\n")[1]!;
    expect(row).toContain('"Den, ""Front"""');
    expect(row).toContain("'=SUM(A1:A9)");
    expect(row).toContain("'+1 813 555 0100");
    expect(row).toContain('"Line one\nLine two"');
    expect(row).toContain("Paint & Finishes");
  });

  it("names the file after the property", () => {
    expect(budgetCsvFilename("1420 Bay Street, Tampa, FL")).toBe("1420-bay-street-tampa-fl-budget.csv");
    expect(budgetCsvFilename("  Café #7 / Unit B ")).toBe("cafe-7-unit-b-budget.csv");
    expect(budgetCsvFilename("")).toBe("project-budget.csv");
    expect(budgetCsvFilename("../../etc")).toBe("etc-budget.csv");
  });
});

describe("proposal details stored in notes", () => {
  it("reads plain notes back unchanged with default details", () => {
    const plainNote = "Call before delivery.\nGate code 4411.";
    expect(decodeBudgetItemNotes(plainNote, "Kitchen")).toEqual({
      note: plainNote,
      meta: { lineType: "product", quantity: 1 },
    });
    expect(decodeBudgetItemNotes(plainNote, "Labor & Permits").meta.lineType).toBe("labor");
    expect(decodeBudgetItemNotes(null)).toEqual({ note: "", meta: { lineType: "product", quantity: 1 } });
    expect(encodeBudgetItemNotes("  Call first.  ")).toBe("Call first.");
    expect(encodeBudgetItemNotes("", null)).toBeNull();
  });

  it("round trips a note with product details", () => {
    const meta = {
      lineType: "product" as const,
      spec: "Matte Black, 36 Inch",
      placement: "Above Island",
      quantity: 3,
      unitPriceCents: 12999,
      imageUrl: "https://cdn.test/pendant.jpg",
      shopUrl: "https://shop.test/pendant?id=7",
    };
    const stored = encodeBudgetItemNotes("Owner prefers warm bulbs.", meta)!;
    expect(stored.startsWith("Owner prefers warm bulbs.\n[[rd-meta:")).toBe(true);
    expect(decodeBudgetItemNotes(stored, "Lighting")).toEqual({ note: "Owner prefers warm bulbs.", meta });
  });

  it("stores details alone when there is no written note", () => {
    const stored = encodeBudgetItemNotes(null, { lineType: "labor", quantity: 2 })!;
    expect(stored.startsWith("[[rd-meta:")).toBe(true);
    expect(decodeBudgetItemNotes(stored, "Kitchen")).toEqual({ note: "", meta: { lineType: "labor", quantity: 2 } });
    expect(decodeBudgetItemNotes('{"lineType":"labor","quantity":4}', "Kitchen")).toEqual({
      note: "",
      meta: { lineType: "labor", quantity: 4 },
    });
  });

  it("keeps the stored line type over the category default", () => {
    const stored = encodeBudgetItemNotes("", { lineType: "product" });
    expect(decodeBudgetItemNotes(stored, "Labor & Permits").meta.lineType).toBe("product");
  });

  it("re-encoding replaces the old details instead of stacking them", () => {
    const first = encodeBudgetItemNotes("Note.", { lineType: "product", quantity: 1 });
    const second = encodeBudgetItemNotes(first, { lineType: "labor", quantity: 5 })!;
    expect(second.match(/\[\[rd-meta:/g)).toHaveLength(1);
    expect(decodeBudgetItemNotes(second)).toEqual({ note: "Note.", meta: { lineType: "labor", quantity: 5 } });
  });

  it("drops unsafe links and impossible numbers", () => {
    const stored = encodeBudgetItemNotes("", {
      lineType: "product",
      quantity: -2,
      unitPriceCents: 10.5,
      imageUrl: "javascript:alert(1)",
      shopUrl: "data:text/html,x",
    });
    expect(decodeBudgetItemNotes(stored)).toEqual({ note: "", meta: { lineType: "product", quantity: 1 } });
  });

  it("treats a broken marker as plain text", () => {
    const broken = "Note.\n[[rd-meta:{not json}]]";
    expect(decodeBudgetItemNotes(broken, "Bath")).toEqual({
      note: broken,
      meta: { lineType: "product", quantity: 1 },
    });
  });

  it("shortens a long note rather than cutting the details", () => {
    const meta = { lineType: "product" as const, spec: "Oak", quantity: 2 };
    const stored = encodeBudgetItemNotes("n".repeat(5000), meta)!;
    expect(stored.length).toBeLessThanOrEqual(BUDGET_LIMITS.notes);
    expect(decodeBudgetItemNotes(stored).meta).toEqual(meta);

    const oversized = "n".repeat(5000) + '\n[[rd-meta:{"lineType":"labor","quantity":3}]]';
    const saved = validateBudgetItem({
      property_id: PROPERTY,
      room_name: "Kitchen",
      category: "Kitchen",
      item_name: "Install",
      estimated_cents: 100,
      actual_cents: null,
      vendor: null,
      status: "planned",
      notes: oversized,
    });
    expect(saved.ok && saved.value.notes!.length).toBeLessThanOrEqual(BUDGET_LIMITS.notes);
    expect(saved.ok && decodeBudgetItemNotes(saved.value.notes).meta).toEqual({ lineType: "labor", quantity: 3 });
  });

  it("exports only the written note to CSV", () => {
    const csv = budgetToCsv([
      item({ item_name: "Pendant", notes: encodeBudgetItemNotes("Warm bulbs", { lineType: "product", quantity: 3 }) }),
    ]);
    expect(csv).toContain("Warm bulbs");
    expect(csv).not.toContain("rd-meta");
  });
});

describe("proposal settings", () => {
  const NOW = new Date(2026, 11, 20, 12);

  it("fills every blank with its default", () => {
    expect(defaultProposalMeta(undefined, NOW)).toEqual({
      preparedFor: "",
      preparedBy: "",
      targetTimeline: "3 Weeks",
      contingencyPct: 10,
      proposalDate: "December 20, 2026",
      validUntil: "January 19, 2027",
      notes: [...DEFAULT_PROPOSAL_NOTES],
    });
    expect(DEFAULT_PROPOSAL_NOTES).toHaveLength(4);
    expect(DEFAULT_PROPOSAL_NOTES.join(" ")).not.toMatch(/\u2014/);
  });

  it("applies overrides and ignores unknown or malformed settings", () => {
    const m = defaultProposalMeta({ preparedFor: " Dana Reyes ", contingencyPct: 15, notes: ["One."] }, NOW);
    expect(m.preparedFor).toBe("Dana Reyes");
    expect(m.contingencyPct).toBe(15);
    expect(m.notes).toEqual(["One."]);
    expect(sanitizeProposalMeta({ preparedFor: 7, contingencyPct: 250, extra: "x", notes: "no" })).toEqual({
      contingencyPct: 100,
    });
    expect(sanitizeProposalMeta(null)).toEqual({});
  });

  it("formats whole dollars, keeping cents only when there are some", () => {
    expect(formatWholeDollars(1845000)).toBe("$18,450");
    expect(formatWholeDollars(1845050)).toBe("$18,450.50");
    expect(formatWholeDollars(0)).toBe("$0");
    expect(formatWholeDollars(null)).toBe("$0");
  });
});

describe("buildBudgetProposal", () => {
  const NOW = new Date(2026, 11, 20, 12);
  const LINES: BudgetItem[] = [
    item({
      room_name: "Kitchen",
      category: "Lighting",
      item_name: "Pendant Light",
      estimated_cents: 60000,
      notes: encodeBudgetItemNotes("Warm bulbs", {
        lineType: "product",
        spec: "Matte Black",
        placement: "Above Island",
        quantity: 3,
        unitPriceCents: 20000,
        imageUrl: "https://cdn.test/pendant.jpg",
      }),
    }),
    item({ room_name: "Living Room", category: "Furniture & Staging", item_name: "Sofa", estimated_cents: 150050 }),
    item({
      room_name: "Kitchen",
      category: "Labor & Permits",
      item_name: "Electrician",
      estimated_cents: 40000,
      notes: "Licensed only.",
    }),
    item({
      room_name: "Kitchen",
      category: "Kitchen",
      item_name: "Cabinet Install",
      estimated_cents: 100000,
      notes: encodeBudgetItemNotes(null, { lineType: "labor" }),
    }),
  ];

  it("groups by room in first-seen order and splits products from labor", () => {
    const p = buildBudgetProposal(LINES, { kitchen: "https://cdn.test/kitchen.jpg" }, undefined, NOW);
    expect(p.roomNames).toEqual(["Kitchen", "Living Room"]);
    expect(p.roomCount).toBe(2);

    const kitchen = p.rooms[0]!;
    expect(kitchen.roomIndex).toBe(1);
    expect(kitchen.roomLabel).toBe("ROOM 01");
    expect(kitchen.thumbnailUrl).toBe("https://cdn.test/kitchen.jpg");
    expect(kitchen.products.map((l) => l.name)).toEqual(["Pendant Light"]);
    expect(kitchen.laborTasks.map((l) => l.name)).toEqual(["Electrician", "Cabinet Install"]);
    expect(kitchen.productsSubtotalCents).toBe(60000);
    expect(kitchen.laborSubtotalCents).toBe(140000);
    expect(kitchen.roomSubtotalCents).toBe(200000);
    expect(kitchen.products[0]).toMatchObject({
      quantity: 3,
      unitPriceCents: 20000,
      totalCents: 60000,
      spec: "Matte Black",
      placement: "Above Island",
      note: "Warm bulbs",
      imageUrl: "https://cdn.test/pendant.jpg",
      shopUrl: null,
    });
    // A plain text note still reads as a note, and the category decides the type.
    expect(kitchen.laborTasks[0]).toMatchObject({ note: "Licensed only.", quantity: 1, unitPriceCents: 40000 });

    const living = p.rooms[1]!;
    expect(living.roomLabel).toBe("ROOM 02");
    expect(living.thumbnailUrl).toBeNull();
    expect(living.products).toHaveLength(1);
    expect(living.laborTasks).toHaveLength(0);
  });

  it("totals products and labor, then adds a 10% contingency", () => {
    const p = buildBudgetProposal(LINES, undefined, undefined, NOW);
    expect(p.productsTotalCents).toBe(210050);
    expect(p.laborTotalCents).toBe(140000);
    expect(p.subtotalCents).toBe(350050);
    expect(p.contingencyPct).toBe(10);
    expect(p.contingencyCents).toBe(35005);
    expect(p.grandTotalCents).toBe(385055);
    expect(p.totalProductCount).toBe(2);
    expect(p.totalLaborCount).toBe(2);
    expect(p.totalItemCount).toBe(4);
    expect(p.meta.proposalDate).toBe("December 20, 2026");
  });

  it("uses the contingency the owner set and rounds it to the cent", () => {
    const p = buildBudgetProposal([item({ estimated_cents: 3335 })], {}, { contingencyPct: 15 }, NOW);
    expect(p.contingencyCents).toBe(500);
    expect(p.grandTotalCents).toBe(3835);
    expect(buildBudgetProposal(LINES, {}, { contingencyPct: 0 }, NOW).grandTotalCents).toBe(350050);
  });

  it("returns an empty proposal for an empty budget", () => {
    const p = buildBudgetProposal([], undefined, undefined, NOW);
    expect(p.rooms).toEqual([]);
    expect(p.grandTotalCents).toBe(0);
    expect(p.totalItemCount).toBe(0);
  });

  it("uses the synced unit price while preserving product and labor totals", () => {
    const p = buildBudgetProposal([
      item({ estimated_cents: 45000, notes: encodeBudgetItemNotes("", { lineType: "product", quantity: 3, unitPriceCents: 10000 }) }),
      item({ category: "Labor & Permits", estimated_cents: 30000 }),
    ]);
    expect(p.rooms[0]?.products[0]?.unitPriceCents).toBe(15000);
    expect(p.productsTotalCents).toBe(45000);
    expect(p.laborTotalCents).toBe(30000);
  });
});

describe("budgetSummaryFormatter", () => {
  it("shows cents for all five amounts when contingency introduces cents", () => {
    const amounts = [378400, 317000, 695400, 69540, 764940];
    expect(amounts.map(budgetSummaryFormatter(amounts))).toEqual([
      "$3,784.00", "$3,170.00", "$6,954.00", "$695.40", "$7,649.40",
    ]);
  });

  it("keeps whole dollars when all five amounts are whole", () => {
    const amounts = [300000, 200000, 500000, 50000, 550000];
    expect(amounts.map(budgetSummaryFormatter(amounts))).toEqual(["$3,000", "$2,000", "$5,000", "$500", "$5,500"]);
  });

  it("checks every summary amount after rounding to a cent", () => {
    for (let index = 0; index < 5; index++) {
      const amounts = [10000, 10000, 10000, 10000, 10000];
      amounts[index] = 10000.6;
      expect(budgetSummaryFormatter(amounts)(10000)).toBe("$100.00");
    }
    expect(budgetSummaryFormatter([10000.4])(10000)).toBe("$100");
  });
});

describe("syncedUnitPriceCents", () => {
  it("recomputes when the estimated amount changes", () => {
    expect(syncedUnitPriceCents(45000, 3, 10000)).toBe(15000);
  });
  it("recomputes when quantity changes", () => {
    expect(syncedUnitPriceCents(30000, 2, 10000)).toBe(15000);
  });
  it("preserves an already matching price including rounded fractional quantities", () => {
    expect(syncedUnitPriceCents(30000, 3, 10000)).toBe(10000);
    expect(syncedUnitPriceCents(100, 1.5, 67)).toBe(67);
  });
  it("derives a missing price and safely handles invalid quantities", () => {
    expect(syncedUnitPriceCents(10000, 3)).toBe(3333);
    expect(syncedUnitPriceCents(10000, 0)).toBe(10000);
  });
});
