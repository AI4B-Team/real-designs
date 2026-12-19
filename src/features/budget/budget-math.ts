/**
 * Project Budget: pure helpers shared by the server functions and the
 * workspace screen. Every amount here is one the account owner typed in;
 * nothing in this module estimates or invents a price.
 */

export const BUDGET_CATEGORIES = [
  "Flooring",
  "Paint & Finishes",
  "Kitchen",
  "Bath",
  "Lighting",
  "Furniture & Staging",
  "Exterior & Curb Appeal",
  "Labor & Permits",
  "Other",
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export const BUDGET_STATUSES = ["planned", "quoted", "approved", "purchased", "completed"] as const;
export type BudgetStatus = (typeof BUDGET_STATUSES)[number];

export const BUDGET_STATUS_LABEL: Record<BudgetStatus, string> = {
  planned: "Planned",
  quoted: "Quoted",
  approved: "Approved",
  purchased: "Purchased",
  completed: "Completed",
};

export const BUDGET_LIMITS = {
  room: 60,
  item: 120,
  vendor: 120,
  notes: 1000,
  /** Largest amount one line can hold: $20,000,000.00. */
  cents: 2_000_000_000,
  /** Most lines one property budget can hold. */
  items: 500,
} as const;

export interface BudgetItem {
  id: string;
  property_id: string;
  room_name: string;
  category: BudgetCategory;
  item_name: string;
  estimated_cents: number;
  actual_cents: number | null;
  vendor: string | null;
  status: BudgetStatus;
  notes: string | null;
  sort_order: number;
}

export interface BudgetItemInput {
  id?: string | null;
  property_id: string;
  room_name: string;
  category: string;
  item_name: string;
  estimated_cents: number;
  actual_cents: number | null;
  vendor: string | null;
  status: string;
  notes: string | null;
}

export interface BudgetProperty {
  id: string;
  label: string;
}

export function isBudgetCategory(v: unknown): v is BudgetCategory {
  return typeof v === "string" && (BUDGET_CATEGORIES as readonly string[]).includes(v);
}

export function isBudgetStatus(v: unknown): v is BudgetStatus {
  return typeof v === "string" && (BUDGET_STATUSES as readonly string[]).includes(v);
}

/** "$1,234.50", "1234.5" or "1,234" to cents. Empty, negative or malformed input is null. */
export function parseCurrencyToCents(input: unknown): number | null {
  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0) return null;
    const cents = Math.round(input * 100);
    return cents > BUDGET_LIMITS.cents ? null : cents;
  }
  const raw = String(input ?? "")
    .trim()
    .replace(/^\$/, "")
    .replace(/[,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(raw)) return null;
  const [whole = "0", frac = ""] = raw.split(".");
  const cents = Number(whole || "0") * 100 + Number((frac + "00").slice(0, 2));
  if (!Number.isSafeInteger(cents) || cents > BUDGET_LIMITS.cents) return null;
  return cents;
}

/** Cents to "$1,234.50". Negative amounts read "-$1,234.50". */
export function formatCents(cents: number | null | undefined): string {
  const n = Number.isFinite(cents as number) ? Math.round(cents as number) : 0;
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = String(abs % 100).padStart(2, "0");
  return `${n < 0 ? "-" : ""}$${whole}.${frac}`;
}

/** Cents to a plain value for an amount field: 123450 becomes "1234.50". */
export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (Math.round(cents) / 100).toFixed(2);
}

/**
 * Estimated minus actual for one line. Positive is under the estimate,
 * negative is over it. A line with no actual amount has no variance yet.
 */
export function itemVariance(item: Pick<BudgetItem, "estimated_cents" | "actual_cents">): number | null {
  if (item.actual_cents === null || item.actual_cents === undefined) return null;
  return item.estimated_cents - item.actual_cents;
}

export interface CategoryTotal {
  category: BudgetCategory;
  count: number;
  estimated_cents: number;
  actual_cents: number;
}

export interface BudgetSummary {
  itemCount: number;
  completedCount: number;
  totalEstimated: number;
  totalActual: number;
  /** Total estimated minus total actual: what is left of the plan. */
  remaining: number;
  /** Estimated minus actual across only the lines that have an actual amount. */
  variance: number;
  /** Lines that have an actual amount entered. */
  actualCount: number;
  byCategory: CategoryTotal[];
}

export function summarizeBudget(items: readonly BudgetItem[]): BudgetSummary {
  const cats = new Map<BudgetCategory, CategoryTotal>();
  let totalEstimated = 0;
  let totalActual = 0;
  let variance = 0;
  let actualCount = 0;
  let completedCount = 0;
  for (const it of items) {
    totalEstimated += it.estimated_cents;
    if (it.status === "completed") completedCount++;
    const row = cats.get(it.category) ?? {
      category: it.category,
      count: 0,
      estimated_cents: 0,
      actual_cents: 0,
    };
    row.count++;
    row.estimated_cents += it.estimated_cents;
    if (it.actual_cents !== null) {
      totalActual += it.actual_cents;
      variance += it.estimated_cents - it.actual_cents;
      actualCount++;
      row.actual_cents += it.actual_cents;
    }
    cats.set(it.category, row);
  }
  return {
    itemCount: items.length,
    completedCount,
    totalEstimated,
    totalActual,
    remaining: totalEstimated - totalActual,
    variance,
    actualCount,
    byCategory: BUDGET_CATEGORIES.flatMap((c) => {
      const row = cats.get(c);
      return row ? [row] : [];
    }),
  };
}

