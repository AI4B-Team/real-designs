import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Calculator,
  Check,
  Copy,
  Download,
  ExternalLink,
  ListPlus,
  Package,
  Pencil,
  Plus,
  Printer,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";

import { productionSafeOrigin } from "@/lib/approval-link";
import type { BudgetItemResult, BudgetProposalShare, BudgetSeedResult } from "@/lib/project-budget.functions";
import type { ProjectProduct } from "@/lib/project-products";

import {
  BUDGET_CATEGORIES,
  BUDGET_LIMITS,
  BUDGET_STATUSES,
  BUDGET_STATUS_LABEL,
  DEFAULT_CONTINGENCY_PCT,
  DEFAULT_PROPOSAL_NOTES,
  NO_FILTERS,
  budgetCsvFilename,
  budgetRooms,
  budgetToCsv,
  buildBudgetProposal,
  centsToInput,
  decodeBudgetItemNotes,
  encodeBudgetItemNotes,
  filterBudgetItems,
  formatCents,
  formatWholeDollars,
  itemVariance,
  parseCurrencyToCents,
  summarizeBudget,
  validateBudgetItem,
  type BudgetCategory,
  type BudgetFilters,
  type BudgetItem,
  type BudgetItemInput,
  type BudgetProperty,
  type ProposalItemMeta,
  type ProposalLineType,
  type ProposalMeta,
} from "./budget-math";
import { ScopeBudgetProposal } from "./ScopeBudgetProposal";

/**
 * Budget workspace screen.
 *
 * A tracker for amounts the account owner enters: products, materials and
 * labor per room, shown as a visual proposal or a plain table. Nothing here
 * proposes a price; imported products carry the price the owner saved.
 */
export interface ProjectBudgetDeps {
  loadProperties(): Promise<{ properties: BudgetProperty[] }>;
  loadItems(propertyId: string): Promise<{ items: BudgetItem[] }>;
  save(input: BudgetItemInput): Promise<BudgetItemResult>;
  remove(id: string): Promise<{ ok: boolean }>;
  seed(propertyId: string): Promise<BudgetSeedResult>;
  /** Signed redesigned room photos for a property, keyed by room name. */
  loadThumbnails?(propertyId: string): Promise<{ thumbnails: Record<string, string> }>;
  /** Creates or reuses the client link for this property's proposal. */
  share?(input: {
    property_id: string;
    property_label: string;
    meta: Partial<ProposalMeta>;
  }): Promise<BudgetProposalShare>;
  /** Products the owner saved with Shop This Design. */
  savedProducts?(): ProjectProduct[];
  /** Hands the finished CSV to the browser. Replaced in tests. */
  download?(filename: string, csv: string): void;
  /** Opens the print window. Replaced in tests. */
  print?(): void;
}

type Draft = {
  id: string | null;
  lineType: ProposalLineType;
  room_name: string;
  category: string;
  item_name: string;
  spec: string;
  placement: string;
  quantity: string;
  unitPrice: string;
  estimated: string;
  actual: string;
  vendor: string;
  status: string;
  shopUrl: string;
  imageUrl: string;
  notes: string;
};

const blankDraft = (lineType: ProposalLineType, room: string): Draft => ({
  id: null,
  lineType,
  room_name: room || "General",
  category: lineType === "labor" ? "Labor & Permits" : "Other",
  item_name: "",
  spec: "",
  placement: "",
  quantity: "1",
  unitPrice: "",
  estimated: "",
  actual: "",
  vendor: "",
  status: "planned",
  shopUrl: "",
  imageUrl: "",
  notes: "",
});

const draftFrom = (it: BudgetItem): Draft => {
  const { note, meta } = decodeBudgetItemNotes(it.notes, it.category);
  const quantity = meta.quantity ?? 1;
  return {
    id: it.id,
    lineType: meta.lineType,
    room_name: it.room_name,
    category: it.category,
    item_name: it.item_name,
    spec: meta.spec ?? "",
    placement: meta.placement ?? "",
    quantity: String(quantity),
    unitPrice: centsToInput(meta.unitPriceCents ?? Math.round(it.estimated_cents / quantity)),
    estimated: centsToInput(it.estimated_cents),
    actual: centsToInput(it.actual_cents),
    vendor: it.vendor ?? "",
    status: it.status,
    shopUrl: meta.shopUrl ?? "",
    imageUrl: meta.imageUrl ?? "",
    notes: note,
  };
};

function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const errorText = (e: unknown, fallback: string) =>
  e instanceof Error && e.message && e.message.length < 160 ? e.message : fallback;

const isWebLink = (v: string) => /^https?:\/\/\S+$/i.test(v);

/* Proposal settings the owner chose for one property, kept on this device. */
type ProposalSettings = {
  preparedFor: string;
  preparedBy: string;
  targetTimeline: string;
  contingencyPct: string;
};
const SETTINGS_KEY = "rd.budgetProposal.v1.";
const blankSettings = (): ProposalSettings => ({
  preparedFor: "",
  preparedBy: "",
  targetTimeline: "3 Weeks",
  contingencyPct: String(DEFAULT_CONTINGENCY_PCT),
});

