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
  /** Room for a written note plus the proposal details stored beside it. */
  notes: 2000,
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
  let notes = capBudgetItemNotes(input.notes);
  const stored = splitNotes(notes);
  if (stored.meta) {
    const meta = decodeBudgetItemNotes(notes, input.category).meta;
    if (meta.lineType === "product" && meta.unitPriceCents !== undefined) {
      const unitPriceCents = syncedUnitPriceCents(est, meta.quantity ?? 1, meta.unitPriceCents);
      if (unitPriceCents !== meta.unitPriceCents)
        notes = encodeBudgetItemNotes(stored.note, { ...meta, unitPriceCents });
    }
  }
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
      notes,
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
      csvCell(decodeBudgetItemNotes(it.notes, it.category).note),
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

/* ============================================================
 * Visual Scope Of Work & Budget Proposal
 *
 * A proposal is the same owner-entered budget, grouped by room and split into
 * products and labor. Nothing here prices a line: every amount is the one the
 * owner typed, and the contingency is plain arithmetic on their own total.
 * ============================================================ */

export type ProposalLineType = "product" | "labor";

/** Proposal details stored beside a line's written note. */
export interface ProposalItemMeta {
  lineType: ProposalLineType;
  spec?: string;
  placement?: string;
  quantity?: number;
  unitPriceCents?: number;
  imageUrl?: string;
  shopUrl?: string;
}

