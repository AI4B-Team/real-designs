/**
 * Visual Scope Of Work & Budget Proposal.
 *
 * One layout for both sides: the owner's Budget screen ("app" mode, with edit
 * controls) and the client's presentation link ("client" mode, with approval
 * actions). Every amount shown is one the owner entered.
 */
import type { ReactNode } from "react";
import { ExternalLink, Home, Images, Package, Pencil, Plus, Printer, Trash2 } from "lucide-react";

import { budgetSummaryFormatter, formatWholeDollars, type BudgetProposal, type ProposalLine, type ProposalRoom } from "./budget-math";
import "@/styles/rd-budget.css";

export interface ScopeBudgetProposalProps {
  propertyTitle: string;
  proposal: BudgetProposal;
  mode: "app" | "client";
  statusLabel?: string | undefined;
  onViewRooms?: (() => void) | undefined;
  hasRooms?: boolean | undefined;
  onExportPdf?: (() => void) | undefined;
  onApprove?: (() => void) | undefined;
  onRequestRevisions?: (() => void) | undefined;
  onEditItem?: ((id: string) => void) | undefined;
  onDeleteItem?: ((id: string) => void) | undefined;
  onAddProductToRoom?: ((roomName: string) => void) | undefined;
  onAddLaborToRoom?: ((roomName: string) => void) | undefined;
  /** Owner controls shown at the right of the header in "app" mode. */
  actionSlot?: ReactNode;
  /** Shown under the Budget Summary actions, such as an approval form. */
  summarySlot?: ReactNode;
  /** The line waiting for a second click to confirm its removal. */
  confirmDeleteId?: string | undefined;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function LineActions({
  line,
  onEditItem,
  onDeleteItem,
  confirmDeleteId,
}: {
  line: ProposalLine;
  onEditItem?: ((id: string) => void) | undefined;
  onDeleteItem?: ((id: string) => void) | undefined;
  confirmDeleteId?: string | undefined;
}) {
  const confirming = confirmDeleteId === line.id;
  return (
    <span className="sbp-acts sbp-noprint">
      {onEditItem ? (
        <button type="button" className="sbp-icon" onClick={() => onEditItem(line.id)} aria-label={`Edit ${line.name}`}>
          <Pencil aria-hidden="true" />
        </button>
      ) : null}
      {onDeleteItem ? (
        <button
          type="button"
          className={"sbp-icon" + (confirming ? " is-confirm" : "")}
          onClick={() => onDeleteItem(line.id)}
          aria-label={confirming ? `Confirm Delete ${line.name}` : `Delete ${line.name}`}
        >
          <Trash2 aria-hidden="true" />
          {confirming ? <span>Confirm</span> : null}
        </button>
      ) : null}
    </span>
  );
}

function RoomCard({ room, p }: { room: ProposalRoom; p: ScopeBudgetProposalProps }) {
  const app = p.mode === "app";
  const editable = app && !!(p.onEditItem || p.onDeleteItem);
  return (
    <article className="sbp-card sbp-room" data-room={room.roomName}>
      <header className="sbp-room-h">
        <div className="sbp-room-id">
          {room.thumbnailUrl ? (
            <img className="sbp-room-img" src={room.thumbnailUrl} alt={`${room.roomName} Redesign`} loading="lazy" />
          ) : (
            <span className="sbp-room-img sbp-ph" aria-hidden="true">
              <Home />
            </span>
          )}
          <div className="sbp-room-t">
            <span className="sbp-eyebrow">{room.roomLabel}</span>
            <h3>{room.roomName}</h3>
            <p>
              {plural(room.products.length, "Product", "Products")} ·{" "}
              {plural(room.laborTasks.length, "Labor Task", "Labor Tasks")}
            </p>
          </div>
        </div>
        <dl className="sbp-room-sum">
          <div>
            <dt>Products</dt>
            <dd>{formatWholeDollars(room.productsSubtotalCents)}</dd>
          </div>
          <div>
            <dt>Labor</dt>
            <dd>{formatWholeDollars(room.laborSubtotalCents)}</dd>
          </div>
          <div className="sbp-room-total">
            <dt>Room Subtotal</dt>
            <dd>{formatWholeDollars(room.roomSubtotalCents)}</dd>
          </div>
        </dl>
      </header>

      {room.products.length ? (
        <div className="sbp-products">
          <table className={"sbp-table" + (editable ? " sbp-table-editable" : "")}>
            <colgroup>
              <col className="sbp-col-img" />
              <col className="sbp-col-name" />
              <col className="sbp-col-category" />
              <col className="sbp-col-retailer" />
              <col className="sbp-col-qty" />
              <col className="sbp-col-unit" />
              <col className="sbp-col-total" />
              <col className="sbp-col-link" />
              {editable ? <col className="sbp-col-acts sbp-noprint" /> : null}
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Item Name & Spec</th>
                <th scope="col">Category / Placement</th>
                <th scope="col">Retailer</th>
                <th scope="col" className="sbp-num">
                  Qty
                </th>
                <th scope="col" className="sbp-num">
                  Unit Price
                </th>
                <th scope="col" className="sbp-num">
                  Line Total
                </th>
                <th scope="col" className="sbp-c-link">Link</th>
                {editable ? (
                  <th scope="col" className="sbp-c-acts sbp-noprint">
                    <span className="sbp-sr">Actions</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {room.products.map((line) => (
                <tr key={line.id} data-line={line.id}>
                  <td className="sbp-c-img">
                    {line.imageUrl ? (
                      <img className="sbp-thumb" src={line.imageUrl} alt="" loading="lazy" />
                    ) : (
                      <span className="sbp-thumb sbp-ph" aria-hidden="true">
                        <Package />
                      </span>
                    )}
                  </td>
                  <td className="sbp-c-name">
                    <b>{line.name}</b>
                    {line.spec || line.note ? <small>{line.spec || line.note}</small> : null}
                  </td>
                  <td data-label="Category / Placement">
                    <span className="sbp-val">
                      {line.category}
                      {line.placement ? <small>{line.placement}</small> : null}
                    </span>
                  </td>
                  <td data-label="Retailer">
                    <span className="sbp-val">{line.vendor || <i className="sbp-dim">None</i>}</span>
                  </td>
                  <td data-label="Qty" className="sbp-num">
                    <span className="sbp-val">{line.quantity}</span>
                  </td>
                  <td data-label="Unit Price" className="sbp-num">
                    <span className="sbp-val">{formatWholeDollars(line.unitPriceCents)}</span>
                  </td>
                  <td data-label="Line Total" className="sbp-num sbp-strong">
                    <span className="sbp-val">{formatWholeDollars(line.totalCents)}</span>
                  </td>
                  <td data-label="Link" className={"sbp-c-link" + (line.shopUrl ? "" : " sbp-c-empty")}>
                    {line.shopUrl ? (
                      <a className="sbp-shop" href={line.shopUrl} target="_blank" rel="noopener noreferrer">
                        Shop Link
                        <ExternalLink aria-hidden="true" />
                      </a>
                    ) : null}
                  </td>
                  {editable ? (
                    <td className="sbp-c-acts sbp-noprint">
                      <LineActions
                        line={line}
                        onEditItem={p.onEditItem}
                        onDeleteItem={p.onDeleteItem}
                        confirmDeleteId={p.confirmDeleteId}
                      />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sbp-subtotal">
            <span>Products Subtotal</span>
            <b>{formatWholeDollars(room.productsSubtotalCents)}</b>
          </p>
        </div>
      ) : null}

      {room.laborTasks.length ? (
        <div className="sbp-labor">
          <div className="sbp-labor-h">
            <h4>Scope Of Work: Labor & Installation</h4>
            <b>{formatWholeDollars(room.laborSubtotalCents)}</b>
          </div>
          <ul>
            {room.laborTasks.map((line) => (
              <li key={line.id} data-line={line.id}>
                <i className="sbp-dot" aria-hidden="true" />
                <div className="sbp-task">
                  <b>{line.name}</b>
                  {line.spec || line.note ? <small>{line.spec || line.note}</small> : null}
                </div>
                <b className="sbp-amt">{formatWholeDollars(line.totalCents)}</b>
                {editable ? (
                  <LineActions
                    line={line}
                    onEditItem={p.onEditItem}
                    onDeleteItem={p.onDeleteItem}
                    confirmDeleteId={p.confirmDeleteId}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {app && (p.onAddProductToRoom || p.onAddLaborToRoom) ? (
        <div className="sbp-room-add sbp-noprint">
          {p.onAddProductToRoom ? (
            <button type="button" className="sbp-btn sbp-btn-soft" onClick={() => p.onAddProductToRoom?.(room.roomName)}>
              <Plus aria-hidden="true" />
              Add Product
            </button>
          ) : null}
          {p.onAddLaborToRoom ? (
            <button type="button" className="sbp-btn sbp-btn-soft" onClick={() => p.onAddLaborToRoom?.(room.roomName)}>
              <Plus aria-hidden="true" />
              Add Labor Task
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function ScopeBudgetProposal(p: ScopeBudgetProposalProps) {
  const { proposal, mode } = p;
  const meta = proposal.meta;
  const client = mode === "client";
  const formatSummary = budgetSummaryFormatter([
    proposal.productsTotalCents,
    proposal.laborTotalCents,
    proposal.subtotalCents,
    proposal.contingencyCents,
    proposal.grandTotalCents,
  ]);
  const metaLine = [
    meta.preparedFor ? `Prepared For: ${meta.preparedFor}` : "",
    `Proposal Date: ${meta.proposalDate}`,
    `Valid Until: ${meta.validUntil}`,
  ].filter(Boolean);

  return (
    <div className={`sbp sbp-${mode}`}>
      <header className="sbp-head">
        <div className="sbp-head-t">
          <p className="sbp-eyebrow">
            Scope Of Work & Budget Proposal
            {p.statusLabel ? <span className="sbp-status">{p.statusLabel}</span> : null}
          </p>
          <h1>{p.propertyTitle}</h1>
          <p className="sbp-lede">
            Visual Scope Of Work And Budget For Your Redesign, Room By Room, With Every Product, Quantity, And Labor
            Task.
          </p>
          <p className="sbp-meta">
            {metaLine.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </p>
        </div>
        {client ? (
          (p.hasRooms && p.onViewRooms) || p.onExportPdf ? (
            <div className="sbp-head-a sbp-noprint">
              {p.hasRooms && p.onViewRooms ? (
                <button type="button" className="sbp-btn sbp-btn-line" onClick={p.onViewRooms}>
                  <Images aria-hidden="true" />
                  View Redesigned Rooms
                </button>
              ) : null}
              {p.onExportPdf ? (
                <button type="button" className="sbp-btn sbp-btn-line" onClick={p.onExportPdf}>
                  <Printer aria-hidden="true" />
                  Export PDF
                </button>
              ) : null}
            </div>
          ) : null
        ) : p.actionSlot ? (
          <div className="sbp-head-a sbp-noprint">{p.actionSlot}</div>
        ) : null}
      </header>

      <div className="sbp-kpis">
        <div className="sbp-kpi sbp-kpi-dark">
          <span>Total Estimated Budget</span>
          <b>{formatWholeDollars(proposal.grandTotalCents)}</b>
          <small>{proposal.contingencyPct > 0
            ? `Products, Labor & ${proposal.contingencyPct}% Contingency`
            : "Products, Materials & Labor"}</small>
        </div>
        <div className="sbp-kpi">
          <span>Products & Materials</span>
          <b>{formatWholeDollars(proposal.productsTotalCents)}</b>
          <small>{plural(proposal.totalProductCount, "Selected Product", "Selected Products")}</small>
        </div>
        <div className="sbp-kpi">
          <span>Labor & Installation</span>
          <b>{formatWholeDollars(proposal.laborTotalCents)}</b>
          <small>{plural(proposal.totalLaborCount, "Scope Of Work Task", "Scope Of Work Tasks")}</small>
        </div>
        <div className="sbp-kpi">
          <span>Rooms & Items</span>
          <b>
            {plural(proposal.roomCount, "Room", "Rooms")} / {plural(proposal.totalItemCount, "Item", "Items")}
          </b>
          <small title={proposal.roomNames.join(", ")}>{proposal.roomNames.join(", ")}</small>
        </div>
        <div className="sbp-kpi">
          <span>Target Timeline</span>
          <b>{meta.targetTimeline}</b>
          <small>Approval To Finish</small>
        </div>
      </div>

      <div className="sbp-sec">
        <h2>Room By Room Breakdown</h2>
        <p>Products Sourced With Shop This Design</p>
      </div>

      {proposal.rooms.map((room) => (
        <RoomCard key={room.roomName} room={room} p={p} />
      ))}

      <div className="sbp-bottom">
        <section className="sbp-card sbp-notes">
          <h2>Proposal Notes</h2>
          <ul>
            {meta.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
          <div className="sbp-sign">
            <div>
              <i aria-hidden="true" />
              <span>Client Signature</span>
            </div>
            <div>
              <i aria-hidden="true" />
              <span>Date</span>
            </div>
          </div>
        </section>
        <section className="sbp-card sbp-summary">
          <h2>Budget Summary</h2>
          <dl>
            <div>
              <dt>Materials Subtotal</dt>
              <dd>{formatSummary(proposal.productsTotalCents)}</dd>
            </div>
            <div>
              <dt>Estimated Labor</dt>
              <dd>{formatSummary(proposal.laborTotalCents)}</dd>
            </div>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatSummary(proposal.subtotalCents)}</dd>
            </div>
            <div>
              <dt>Contingency ({proposal.contingencyPct}%)</dt>
              <dd>{formatSummary(proposal.contingencyCents)}</dd>
            </div>
            <div className="sbp-grand">
              <dt>Grand Total</dt>
              <dd>{formatSummary(proposal.grandTotalCents)}</dd>
            </div>
          </dl>
          {client && (p.onApprove || p.onRequestRevisions) ? (
            <div className="sbp-decide sbp-noprint">
              {p.onApprove ? (
                <button type="button" className="sbp-btn sbp-btn-red" onClick={p.onApprove}>
                  Approve Scope & Budget
                </button>
              ) : null}
              {p.onRequestRevisions ? (
                <button type="button" className="sbp-btn sbp-btn-line" onClick={p.onRequestRevisions}>
                  Request Revisions
                </button>
              ) : null}
            </div>
          ) : null}
          {p.summarySlot ? <div className="sbp-slot">{p.summarySlot}</div> : null}
        </section>
      </div>
    </div>
  );
}
