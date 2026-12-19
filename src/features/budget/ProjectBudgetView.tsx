import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Calculator, Download, ListPlus, Pencil, Plus, Trash2, X } from "lucide-react";

import type { BudgetItemResult, BudgetSeedResult } from "@/lib/project-budget.functions";

import {
  BUDGET_CATEGORIES,
  BUDGET_LIMITS,
  BUDGET_STATUSES,
  BUDGET_STATUS_LABEL,
  NO_FILTERS,
  budgetCsvFilename,
  budgetRooms,
  budgetToCsv,
  centsToInput,
  filterBudgetItems,
  formatCents,
  itemVariance,
  parseCurrencyToCents,
  summarizeBudget,
  validateBudgetItem,
  type BudgetFilters,
  type BudgetItem,
  type BudgetItemInput,
  type BudgetProperty,
} from "./budget-math";

/**
 * Project Budget workspace screen.
 *
 * A tracker for amounts the account owner enters: estimates, actual spend and
 * status per line, grouped by property. Nothing here proposes a price.
 */
export interface ProjectBudgetDeps {
  loadProperties(): Promise<{ properties: BudgetProperty[] }>;
  loadItems(propertyId: string): Promise<{ items: BudgetItem[] }>;
  save(input: BudgetItemInput): Promise<BudgetItemResult>;
  remove(id: string): Promise<{ ok: boolean }>;
  seed(propertyId: string): Promise<BudgetSeedResult>;
  /** Hands the finished CSV to the browser. Replaced in tests. */
  download?(filename: string, csv: string): void;
}

type Draft = {
  id: string | null;
  room_name: string;
  category: string;
  item_name: string;
  estimated: string;
  actual: string;
  vendor: string;
  status: string;
  notes: string;
};

const blankDraft = (): Draft => ({
  id: null,
  room_name: "General",
  category: "Other",
  item_name: "",
  estimated: "",
  actual: "",
  vendor: "",
  status: "planned",
  notes: "",
});

const draftFrom = (it: BudgetItem): Draft => ({
  id: it.id,
  room_name: it.room_name,
  category: it.category,
  item_name: it.item_name,
  estimated: centsToInput(it.estimated_cents),
  actual: centsToInput(it.actual_cents),
  vendor: it.vendor ?? "",
  status: it.status,
  notes: it.notes ?? "",
});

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

export function ProjectBudgetView(deps: ProjectBudgetDeps) {
  const { loadProperties, loadItems, save, remove, seed } = deps;
  const uid = useId();
  const [properties, setProperties] = useState<BudgetProperty[] | null>(null);
  const [propertyId, setPropertyId] = useState("");
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState<BudgetFilters>(NO_FILTERS);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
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
    if (!propertyId) {
      setItems([]);
      return;
    }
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
  }, [propertyId, loadItems]);

  useEffect(() => {
    if (!draft) return;
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setDraft(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // Focus moves only when the window opens, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft === null, busy]);

  const property = properties?.find((p) => p.id === propertyId) ?? null;
  const summary = useMemo(() => summarizeBudget(items), [items]);
  const rooms = useMemo(() => budgetRooms(items), [items]);
  const shown = useMemo(() => filterBudgetItems(items, filters), [items, filters]);
  const shownSummary = useMemo(() => summarizeBudget(shown), [shown]);
  const filtered = !!(filters.room || filters.category || filters.status);

  const openAdd = () => {
    setFormError("");
    setDraft({ ...blankDraft(), room_name: filters.room || "General" });
  };
  const openEdit = (it: BudgetItem) => {
    setFormError("");
    setDraft(draftFrom(it));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft || !propertyId || busy) return;
    const estimated = draft.estimated.trim() === "" ? 0 : parseCurrencyToCents(draft.estimated);
    if (estimated === null) return setFormError("Enter A Valid Estimated Amount.");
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
      notes: draft.notes.trim() || null,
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
      setNotice(draft.id ? "Line Item Updated." : "Line Item Added.");
      setDraft(null);
    } catch (err) {
      setFormError(errorText(err, "Could not save that line item."));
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
      setNotice("Line Item Deleted.");
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not delete that line item."));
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

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const varianceClass = (v: number | null) => (v === null || v === 0 ? "" : v < 0 ? " pb-over" : " pb-under");
  const ready = properties !== null;
  const hasProperty = !!property;
  const empty = hasProperty && !loadingItems && items.length === 0;

  return (
    <section className="pb-root" aria-labelledby={`${uid}-title`}>
      <header className="pb-head">
        <div className="pb-head-t">
          <h2 id={`${uid}-title`}>Project Budget</h2>
          <p className="pb-sub">
            Track what each room and category is planned to cost against what you actually spend.
            Every amount is one you enter from your own quotes and receipts, so the totals always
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
          <div className="pb-actions">
            <button type="button" className="btn btn-primary btn-xs" onClick={openAdd} disabled={!hasProperty}>
              <Plus aria-hidden="true" />
              Add Line Item
            </button>
            {empty ? (
              <button type="button" className="btn btn-ghost btn-xs" onClick={onSeed} disabled={busy}>
                <ListPlus aria-hidden="true" />
                Load Starter Template
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={onExport}
              disabled={!hasProperty || !items.length}
            >
              <Download aria-hidden="true" />
              Export CSV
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

      {hasProperty ? (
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
                  <button type="button" className="btn btn-primary btn-xs" onClick={openAdd}>
                    <Plus aria-hidden="true" />
                    Add Line Item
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
                    <th scope="col">Status</th>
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
                          {it.notes ? <small>{it.notes}</small> : null}
                        </td>
                        <td data-label="Vendor">{it.vendor || <span className="pb-dim">None</span>}</td>
                        <td data-label="Status">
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
              <b id={`${uid}-form`}>{draft.id ? "Edit Line Item" : "Add Line Item"}</b>
              <button type="button" className="pb-x" onClick={() => setDraft(null)} aria-label="Close" disabled={busy}>
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="pb-box-b">
              <label className="pb-f pb-wide">
                <span>Item Name</span>
                <input
                  ref={firstField}
                  type="text"
                  value={draft.item_name}
                  maxLength={BUDGET_LIMITS.item}
                  onChange={(e) => set("item_name", e.target.value)}
                  placeholder="Quartz Countertops"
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
              <label className="pb-f">
                <span>Estimated Amount ($)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft.estimated}
                  onChange={(e) => set("estimated", e.target.value)}
                  placeholder="0.00"
                />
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
              <label className="pb-f">
                <span>Vendor</span>
                <input
                  type="text"
                  value={draft.vendor}
                  maxLength={BUDGET_LIMITS.vendor}
                  onChange={(e) => set("vendor", e.target.value)}
                  placeholder="Supplier Or Contractor"
                />
              </label>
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
              <label className="pb-f pb-wide">
                <span>Notes</span>
                <textarea
                  value={draft.notes}
                  maxLength={BUDGET_LIMITS.notes}
                  rows={3}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </label>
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
                {busy ? "Saving" : draft.id ? "Save Changes" : "Add Line Item"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