const META_OPEN = "[[rd-meta:";
const META_CLOSE = "]]";
const META_SUFFIX = /(?:^|\n)\[\[rd-meta:(\{[\s\S]*\})\]\]\s*$/;
const META_TEXT_LIMITS = { spec: 300, placement: 120, url: 500 } as const;
/** Most pieces one line can count. */
const MAX_QUANTITY = 100_000;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Only plain web links are kept, so a stored link can never run script. */
function safeUrl(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const url = v.trim();
  if (!url || url.length > META_TEXT_LIMITS.url || !/^https?:\/\/[^\s<>"']+$/i.test(url)) return undefined;
  return url;
}

function defaultLineType(category?: string): ProposalLineType {
  return category === "Labor & Permits" ? "labor" : "product";
}

function cleanMeta(raw: unknown, category?: string): ProposalItemMeta {
  const src = isObject(raw) ? raw : {};
  const lineType =
    src["lineType"] === "product" || src["lineType"] === "labor" ? src["lineType"] : defaultLineType(category);
  const meta: ProposalItemMeta = { lineType };
  const spec = clean(src["spec"], META_TEXT_LIMITS.spec);
  if (spec) meta.spec = spec;
  const placement = clean(src["placement"], META_TEXT_LIMITS.placement);
  if (placement) meta.placement = placement;
  const qty = Number(src["quantity"]);
  if (Number.isFinite(qty) && qty > 0 && qty <= MAX_QUANTITY) meta.quantity = Math.round(qty * 100) / 100;
  const unit = Number(src["unitPriceCents"]);
  if (Number.isInteger(unit) && unit >= 0 && unit <= BUDGET_LIMITS.cents) meta.unitPriceCents = unit;
  const imageUrl = safeUrl(src["imageUrl"]);
  if (imageUrl) meta.imageUrl = imageUrl;
  const shopUrl = safeUrl(src["shopUrl"]);
  if (shopUrl) meta.shopUrl = shopUrl;
  return meta;
}

function parseMeta(json: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(json);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Split stored notes into the written note and the raw proposal details, if any. */
function splitNotes(rawNotes: string | null | undefined): { note: string; meta: Record<string, unknown> | null } {
  const raw = String(rawNotes ?? "");
  const m = META_SUFFIX.exec(raw);
  if (m) {
    const meta = parseMeta(m[1] ?? "");
    if (meta) return { note: raw.slice(0, m.index).trim(), meta };
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    const meta = parseMeta(trimmed);
    if (meta && (meta["lineType"] === "product" || meta["lineType"] === "labor")) return { note: "", meta };
  }
  return { note: trimmed, meta: null };
}

/**
 * Store proposal details beside a written note. The note stays first and
 * readable; the details follow on their own last line. When both do not fit,
 * the note is shortened so the details are never cut in half.
 */
export function encodeBudgetItemNotes(
  plainNote: string | null | undefined,
  meta?: ProposalItemMeta | null,
): string | null {
  // A note that already carries details is reduced to its written part first.
  const note = splitNotes(plainNote).note;
  if (!meta) return note.slice(0, BUDGET_LIMITS.notes) || null;
  const suffix = META_OPEN + JSON.stringify(cleanMeta(meta)) + META_CLOSE;
  const room = BUDGET_LIMITS.notes - suffix.length - 1;
  const kept = room > 0 ? note.slice(0, room).trimEnd() : "";
  return kept ? `${kept}\n${suffix}` : suffix;
}

/**
 * Read stored notes back. Plain notes come back unchanged with default
 * details: labor for "Labor & Permits", a product otherwise, quantity one.
 */
export function decodeBudgetItemNotes(
  rawNotes: string | null | undefined,
  category?: string,
): { note: string; meta: ProposalItemMeta } {
  const { note, meta } = splitNotes(rawNotes);
  const cleaned = cleanMeta(meta, category);
  return { note, meta: { ...cleaned, quantity: cleaned.quantity ?? 1 } };
}

/** Trim stored notes to the limit without cutting proposal details in half. */
function capBudgetItemNotes(rawNotes: string | null | undefined): string | null {
  const raw = String(rawNotes ?? "").trim();
  if (raw.length <= BUDGET_LIMITS.notes) return raw || null;
  const { note, meta } = splitNotes(raw);
  if (!meta) return raw.slice(0, BUDGET_LIMITS.notes) || null;
  return encodeBudgetItemNotes(note, cleanMeta(meta));
}

export interface ProposalMeta {
  preparedFor: string;
  preparedBy: string;
  targetTimeline: string;
  contingencyPct: number;
  proposalDate: string;
  validUntil: string;
  notes: string[];
}

export const DEFAULT_PROPOSAL_NOTES: readonly string[] = [
  "Product Prices Reflect Current Retailer Listings And May Change Before Purchase.",
  "Labor Estimates Are Based On The Scope Listed For Each Room.",
  "A 10% Contingency Covers Unforeseen Conditions Found During Work.",
  "Work Is Scheduled To Begin Within 5 Business Days Of Approval.",
];

export const DEFAULT_CONTINGENCY_PCT = 10;
const PROPOSAL_VALID_DAYS = 30;
const PROPOSAL_TEXT_LIMIT = 160;
const PROPOSAL_NOTE_LIMIT = 300;
const PROPOSAL_NOTES_MAX = 12;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** A date as "December 20, 2026". */
export function formatProposalDate(date: Date): string {
  return `${MONTHS[date.getMonth()] ?? ""} ${date.getDate()}, ${date.getFullYear()}`;
}

function clampPct(v: unknown): number | null {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, Math.round(n * 100) / 100));
}

/** Keep only the known proposal settings from stored or submitted data. */
export function sanitizeProposalMeta(raw: unknown): Partial<ProposalMeta> {
  if (!isObject(raw)) return {};
  const out: Partial<ProposalMeta> = {};
  for (const key of ["preparedFor", "preparedBy", "targetTimeline", "proposalDate", "validUntil"] as const) {
    if (typeof raw[key] !== "string") continue;
    const text = clean(raw[key], PROPOSAL_TEXT_LIMIT);
    if (text) out[key] = text;
  }
  const pct = clampPct(raw["contingencyPct"]);
  if (pct !== null) out.contingencyPct = pct;
  if (Array.isArray(raw["notes"])) {
    out.notes = raw["notes"]
      .filter((n): n is string => typeof n === "string")
      .map((n) => clean(n, PROPOSAL_NOTE_LIMIT))
      .filter(Boolean)
      .slice(0, PROPOSAL_NOTES_MAX);
  }
  return out;
}

/** Proposal settings with every blank filled by its default. */
export function defaultProposalMeta(overrides?: Partial<ProposalMeta> | null, now: Date = new Date()): ProposalMeta {
  const o = sanitizeProposalMeta(overrides);
  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + PROPOSAL_VALID_DAYS);
  return {
    preparedFor: o.preparedFor ?? "",
    preparedBy: o.preparedBy ?? "",
    targetTimeline: o.targetTimeline ?? "3 Weeks",
    contingencyPct: o.contingencyPct ?? DEFAULT_CONTINGENCY_PCT,
    proposalDate: o.proposalDate ?? formatProposalDate(now),
    validUntil: o.validUntil ?? formatProposalDate(until),
    notes: o.notes ?? [...DEFAULT_PROPOSAL_NOTES],
  };
}

/** Cents to "$18,450", or "$18,450.50" when there are cents to show. */
export function formatWholeDollars(cents: number | null | undefined): string {
  const full = formatCents(cents);
  return full.endsWith(".00") ? full.slice(0, -3) : full;
}

/** Use the same decimal precision for every amount in a summary. */
export function budgetSummaryFormatter(amounts: readonly number[]): (cents: number) => string {
  return amounts.some((cents) => Math.round(cents) % 100 !== 0) ? formatCents : formatWholeDollars;
}