export interface BudgetFilters {
  room: string;
  category: string;
  status: string;
}

export const NO_FILTERS: BudgetFilters = { room: "", category: "", status: "" };

export function filterBudgetItems(items: readonly BudgetItem[], f: BudgetFilters): BudgetItem[] {
  return items.filter(
    (it) =>
      (!f.room || it.room_name === f.room) &&
      (!f.category || it.category === f.category) &&
      (!f.status || it.status === f.status),
  );
}

export function budgetRooms(items: readonly BudgetItem[]): string[] {
  return [...new Set(items.map((i) => i.room_name))].sort((a, b) => a.localeCompare(b));
}

const clean = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export type BudgetValidation =
  | { ok: true; value: Omit<BudgetItem, "id" | "sort_order"> }
  | { ok: false; error: string };

/** Trim, cap and check one line before it is saved. Used in the form and on the server. */
export function validateBudgetItem(input: BudgetItemInput): BudgetValidation {
  const item_name = clean(input.item_name, BUDGET_LIMITS.item);
  if (!item_name) return { ok: false, error: "Enter An Item Name." };
  if (!isBudgetCategory(input.category)) return { ok: false, error: "Choose A Category." };
  if (!isBudgetStatus(input.status)) return { ok: false, error: "Choose A Status." };
  const est = input.estimated_cents;
  if (!Number.isInteger(est) || est < 0 || est > BUDGET_LIMITS.cents)
    return { ok: false, error: "Enter A Valid Estimated Amount." };
  const act = input.actual_cents;
  if (act !== null && (!Number.isInteger(act) || act < 0 || act > BUDGET_LIMITS.cents))
    return { ok: false, error: "Enter A Valid Actual Amount." };
  return {
    ok: true,
    value: {
      property_id: input.property_id,
      room_name: clean(input.room_name, BUDGET_LIMITS.room) || "General",
      category: input.category,
      item_name,
      estimated_cents: est,
      actual_cents: act,
      vendor: clean(input.vendor, BUDGET_LIMITS.vendor) || null,
      status: input.status,
      notes: String(input.notes ?? "").trim().slice(0, BUDGET_LIMITS.notes) || null,
    },
  };
}

/**
 * Starter lines for an empty budget. They are a checklist only: every amount
 * starts at zero so the owner enters real quotes, never a number we made up.
 */
export const STARTER_TEMPLATE: ReadonlyArray<{
  room_name: string;
  category: BudgetCategory;
  item_name: string;
}> = [
  { room_name: "General", category: "Labor & Permits", item_name: "Permits And Inspections" },
  { room_name: "General", category: "Labor & Permits", item_name: "General Labor" },
  { room_name: "General", category: "Paint & Finishes", item_name: "Interior Paint" },
  { room_name: "General", category: "Flooring", item_name: "Flooring Material And Install" },
  { room_name: "General", category: "Lighting", item_name: "Light Fixtures" },
  { room_name: "Kitchen", category: "Kitchen", item_name: "Cabinets And Hardware" },
  { room_name: "Kitchen", category: "Kitchen", item_name: "Countertops" },
  { room_name: "Kitchen", category: "Kitchen", item_name: "Appliances" },
  { room_name: "Bathroom", category: "Bath", item_name: "Vanity And Fixtures" },
  { room_name: "Bathroom", category: "Bath", item_name: "Tile And Surround" },
  { room_name: "Living Room", category: "Furniture & Staging", item_name: "Furniture And Staging" },
  { room_name: "Exterior", category: "Exterior & Curb Appeal", item_name: "Landscaping And Curb Appeal" },
];

function csvCell(v: string): string {
  // A leading =, +, - or @ would run as a formula when the file opens in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
  return /[",\n\r]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe;
}

const plain = (cents: number) => (cents / 100).toFixed(2);

export const BUDGET_CSV_HEADER = [
  "Room",
  "Category",
  "Item Name",
  "Vendor",
  "Status",
  "Estimated",
  "Actual",
  "Variance",
  "Notes",
];

export function budgetToCsv(items: readonly BudgetItem[]): string {
  const s = summarizeBudget(items);
  const rows = items.map((it) => {
    const v = itemVariance(it);
    return [
      csvCell(it.room_name),
      csvCell(it.category),
      csvCell(it.item_name),
      csvCell(it.vendor ?? ""),
      BUDGET_STATUS_LABEL[it.status],
      plain(it.estimated_cents),
      it.actual_cents === null ? "" : plain(it.actual_cents),
      v === null ? "" : plain(v),
      csvCell(it.notes ?? ""),
    ].join(",");
  });
  const total = [
    "Total",
    "",
    "",
    "",
    "",
    plain(s.totalEstimated),
    plain(s.totalActual),
    plain(s.variance),
    "",
  ].join(",");
  return [BUDGET_CSV_HEADER.join(","), ...rows, total].join("\r\n") + "\r\n";
}

/** "1420 Bay Street, Tampa" becomes "1420-bay-street-tampa-budget.csv". */
export function budgetCsvFilename(propertyLabel: string): string {
  const slug = String(propertyLabel || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "project"}-budget.csv`;
}