function readSettings(propertyId: string): ProposalSettings {
  const base = blankSettings();
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY + propertyId) || "null");
    if (!raw || typeof raw !== "object") return base;
    const o = raw as Record<string, unknown>;
    const text = (k: keyof ProposalSettings) => (typeof o[k] === "string" ? (o[k] as string).slice(0, 160) : base[k]);
    return {
      preparedFor: text("preparedFor"),
      preparedBy: text("preparedBy"),
      targetTimeline: text("targetTimeline") || base.targetTimeline,
      contingencyPct: text("contingencyPct") || base.contingencyPct,
    };
  } catch {
    return base;
  }
}

function writeSettings(propertyId: string, s: ProposalSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY + propertyId, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function settingsToMeta(s: ProposalSettings): Partial<ProposalMeta> {
  const pct = Number(s.contingencyPct);
  const out: Partial<ProposalMeta> = {
    targetTimeline: s.targetTimeline.trim() || "3 Weeks",
    contingencyPct:
      s.contingencyPct.trim() !== "" && Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : DEFAULT_CONTINGENCY_PCT,
  };
  // The contingency note follows the percentage the owner chose.
  if (out.contingencyPct !== DEFAULT_CONTINGENCY_PCT) {
    const pct = out.contingencyPct ?? DEFAULT_CONTINGENCY_PCT;
    out.notes = DEFAULT_PROPOSAL_NOTES.filter((n) => pct > 0 || !n.includes("Contingency")).map((n) =>
      n.replace(`${DEFAULT_CONTINGENCY_PCT}%`, `${pct}%`),
    );
  }
  if (s.preparedFor.trim()) out.preparedFor = s.preparedFor.trim();
  if (s.preparedBy.trim()) out.preparedBy = s.preparedBy.trim();
  return out;
}

const productPriceCents = (p: ProjectProduct): number => {
  const price = p.salePrice ?? p.regularPrice;
  return typeof price === "number" && Number.isFinite(price) && price > 0 ? Math.round(price * 100) : 0;
};

const productLink = (p: ProjectProduct) => p.affiliateUrl || p.productUrl || "";

function productCategory(p: ProjectProduct): BudgetCategory {
  const text = `${p.detectedCategory ?? ""} ${p.category ?? ""}`.toLowerCase();
  if (/light|lamp|sconce|chandelier|pendant/.test(text)) return "Lighting";
  if (/floor|rug|carpet/.test(text)) return "Flooring";
  if (/paint|wallpaper/.test(text)) return "Paint & Finishes";
  return "Furniture & Staging";
}

/** Turn one saved Shop This Design product into a budget line. */
export function productToBudgetInput(p: ProjectProduct, propertyId: string): BudgetItemInput {
  const quantity = Number.isFinite(p.quantity) && p.quantity > 0 ? Math.round(p.quantity) : 1;
  const unitPriceCents = productPriceCents(p);
  const spec = [p.brand, p.finish, (p.colors ?? [])[0], (p.materials ?? [])[0]]
    .filter((v): v is string => typeof v === "string" && !!v.trim())
    .join(", ")
    .slice(0, 200);
  const meta: ProposalItemMeta = { lineType: "product", quantity, unitPriceCents };
  if (spec) meta.spec = spec;
  if (p.detectedCategory) meta.placement = String(p.detectedCategory).slice(0, 80);
  const image = (p.images ?? [])[0];
  if (image && isWebLink(image)) meta.imageUrl = image;
  const link = productLink(p);
  if (isWebLink(link)) meta.shopUrl = link;
  return {
    id: null,
    property_id: propertyId,
    room_name: (p.roomLabel || "General").slice(0, BUDGET_LIMITS.room),
    category: productCategory(p),
    item_name: (p.name || "Product").slice(0, BUDGET_LIMITS.item),
    estimated_cents: unitPriceCents * quantity,
    actual_cents: null,
    vendor: p.merchant ? p.merchant.slice(0, BUDGET_LIMITS.vendor) : null,
    status: "planned",
    notes: encodeBudgetItemNotes(null, meta),
  };
}

/** The written note, or the spec when there is no note, for the table view. */
function lineDetail(it: BudgetItem): string {
  const { note, meta } = decodeBudgetItemNotes(it.notes, it.category);
  return note || meta.spec || "";
}

type ViewMode = "visual" | "table";

export function ProjectBudgetView(deps: ProjectBudgetDeps) {
  const { loadProperties, loadItems, save, remove, seed, loadThumbnails } = deps;
  const uid = useId();
  const [properties, setProperties] = useState<BudgetProperty[] | null>(null);
  const [propertyId, setPropertyId] = useState("");
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [loadingItems, setLoadingItems] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState<BudgetFilters>(NO_FILTERS);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [view, setView] = useState<ViewMode>("visual");
  const [settings, setSettings] = useState<ProposalSettings>(blankSettings);
  const [showDetails, setShowDetails] = useState(false);
  const [importing, setImporting] = useState<ProjectProduct[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [importError, setImportError] = useState("");
  const [share, setShare] = useState<{ url: string; copied: boolean } | null>(null);
  const [sharing, setSharing] = useState(false);
  const firstField = useRef<HTMLInputElement | null>(null);
  const request = useRef(0);

  const fetchProperties = useCallback(async () => {
    setError("");
    try {
      const res = await loadProperties();
      setProperties(res.properties);
      setPropertyId((cur) =>
        res.properties.some((p) => p.id === cur) ? cur : (res.properties[0]?.id ?? ""),
      );
    } catch (e) {
      setProperties([]);
      setError(errorText(e, "Could not load your properties."));
    }
  }, [loadProperties]);

  useEffect(() => {
    void fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    setShare(null);
    setShowDetails(false);
    setThumbs({});
    if (!propertyId) {
      setItems([]);
      return;
    }
    setSettings(readSettings(propertyId));
    const mine = ++request.current;
    setLoadingItems(true);
    setFilters(NO_FILTERS);
    setConfirmDelete("");
    setNotice("");
    loadItems(propertyId)
      .then((res) => {
        if (mine !== request.current) return;
        setItems(res.items);
        setError("");
      })
      .catch((e) => {
        if (mine !== request.current) return;
        setItems([]);
        setError(errorText(e, "Could not load this budget."));
      })
      .finally(() => {
        if (mine === request.current) setLoadingItems(false);
      });
    // Room photos are decoration: the budget still loads without them.
    loadThumbnails?.(propertyId)
      .then((res) => {
        if (mine === request.current) setThumbs(res.thumbnails ?? {});
      })
      .catch(() => undefined);
  }, [propertyId, loadItems, loadThumbnails]);

  const modalOpen = draft !== null || importing !== null;
  useEffect(() => {
    if (!modalOpen) return;
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || busy) return;
      setDraft(null);
      setImporting(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, busy]);

  const property = properties?.find((p) => p.id === propertyId) ?? null;
  const summary = useMemo(() => summarizeBudget(items), [items]);
  const rooms = useMemo(() => budgetRooms(items), [items]);
  const shown = useMemo(() => filterBudgetItems(items, filters), [items, filters]);
  const shownSummary = useMemo(() => summarizeBudget(shown), [shown]);
  const filtered = !!(filters.room || filters.category || filters.status);
  const proposalMeta = useMemo(() => settingsToMeta(settings), [settings]);
  const proposal = useMemo(() => buildBudgetProposal(items, thumbs, proposalMeta), [items, thumbs, proposalMeta]);
  const importedLinks = useMemo(() => {
    const out = new Set<string>();
    for (const it of items) {
      const link = decodeBudgetItemNotes(it.notes, it.category).meta.shopUrl;
      if (link) out.add(`${it.room_name.trim().toLowerCase()}|${link}`);
    }
    return out;
  }, [items]);

  const openAdd = (lineType: ProposalLineType = "product", room = "") => {
    setFormError("");
    setDraft(blankDraft(lineType, room || filters.room));
  };
  const openEdit = (it: BudgetItem) => {
    setFormError("");
    setDraft(draftFrom(it));
  };
  const editById = (id: string) => {
    const it = items.find((i) => i.id === id);
    if (it) openEdit(it);
  };

  const updateSetting = (key: keyof ProposalSettings, value: string) =>
    setSettings((cur) => {
      const next = { ...cur, [key]: value };
      if (propertyId) writeSettings(propertyId, next);
      return next;
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft || !propertyId || busy) return;
    const product = draft.lineType === "product";
    let estimated: number | null;
    const meta: ProposalItemMeta = { lineType: draft.lineType };
    if (draft.spec.trim()) meta.spec = draft.spec.trim();
    if (product) {
      const quantity = Number(draft.quantity.trim() || "1");
      if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100000)
        return setFormError("Enter A Valid Quantity.");
      const unit = draft.unitPrice.trim() === "" ? 0 : parseCurrencyToCents(draft.unitPrice);
      if (unit === null) return setFormError("Enter A Valid Unit Price.");
      const shopUrl = draft.shopUrl.trim();
      const imageUrl = draft.imageUrl.trim();
      if (shopUrl && !isWebLink(shopUrl)) return setFormError("Enter A Full Shop Link Starting With https://");
      if (imageUrl && !isWebLink(imageUrl)) return setFormError("Enter A Full Image Link Starting With https://");
      estimated = Math.round(unit * quantity);
      meta.quantity = quantity;
      meta.unitPriceCents = unit;
      if (draft.placement.trim()) meta.placement = draft.placement.trim();
      if (shopUrl) meta.shopUrl = shopUrl;
      if (imageUrl) meta.imageUrl = imageUrl;
    } else {
      estimated = draft.estimated.trim() === "" ? 0 : parseCurrencyToCents(draft.estimated);
      if (estimated === null) return setFormError("Enter A Valid Labor Amount.");
    }
    const actual = draft.actual.trim() === "" ? null : parseCurrencyToCents(draft.actual);
    if (draft.actual.trim() !== "" && actual === null)
      return setFormError("Enter A Valid Actual Amount.");
    const input: BudgetItemInput = {
      id: draft.id,
      property_id: propertyId,
      room_name: draft.room_name,
      category: draft.category,
      item_name: draft.item_name,
      estimated_cents: estimated,
      actual_cents: actual,
      vendor: draft.vendor.trim() || null,
      status: draft.status,
      notes: encodeBudgetItemNotes(draft.notes, meta),
    };
    const checked = validateBudgetItem(input);
    if (!checked.ok) return setFormError(checked.error);
    setBusy(true);
    setFormError("");
    try {
      const res = await save(input);
      if (!res.ok) return setFormError(res.message);
      setItems((cur) =>
        cur.some((i) => i.id === res.item.id)
          ? cur.map((i) => (i.id === res.item.id ? res.item : i))
          : [...cur, res.item],
      );
      setNotice(draft.id ? "Item Updated." : "Item Added.");
      setDraft(null);
    } catch (err) {
      setFormError(errorText(err, "Could not save that item."));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    if (confirmDelete !== id) return setConfirmDelete(id);
    setBusy(true);
    try {
      await remove(id);
      setItems((cur) => cur.filter((i) => i.id !== id));
      setNotice("Item Deleted.");
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not delete that item."));
    } finally {
      setBusy(false);
      setConfirmDelete("");
    }
  }

  async function onSeed() {
    if (!propertyId || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await seed(propertyId);
      if (!res.ok) return setError(res.message);
      setItems(res.items);
      setView("table");
      setNotice("Starter Template Loaded. Enter Your Own Amounts For Each Line.");
    } catch (err) {
      setError(errorText(err, "Could not load the starter template."));
    } finally {
      setBusy(false);
    }
  }

  function onExport() {
    if (!property || !items.length) return;
    (deps.download ?? downloadCsv)(budgetCsvFilename(property.label), budgetToCsv(items));
  }

  function onPrint() {
    if (!items.length) return;
    const run = deps.print ?? (() => window.print());
    if (view === "visual") return run();
    // The PDF is always the visual proposal, so switch to it first.
    setView("visual");
    setTimeout(run, 80);
  }

  function openImport() {
    setImportError("");
    setPicked(new Set());
    const all = deps.savedProducts?.() ?? [];
    // Products saved for this property come first.
    setImporting([...all].sort((a, b) => Number(b.propertyId === propertyId) - Number(a.propertyId === propertyId)));
  }

  const alreadyImported = (p: ProjectProduct) =>
    !!productLink(p) && importedLinks.has(`${(p.roomLabel || "General").trim().toLowerCase()}|${productLink(p)}`);

  async function onImport() {
    if (!importing || !propertyId || busy || !picked.size) return;
    setBusy(true);
    setImportError("");
    let added = 0;
    try {
      for (const p of importing) {
        if (!picked.has(p.recordId)) continue;
        const res = await save(productToBudgetInput(p, propertyId));
        if (!res.ok) {
          setImportError(res.message);
          break;
        }
        added++;
        setItems((cur) => [...cur, res.item]);
        setPicked((cur) => {
          const next = new Set(cur);
          next.delete(p.recordId);
          return next;
        });
      }
      if (added) {
        setNotice(`${added} ${added === 1 ? "Product" : "Products"} Imported.`);
        setView("visual");
      }
      if (added && picked.size === added) setImporting(null);
    } catch (err) {
      setImportError(errorText(err, "Could not import those products."));
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  }

  async function onShare() {
    if (!property || !items.length || sharing || !deps.share) return;
    setSharing(true);
    setError("");
    try {
      const res = await deps.share({ property_id: property.id, property_label: property.label, meta: proposalMeta });
      const url = productionSafeOrigin(window.location.origin) + res.share_path;
      setShare({ url, copied: await copyLink(url) });
    } catch (err) {
      setError(errorText(err, "Could Not Share This Proposal."));
    } finally {
      setSharing(false);
    }
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  const setType = (lineType: ProposalLineType) =>
    setDraft((d) => {
      if (!d || d.lineType === lineType) return d;
      const category =
        lineType === "labor" && d.category === "Other"
          ? "Labor & Permits"
          : lineType === "product" && d.category === "Labor & Permits"
            ? "Other"
            : d.category;
      return { ...d, lineType, category };
    });

  const varianceClass = (v: number | null) => (v === null || v === 0 ? "" : v < 0 ? " pb-over" : " pb-under");
  const ready = properties !== null;
  const hasProperty = !!property;
  const hasItems = items.length > 0;
  const empty = hasProperty && !loadingItems && !hasItems;
  const visual = hasItems && view === "visual";
  const draftTotal =
    draft && draft.lineType === "product"
      ? (() => {
          const q = Number(draft.quantity.trim() || "1");
          const u = draft.unitPrice.trim() === "" ? 0 : parseCurrencyToCents(draft.unitPrice);
          return Number.isFinite(q) && q > 0 && u !== null ? formatWholeDollars(Math.round(q * u)) : "";
        })()
      : "";

  return (
    <section className={"pb-root" + (visual ? " pb-visual" : "")} aria-labelledby={`${uid}-title`}>
      <header className="pb-head">
        <div className="pb-head-t">
          <h2 id={`${uid}-title`}>Budget</h2>
          <p className="pb-sub">
            Build a visual scope of work and budget for each property, room by room, with every product, quantity and
            labor task. Every amount is one you enter or import from your own saved products, so the totals always
            reflect your real numbers.
          </p>
        </div>
        <div className="pb-bar">
          <label className="pb-prop">
            <span>Property</span>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              disabled={!properties?.length}
              aria-label="Property"
            >
              {!properties?.length ? (
                <option value="">{ready ? "No Properties Yet" : "Loading Properties"}</option>
              ) : null}
              {(properties ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          {hasItems ? (
            <div className="pb-seg" role="group" aria-label="Budget View">
              <button type="button" aria-pressed={view === "visual"} onClick={() => setView("visual")}>
                Visual Proposal
              </button>
              <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>
                Table View
              </button>
            </div>
          ) : null}
          <div className="pb-actions">
            <button type="button" className="btn btn-ghost btn-xs" onClick={openImport} disabled={!hasProperty}>
              <ShoppingBag aria-hidden="true" />
              Import Products
            </button>
            <button type="button" className="btn btn-primary btn-xs" onClick={() => openAdd()} disabled={!hasProperty}>
              <Plus aria-hidden="true" />
              Add Item
            </button>
            {empty ? (
              <button type="button" className="btn btn-ghost btn-xs" onClick={onSeed} disabled={busy}>
                <ListPlus aria-hidden="true" />
                Load Starter Template
              </button>
            ) : null}
            <button type="button" className="btn btn-ghost btn-xs" onClick={onPrint} disabled={!hasItems}>
              <Printer aria-hidden="true" />
              Export PDF
            </button>
            <button
              type="button"
              className="btn btn-dark btn-xs"
              onClick={onShare}
              disabled={!hasItems || sharing || !deps.share}
            >
              <Share2 aria-hidden="true" />
              {sharing ? "Sharing" : "Share Proposal"}
            </button>
          </div>
        </div>
      </header>

      {error ? (
        <p className="pb-msg pb-msg-err" role="alert">
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <p className="pb-msg pb-msg-ok" role="status">
          {notice}
        </p>
      ) : null}

      {share ? (
        <div className="pb-share" role="status">
          <div className="pb-share-t">
            <b>{share.copied ? "Client Link Copied" : "Client Link Ready"}</b>
            <span>Your client can review, approve or request revisions without an account.</span>
          </div>
          <input type="text" readOnly value={share.url} aria-label="Client Link" onFocus={(e) => e.target.select()} />
          <div className="pb-share-a">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={async () => {
                const copied = await copyLink(share.url);
                setShare((cur) => (cur ? { ...cur, copied } : cur));
              }}
            >
              {share.copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {share.copied ? "Copied" : "Copy Link"}
            </button>
            <a className="btn btn-primary btn-xs" href={share.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              Open Client Link
            </a>
            <button type="button" className="pb-x" onClick={() => setShare(null)} aria-label="Dismiss">
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {ready && !properties.length && !error ? (
        <div className="pb-empty">
          <Calculator aria-hidden="true" />
          <h3>Add A Property To Start A Budget</h3>
          <p>Each budget belongs to one property. Create a property first, then come back here.</p>
          <a className="btn btn-dark btn-xs" href="#v-props">
            Open Properties
          </a>
        </div>
      ) : null}

      {hasProperty && visual ? (
        <>
          {showDetails ? (
            <div className="pb-details" role="group" aria-label="Proposal Details">
              <label className="pb-f">
                <span>Prepared For</span>
                <input
                  type="text"
                  value={settings.preparedFor}
                  maxLength={120}
                  onChange={(e) => updateSetting("preparedFor", e.target.value)}
                  placeholder="Client Name"
                />
              </label>
              <label className="pb-f">
                <span>Prepared By</span>
                <input
                  type="text"
                  value={settings.preparedBy}
                  maxLength={120}
                  onChange={(e) => updateSetting("preparedBy", e.target.value)}
                  placeholder="Your Name Or Company"
                />
              </label>
              <label className="pb-f">
                <span>Target Timeline</span>
                <input
                  type="text"
                  value={settings.targetTimeline}
                  maxLength={40}
                  onChange={(e) => updateSetting("targetTimeline", e.target.value)}
                  placeholder="3 Weeks"
                />
              </label>
              <label className="pb-f">
                <span>Contingency (%)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={settings.contingencyPct}
                  maxLength={5}
                  onChange={(e) => updateSetting("contingencyPct", e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="10"
                />
              </label>
            </div>
          ) : null}
          <ScopeBudgetProposal
            propertyTitle={property.label}
            proposal={proposal}
            mode="app"
            onEditItem={editById}
            onDeleteItem={(id) => void onDelete(id)}
            confirmDeleteId={confirmDelete}
            onAddProductToRoom={(room) => openAdd("product", room)}
            onAddLaborToRoom={(room) => openAdd("labor", room)}
            actionSlot={
              <button
                type="button"
                className="sbp-btn sbp-btn-line"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
              >
                <SlidersHorizontal aria-hidden="true" />
                Proposal Details
              </button>
            }
          />
        </>
      ) : null}

      {hasProperty && !visual ? (
        <>
          <div className="pb-kpis">
            <div className="pb-kpi">
              <span>Total Estimated</span>
              <b>{formatCents(summary.totalEstimated)}</b>
              <small>
                {summary.itemCount} {summary.itemCount === 1 ? "line item" : "line items"}
              </small>
            </div>
            <div className="pb-kpi">
              <span>Total Actual</span>
              <b>{formatCents(summary.totalActual)}</b>
              <small>
                {summary.actualCount} of {summary.itemCount} with an actual amount
              </small>
            </div>
            <div className="pb-kpi">
              <span>Remaining / Variance</span>
              <b className={summary.remaining < 0 ? "pb-over" : ""}>{formatCents(summary.remaining)}</b>
              <small className={varianceClass(summary.actualCount ? summary.variance : null).trim()}>
                {!summary.actualCount
                  ? "No actual amounts entered yet"
                  : summary.variance === 0
                    ? "On estimate for lines with actuals"
                    : `${formatCents(Math.abs(summary.variance))} ${summary.variance < 0 ? "over" : "under"} on lines with actuals`}
              </small>
            </div>
            <div className="pb-kpi">
              <span>Items Completed</span>
              <b>
                {summary.completedCount} / {summary.itemCount}
              </b>
              <small>
                {summary.itemCount
                  ? `${Math.round((summary.completedCount / summary.itemCount) * 100)}% complete`
                  : "Nothing to complete yet"}
              </small>
            </div>
          </div>

          {summary.byCategory.length ? (
            <div className="card pb-cats">
              <div className="card-h">
                <div>
                  <h3>Category Breakdown</h3>
                  <div className="sub">Estimated against actual, by category</div>
                </div>
              </div>
              <ul className="pb-cat-list">
                {summary.byCategory.map((c) => {
                  const share = summary.totalEstimated
                    ? Math.round((c.estimated_cents / summary.totalEstimated) * 100)
                    : 0;
                  return (
                    <li key={c.category}>
                      <button
                        type="button"
                        className={"pb-cat" + (filters.category === c.category ? " is-on" : "")}
                        aria-pressed={filters.category === c.category}
                        onClick={() =>
                          setFilters((f) => ({
                            ...f,
                            category: f.category === c.category ? "" : c.category,
                          }))
                        }
                      >
                        <span className="pb-cat-n">
                          <b>{c.category}</b>
                          <i>
                            {c.count} {c.count === 1 ? "item" : "items"}
                          </i>
                        </span>
                        <span className="pb-cat-bar" aria-hidden="true">
                          <span style={{ width: `${share}%` }} />
                        </span>
                        <span className="pb-cat-v">
                          <b>{formatCents(c.estimated_cents)}</b>
                          <i>{formatCents(c.actual_cents)} actual</i>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          <div className="card pb-table-card">
            <div className="card-h">
              <div>
                <h3>Line Items</h3>
                <div className="sub">
                  {filtered
                    ? `Showing ${shown.length} of ${items.length}, ${formatCents(shownSummary.totalEstimated)} estimated`
                    : `${items.length} ${items.length === 1 ? "line item" : "line items"}`}
                </div>
              </div>
              <div className="pb-filters">
                <select
                  aria-label="Filter By Room"
                  value={filters.room}
                  onChange={(e) => setFilters((f) => ({ ...f, room: e.target.value }))}
                >
                  <option value="">All Rooms</option>
                  {rooms.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter By Category"
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                >
                  <option value="">All Categories</option>
                  {BUDGET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter By Status"
                  value={filters.status}
                  onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="">All Statuses</option>
                  {BUDGET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {BUDGET_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
                {filtered ? (
                  <button type="button" className="pb-link" onClick={() => setFilters(NO_FILTERS)}>
                    Clear Filters
                  </button>
                ) : null}
                <button type="button" className="btn btn-ghost btn-xs" onClick={onExport} disabled={!hasItems}>
                  <Download aria-hidden="true" />
                  Export CSV
                </button>
              </div>
            </div>

            {loadingItems ? (
              <p className="pb-state">Loading Budget</p>
            ) : empty ? (
              <div className="pb-empty pb-empty-in">
                <Calculator aria-hidden="true" />
                <h3>No Line Items Yet</h3>
                <p>
                  Add your first line, or load the starter template for a ready checklist of common
                  line items. Template amounts start at $0.00 so you can enter your own quotes.
                </p>
                <div className="pb-empty-a">
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => openAdd()}>
                    <Plus aria-hidden="true" />
                    Add Item
                  </button>
                  <button type="button" className="btn btn-ghost btn-xs" onClick={onSeed} disabled={busy}>
                    <ListPlus aria-hidden="true" />
                    Load Starter Template
                  </button>
                </div>
              </div>
            ) : !shown.length ? (
              <p className="pb-state">No Line Items Match These Filters</p>
            ) : (
              <table className="pb-table">
                <thead>
                  <tr>
                    <th scope="col">Room</th>
                    <th scope="col">Category</th>
                    <th scope="col">Item Name</th>
                    <th scope="col">Vendor</th>
                    <th scope="col" className="pb-status">
                      Status
                    </th>
                    <th scope="col" className="pb-num">
                      Estimated
                    </th>
                    <th scope="col" className="pb-num">
                      Actual
                    </th>
                    <th scope="col" className="pb-num">
                      Variance
                    </th>
                    <th scope="col" className="pb-act">
                      <span className="pb-sr">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((it) => {
                    const v = itemVariance(it);
                    return (
                      <tr key={it.id}>
                        <td data-label="Room">{it.room_name}</td>
                        <td data-label="Category">{it.category}</td>
                        <td data-label="Item Name" className="pb-item">
                          <b>{it.item_name}</b>
                          {lineDetail(it) ? <small>{lineDetail(it)}</small> : null}
                        </td>
                        <td data-label="Vendor">{it.vendor || <span className="pb-dim">None</span>}</td>
                        <td data-label="Status" className="pb-status">
                          <span className={`pb-pill pb-s-${it.status}`}>{BUDGET_STATUS_LABEL[it.status]}</span>
                        </td>
                        <td data-label="Estimated" className="pb-num">
                          {formatCents(it.estimated_cents)}
                        </td>
                        <td data-label="Actual" className="pb-num">
                          {it.actual_cents === null ? (
                            <span className="pb-dim">Not Entered</span>
                          ) : (
                            formatCents(it.actual_cents)
                          )}
                        </td>
                        <td data-label="Variance" className={"pb-num" + varianceClass(v)}>
                          {v === null ? <span className="pb-dim">Pending</span> : formatCents(v)}
                        </td>
                        <td className="pb-act">
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => openEdit(it)}
                            aria-label={`Edit ${it.item_name}`}
                          >
                            <Pencil aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            className={"btn btn-xs " + (confirmDelete === it.id ? "btn-primary" : "btn-ghost")}
                            onClick={() => onDelete(it.id)}
                            onBlur={() => setConfirmDelete((c) => (c === it.id ? "" : c))}
                            disabled={busy}
                            aria-label={
                              confirmDelete === it.id
                                ? `Confirm Delete ${it.item_name}`
                                : `Delete ${it.item_name}`
                            }
                          >
                            <Trash2 aria-hidden="true" />
                            {confirmDelete === it.id ? "Confirm Delete" : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={5}>
                      {filtered ? "Filtered Total" : "Total"}
                    </th>
                    <td data-label="Estimated" className="pb-num">
                      {formatCents(shownSummary.totalEstimated)}
                    </td>
                    <td data-label="Actual" className="pb-num">
                      {formatCents(shownSummary.totalActual)}
                    </td>
                    <td
                      data-label="Variance"
                      className={"pb-num" + varianceClass(shownSummary.actualCount ? shownSummary.variance : null)}
                    >
                      {shownSummary.actualCount ? formatCents(shownSummary.variance) : ""}
                    </td>
                    <td className="pb-act" />
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </>
      ) : null}

      {draft ? (
        <div
          className="pb-modal"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setDraft(null);
          }}
        >
          <form
            className="pb-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-form`}
            onSubmit={submit}
            noValidate
          >
            <div className="pb-box-h">
              <b id={`${uid}-form`}>{draft.id ? "Edit Item" : "Add Item"}</b>
              <button type="button" className="pb-x" onClick={() => setDraft(null)} aria-label="Close" disabled={busy}>
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="pb-box-b">
              <div className="pb-seg pb-wide" role="group" aria-label="Item Type">
                <button type="button" aria-pressed={draft.lineType === "product"} onClick={() => setType("product")}>
                  Product / Material
                </button>
                <button type="button" aria-pressed={draft.lineType === "labor"} onClick={() => setType("labor")}>
                  Labor & Installation
                </button>
              </div>
              <label className="pb-f pb-wide">
                <span>{draft.lineType === "labor" ? "Task Title" : "Item Name"}</span>
                <input
                  ref={firstField}
                  type="text"
                  value={draft.item_name}
                  maxLength={BUDGET_LIMITS.item}
                  onChange={(e) => set("item_name", e.target.value)}
                  placeholder={draft.lineType === "labor" ? "Install Cabinets And Hardware" : "Quartz Countertops"}
                />
              </label>
              <label className="pb-f pb-wide">
                <span>{draft.lineType === "labor" ? "Scope Details" : "Spec"}</span>
                <input
                  type="text"
                  value={draft.spec}
                  maxLength={200}
                  onChange={(e) => set("spec", e.target.value)}
                  placeholder={
                    draft.lineType === "labor" ? "What The Work Includes" : "Finish, Size, Color Or Model"
                  }
                />
              </label>
              <label className="pb-f">
                <span>Room Name</span>
                <input
                  type="text"
                  value={draft.room_name}
                  maxLength={BUDGET_LIMITS.room}
                  onChange={(e) => set("room_name", e.target.value)}
                  placeholder="General"
                />
              </label>
              <label className="pb-f">
                <span>Category</span>
                <select value={draft.category} onChange={(e) => set("category", e.target.value)}>
                  {BUDGET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              {draft.lineType === "product" ? (
                <>
                  <label className="pb-f">
                    <span>Placement</span>
                    <input
                      type="text"
                      value={draft.placement}
                      maxLength={80}
                      onChange={(e) => set("placement", e.target.value)}
                      placeholder="Island, North Wall"
                    />
                  </label>
                  <label className="pb-f">
                    <span>Retailer</span>
                    <input
                      type="text"
                      value={draft.vendor}
                      maxLength={BUDGET_LIMITS.vendor}
                      onChange={(e) => set("vendor", e.target.value)}
                      placeholder="Store Or Supplier"
                    />
                  </label>
                  <label className="pb-f">
                    <span>Quantity</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.quantity}
                      onChange={(e) => set("quantity", e.target.value)}
                      placeholder="1"
                    />
                  </label>
                  <label className="pb-f">
                    <span>Unit Price ($)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.unitPrice}
                      onChange={(e) => set("unitPrice", e.target.value)}
                      placeholder="0.00"
                    />
                  </label>
                  <label className="pb-f pb-wide">
                    <span>Shop Link URL</span>
                    <input
                      type="url"
                      value={draft.shopUrl}
                      maxLength={500}
                      onChange={(e) => set("shopUrl", e.target.value)}
                      placeholder="https://"
                    />
                  </label>
                  <label className="pb-f pb-wide">
                    <span>Image URL</span>
                    <input
                      type="url"
                      value={draft.imageUrl}
                      maxLength={500}
                      onChange={(e) => set("imageUrl", e.target.value)}
                      placeholder="https://"
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="pb-f">
                    <span>Labor Amount ($)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draft.estimated}
                      onChange={(e) => set("estimated", e.target.value)}
                      placeholder="0.00"
                    />
                  </label>
                  <label className="pb-f">
                    <span>Contractor / Vendor</span>
                    <input
                      type="text"
                      value={draft.vendor}
                      maxLength={BUDGET_LIMITS.vendor}
                      onChange={(e) => set("vendor", e.target.value)}
                      placeholder="Contractor Or Crew"
                    />
                  </label>
                </>
              )}
              <label className="pb-f">
                <span>Status</span>
                <select value={draft.status} onChange={(e) => set("status", e.target.value)}>
                  {BUDGET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {BUDGET_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="pb-f">
                <span>Actual Amount ($), Optional</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft.actual}
                  onChange={(e) => set("actual", e.target.value)}
                  placeholder="Leave Blank Until Paid"
                />
              </label>
              <label className="pb-f pb-wide">
                <span>Notes</span>
                <textarea
                  value={draft.notes}
                  maxLength={1000}
                  rows={2}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </label>
              {draftTotal ? (
                <p className="pb-line-total pb-wide">
                  <span>Line Total</span>
                  <b>{draftTotal}</b>
                </p>
              ) : null}
              {formError ? (
                <p className="pb-msg pb-msg-err pb-wide" role="alert">
                  {formError}
                </p>
              ) : null}
            </div>
            <div className="pb-box-f">
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => setDraft(null)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-xs" disabled={busy}>
                {busy ? "Saving" : draft.id ? "Save Changes" : "Add Item"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {importing ? (
        <div
          className="pb-modal"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setImporting(null);
          }}
        >
          <div className="pb-box" role="dialog" aria-modal="true" aria-labelledby={`${uid}-import`}>
            <div className="pb-box-h">
              <b id={`${uid}-import`}>Import Products</b>
              <button
                type="button"
                className="pb-x"
                onClick={() => setImporting(null)}
                aria-label="Close"
                disabled={busy}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="pb-box-b pb-import">
              {importing.length === 0 ? (
                <div className="pb-empty pb-empty-in pb-wide">
                  <Package aria-hidden="true" />
                  <h3>No Saved Products Yet</h3>
                  <p>
                    Save products with Shop This Design on any redesigned room, then import them here with their
                    retailer, quantity and price.
                  </p>
                  <a className="btn btn-dark btn-xs" href="#v-products" onClick={() => setImporting(null)}>
                    Open Products
                  </a>
                </div>
              ) : (
                <>
                  <p className="pb-import-sub pb-wide">
                    Choose the products you saved with Shop This Design. Each one becomes a product line in its room,
                    with the price you saved.
                  </p>
                  <ul className="pb-import-list pb-wide">
                    {importing.map((p) => {
                      const done = alreadyImported(p);
                      const cents = productPriceCents(p);
                      const img = (p.images ?? [])[0];
                      return (
                        <li key={p.recordId}>
                          <label className={done ? "is-done" : ""}>
                            <input
                              type="checkbox"
                              checked={picked.has(p.recordId)}
                              disabled={done || busy}
                              onChange={(e) =>
                                setPicked((cur) => {
                                  const next = new Set(cur);
                                  if (e.target.checked) next.add(p.recordId);
                                  else next.delete(p.recordId);
                                  return next;
                                })
                              }
                              aria-label={`Import ${p.name}`}
                            />
                            {img && isWebLink(img) ? (
                              <img src={img} alt="" loading="lazy" />
                            ) : (
                              <span className="pb-import-ph" aria-hidden="true">
                                <Package />
                              </span>
                            )}
                            <span className="pb-import-t">
                              <b>{p.name}</b>
                              <small>
                                {[p.merchant, p.roomLabel || "General", p.propertyId !== propertyId ? p.propertyLabel : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </small>
                            </span>
                            <span className="pb-import-p">
                              {done ? (
                                <i>Already Imported</i>
                              ) : cents ? (
                                <b>
                                  {formatWholeDollars(cents)}
                                  {p.quantity > 1 ? <small> × {p.quantity}</small> : null}
                                </b>
                              ) : (
                                <i>No Price Saved</i>
                              )}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {importError ? (
                <p className="pb-msg pb-msg-err pb-wide" role="alert">
                  {importError}
                </p>
              ) : null}
            </div>
            {importing.length ? (
              <div className="pb-box-f">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setImporting(null)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={() => void onImport()}
                  disabled={busy || !picked.size}
                >
                  {busy ? "Importing" : picked.size ? `Import Selected (${picked.size})` : "Import Selected"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