/** Keep the entered line total authoritative when quantity or price is stale. */
export function syncedUnitPriceCents(estimatedCents: number, quantity: number, unitPriceCents?: number): number {
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  return unitPriceCents !== undefined && Math.round(unitPriceCents * qty) === estimatedCents
    ? unitPriceCents
    : Math.round(estimatedCents / qty);
}

export interface ProposalLine {
  id: string;
  lineType: ProposalLineType;
  name: string;
  category: BudgetCategory;
  vendor: string | null;
  status: BudgetStatus;
  note: string;
  spec: string;
  placement: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  imageUrl: string | null;
  shopUrl: string | null;
}

export interface ProposalRoom {
  roomIndex: number;
  /** "ROOM 01", "ROOM 02" and so on. */
  roomLabel: string;
  roomName: string;
  thumbnailUrl: string | null;
  products: ProposalLine[];
  laborTasks: ProposalLine[];
  productsSubtotalCents: number;
  laborSubtotalCents: number;
  roomSubtotalCents: number;
}

export interface BudgetProposal {
  meta: ProposalMeta;
  rooms: ProposalRoom[];
  productsTotalCents: number;
  laborTotalCents: number;
  subtotalCents: number;
  contingencyPct: number;
  contingencyCents: number;
  grandTotalCents: number;
  totalProductCount: number;
  totalLaborCount: number;
  totalItemCount: number;
  roomCount: number;
  roomNames: string[];
}

const roomKey = (name: string) => name.trim().toLowerCase();

/**
 * Group a budget into a client-ready proposal: one block per room in the order
 * rooms first appear, products and labor apart, then the totals.
 */
export function buildBudgetProposal(
  items: readonly BudgetItem[],
  roomThumbnails?: Record<string, string> | null,
  meta?: Partial<ProposalMeta> | null,
  now: Date = new Date(),
): BudgetProposal {
  const proposalMeta = defaultProposalMeta(meta, now);
  const thumbs = new Map<string, string>();
  for (const [name, url] of Object.entries(roomThumbnails ?? {})) {
    if (typeof url === "string" && url && !thumbs.has(roomKey(name))) thumbs.set(roomKey(name), url);
  }

  const rooms = new Map<string, ProposalRoom>();
  for (const it of items) {
    const roomName = it.room_name.trim() || "General";
    let room = rooms.get(roomName);
    if (!room) {
      const roomIndex = rooms.size + 1;
      room = {
        roomIndex,
        roomLabel: `ROOM ${String(roomIndex).padStart(2, "0")}`,
        roomName,
        thumbnailUrl: thumbs.get(roomKey(roomName)) ?? null,
        products: [],
        laborTasks: [],
        productsSubtotalCents: 0,
        laborSubtotalCents: 0,
        roomSubtotalCents: 0,
      };
      rooms.set(roomName, room);
    }
    const { note, meta: m } = decodeBudgetItemNotes(it.notes, it.category);
    const quantity = m.quantity ?? 1;
    const line: ProposalLine = {
      id: it.id,
      lineType: m.lineType,
      name: it.item_name,
      category: it.category,
      vendor: it.vendor,
      status: it.status,
      note,
      spec: m.spec ?? "",
      placement: m.placement ?? "",
      quantity,
      unitPriceCents: syncedUnitPriceCents(it.estimated_cents, quantity, m.unitPriceCents),
      // The line total is always the amount the owner entered.
      totalCents: it.estimated_cents,
      imageUrl: m.imageUrl ?? null,
      shopUrl: m.shopUrl ?? null,
    };
    if (line.lineType === "labor") {
      room.laborTasks.push(line);
      room.laborSubtotalCents += line.totalCents;
    } else {
      room.products.push(line);
      room.productsSubtotalCents += line.totalCents;
    }
    room.roomSubtotalCents += line.totalCents;
  }

  const list = [...rooms.values()];
  const productsTotalCents = list.reduce((sum, r) => sum + r.productsSubtotalCents, 0);
  const laborTotalCents = list.reduce((sum, r) => sum + r.laborSubtotalCents, 0);
  const subtotalCents = productsTotalCents + laborTotalCents;
  const contingencyPct = proposalMeta.contingencyPct;
  const contingencyCents = Math.round((subtotalCents * contingencyPct) / 100);
  const totalProductCount = list.reduce((sum, r) => sum + r.products.length, 0);
  const totalLaborCount = list.reduce((sum, r) => sum + r.laborTasks.length, 0);
  return {
    meta: proposalMeta,
    rooms: list,
    productsTotalCents,
    laborTotalCents,
    subtotalCents,
    contingencyPct,
    contingencyCents,
    grandTotalCents: subtotalCents + contingencyCents,
    totalProductCount,
    totalLaborCount,
    totalItemCount: totalProductCount + totalLaborCount,
    roomCount: list.length,
    roomNames: list.map((r) => r.roomName),
  };
}
