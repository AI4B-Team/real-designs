import { describe, expect, it } from "vitest";

import {
  BUDGET_CSV_HEADER,
  STARTER_TEMPLATE,
  budgetCsvFilename,
  budgetRooms,
  budgetToCsv,
  centsToInput,
  filterBudgetItems,
  formatCents,
  isBudgetCategory,
  itemVariance,
  parseCurrencyToCents,
  summarizeBudget,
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
    expect(r.ok && r.value.notes?.length).toBe(1000);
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
