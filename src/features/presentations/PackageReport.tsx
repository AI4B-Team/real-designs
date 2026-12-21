/**
 * The one presentation report renderer.
 *
 * Both the client link (/pkg/$token) and the owner preview
 * (/presentation/$id/preview) render this component, so the owner always sees
 * exactly what the recipient sees. Preview mode is read-only: no comments, no
 * decision, and nothing is recorded against the presentation's analytics.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { RealDesignsLogoResponsive, REAL_DESIGNS_HOME } from "@/components/brand/RealDesignsLogo";
import { ScopeBudgetProposal } from "@/features/budget/ScopeBudgetProposal";
import { buildBudgetProposal, formatWholeDollars, type BudgetItem } from "@/features/budget/budget-math";
import type { ShareBranding } from "@/lib/share-branding";
import {
  ShareBrandFooter,
  ShareBrandMark,
  shareBrandVars,
  shareBrandingFor,
} from "./ShareBrand";
import {
  approvalScopeMessage,
  buildItems,
  canRequestChanges,
  commentsFor,
  formatDay,
  formatStamp,
  gateMessage,
  permissionsFrom,
  preparedByLine,
  presentationTitle,
  presentationVersion,
  recipientLine,
  type PresentationItem,
  type ShareComment,
} from "@/lib/share-presentation";
import { commentOnPackage, decideOnPackage } from "@/lib/presentation-packages.functions";
import "@/styles/rd-share-pkg.css";

export function Shell({
  children,
  branding,
}: {
  children: React.ReactNode;
  /** Verified sender branding, when the link resolved far enough to know it. */
  branding?: ShareBranding | undefined;
}) {
  const b = branding ?? shareBrandingFor(null, null);
  return (
    <main className="sp-wrap" style={shareBrandVars(b, "sp")}>
      <header className="sp-head">
        {b.kind === "workspace" ? (
          <ShareBrandMark branding={b} />
        ) : (
          <RealDesignsLogoResponsive href={REAL_DESIGNS_HOME} />
        )}
      </header>
      <div className="sp-card sp-center">{children}</div>
      <ShareBrandFooter branding={b} className="sp-foot" />
    </main>
  );
}

function Compare({ item }: { item: PresentationItem }) {
  const [mode, setMode] = useState<"after" | "side" | "slider">("after");
  const [pos, setPos] = useState(50);
  const has = !!item.compareUrl && !!item.url;
  const [failed, setFailed] = useState(false);
  const [nonce, setNonce] = useState(0);

  if (!item.url)
    return (
      <div className="sp-stage sp-stage-empty">
        <p>This design is still processing. Refresh in a moment.</p>
      </div>
    );

  if (failed)
    return (
      <div className="sp-stage sp-stage-empty">
        <p>This image could not be loaded.</p>
        <button
          className="sp-btn"
          onClick={() => {
            setFailed(false);
            setNonce((n) => n + 1);
          }}
        >
          Try Again
        </button>
      </div>
    );

  return (
    <div className="sp-stagewrap">
      {has ? (
        <div className="sp-modes" role="group" aria-label="Comparison mode">
          <button
            className={mode === "after" ? "sp-chip on" : "sp-chip"}
            onClick={() => setMode("after")}
          >
            Design
          </button>
          <button
            className={mode === "side" ? "sp-chip on" : "sp-chip"}
            onClick={() => setMode("side")}
          >
            Side By Side
          </button>
          <button
            className={mode === "slider" ? "sp-chip on" : "sp-chip"}
            onClick={() => setMode("slider")}
          >
            Before / After Slider
          </button>
        </div>
      ) : null}

      {mode === "side" && has ? (
        <div className="sp-side">
          <figure>
            <img
              key={`b${nonce}`}
              src={item.compareUrl!}
              alt={`${item.title} before`}
              loading="lazy"
              onError={() => setFailed(true)}
            />
            <figcaption>Before</figcaption>
          </figure>
          <figure>
            <img
              key={`a${nonce}`}
              src={item.url}
              alt={`${item.title} after`}
              loading="lazy"
              onError={() => setFailed(true)}
            />
            <figcaption>After</figcaption>
          </figure>
        </div>
      ) : mode === "slider" && has ? (
        <div className="sp-stage sp-slider">
          <img src={item.compareUrl!} alt={`${item.title} before`} />
          <div className="sp-slider-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
            <img src={item.url} alt={`${item.title} after`} />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={pos}
            aria-label="Compare before and after"
            onChange={(e) => setPos(Number(e.target.value))}
          />
        </div>
      ) : (
        <div className="sp-stage">
          <img
            key={`m${nonce}`}
            src={item.url}
            alt={item.title}
            loading="lazy"
            onError={() => setFailed(true)}
          />
        </div>
      )}
    </div>
  );
}

function ItemView({
  item,
  total,
  comments,
  canComment,
  onComment,
}: {
  item: PresentationItem;
  total: number;
  comments: ShareComment[];
  canComment: boolean;
  onComment: (key: string, body: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mine = commentsFor(comments, item.commentKey);

  return (
    <article className="sp-item" id={`item-${item.index + 1}`} data-item={item.id}>
      <div className="sp-item-head">
        <div>
          <span className="sp-room">{item.roomName}</span>
          <h2 className="sp-item-title">{item.title}</h2>
        </div>
        <div className="sp-item-meta">
          <span className="sp-count">
            {item.index + 1} of {total}
          </span>
          {item.version ? <span className="sp-ver">Version {item.version}</span> : null}
        </div>
      </div>

      <div ref={stageRef}>
        <Compare item={item} />
      </div>

      <div className="sp-item-foot">
        <div className="sp-facts">
          {item.style ? (
            <span>
              <b>Style</b> {item.style}
            </span>
          ) : null}
          {item.caption ? <span>{item.caption}</span> : null}
          {item.notes ? <span>{item.notes}</span> : null}
        </div>
        <button
          className="sp-btn sp-btn-sm"
          onClick={() => {
            const el = stageRef.current?.querySelector("img");
            if (el?.requestFullscreen) void el.requestFullscreen();
          }}
        >
          View Fullscreen
        </button>
      </div>

      {canComment ? (
        <div className="sp-comments">
          {mine.length ? (
            <ul className="sp-clist">
              {mine.map((c) => (
                <li key={c.id}>
                  <b>{c.author_name || "You"}</b>
                  <span>{formatStamp(c.created_at)}</span>
                  <p>{c.body}</p>
                </li>
              ))}
            </ul>
          ) : null}
          <textarea
            className="sp-in"
            rows={2}
            value={draft}
            placeholder={`Comment on ${item.roomName}`}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            className="sp-btn sp-btn-sm"
            disabled={busy || draft.trim().length < 3}
            onClick={async () => {
              setBusy(true);
              try {
                await onComment(item.commentKey, draft.trim());
                setDraft("");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Sending…" : "Add Comment"}
          </button>
        </div>
      ) : null}
    </article>
  );
}

export function PackageReport({
  token,
  pack,
  preview = false,
}: {
  /** Share token; absent in owner preview. */
  token?: string;
  pack: any;
  preview?: boolean;
}) {
  const [code, setCode] = useState("");
  const [gate, setGate] = useState<any>(pack);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<ShareComment[]>(pack?.comments ?? []);
  const [decision, setDecision] = useState<{ decision: string; created_at: string } | null>(
    pack?.decision?.decision ? pack.decision : null,
  );
  const [cursor, setCursor] = useState(0);
  // Scope Of Work & Budget Proposal: which view is open and which form.
  const [proposalView, setProposalView] = useState<"scope" | "rooms">("scope");
  const [panel, setPanel] = useState<"approve" | "revise" | null>(null);
  const [signName, setSignName] = useState("");
  const [revision, setRevision] = useState("");

  const ok = gate && !gate.error;
  const items = useMemo(
    () => (ok ? buildItems(gate.sections ?? [], gate.assets ?? []) : []),
    [ok, gate],
  );
  const perms = permissionsFrom(ok ? gate.settings : null);
  const budgetItems: BudgetItem[] | null =
    ok && Array.isArray(gate.budget_proposal?.items) && gate.budget_proposal.items.length > 0
      ? gate.budget_proposal.items
      : null;
  const proposal = useMemo(
    () =>
      budgetItems
        ? buildBudgetProposal(budgetItems, gate.budget_proposal.room_thumbnails ?? {}, gate.budget_proposal.meta ?? {})
        : null,
    [budgetItems, gate],
  );

  useEffect(() => {
    if (perms.mode !== "slideshow" || items.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setCursor((c) => Math.min(items.length - 1, c + 1));
      if (e.key === "ArrowLeft") setCursor((c) => Math.max(0, c - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [perms.mode, items.length]);

  async function unlock() {
    if (!token) return;
    setBusy(true);
    try {
      const { getSharedPackage } = await import("@/lib/presentation-packages.functions");
      const res: any = await getSharedPackage({ data: { token, code } });
      if (!res?.error) {
        setGate(res);
        setComments(res.comments ?? []);
        if (res.decision?.decision) setDecision(res.decision);
      } else setGate({ ...gate, error: res.error });
    } finally {
      setBusy(false);
    }
  }

  async function addComment(key: string, body: string) {
    if (!token) return;
    await commentOnPackage({
      data: { token, section: key, body, name: gate?.client_name || undefined },
    });
    setComments((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}`,
        section_key: key,
        author_name: gate?.client_name || "You",
        body,
        created_at: new Date().toISOString(),
      },
    ]);
  }

  const banner = preview ? <PreviewBanner /> : null;

  if (!gate)
    return (
      <>
        {banner}
        <Shell>{gateMessage(null)}</Shell>
      </>
    );

  // Locked, expired and revoked links still carry the sender's verified brand.
  const gateBranding = gate.error ? shareBrandingFor(gate.brand_preset ?? null, null) : undefined;

  if (gate.error === "code_required" || gate.error === "bad_code") {
    return (
      <Shell branding={gateBranding}>
        <h1 className="sp-title">Enter Your Access Code</h1>
        <p className="sp-sub">
          {gate.error === "bad_code"
            ? "That code did not match. Try again."
            : "The sender protected this presentation."}
        </p>
        <input
          className="sp-in"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Access code"
        />
        <button className="sp-btn sp-btn-primary" disabled={busy || !code} onClick={unlock}>
          {busy ? "Checking…" : "Open Presentation"}
        </button>
      </Shell>
    );
  }
  if (gate.error)
    return (
      <>
        {banner}
        <Shell branding={gateBranding}>{gateMessage(gate.error)}</Shell>
      </>
    );

  const pk = gate;
  const legacyAccent = /^#[0-9a-f]{6}$/i.test(pk.accent || "") ? pk.accent : "#CC0000";
  const title = presentationTitle(pk.title);
  const prepared = preparedByLine(pk.settings);
  const settings = (pk.settings ?? {}) as Record<string, unknown>;
  // A linked Brand Preset (white-label verified on the server) wins over the
  // presentation's own legacy branding.
  const branding = shareBrandingFor(pk.brand_preset ?? null, {
    name: typeof settings["brand_name"] === "string" ? (settings["brand_name"] as string) : null,
    logo_url: pk.logo_url ?? null,
    verified: settings["brand_verified"] === true,
    accent: legacyAccent,
  });
  const version = presentationVersion(items);
  const shown = perms.mode === "slideshow" ? items.slice(cursor, cursor + 1) : items;
  const interactive = !preview;
  const gallery = (
    <>
      <nav className="sp-nav" aria-label="Presentation navigation">
        {perms.mode === "slideshow" ? (
          <div className="sp-navbar">
            <button
              className="sp-btn sp-btn-sm"
              disabled={cursor === 0}
              onClick={() => setCursor((c) => Math.max(0, c - 1))}
            >
              Previous
            </button>
            <span className="sp-count">
              {cursor + 1} of {items.length}
            </span>
            <button
              className="sp-btn sp-btn-sm"
              disabled={cursor >= items.length - 1}
              onClick={() => setCursor((c) => Math.min(items.length - 1, c + 1))}
            >
              Next
            </button>
          </div>
        ) : null}
        <div className="sp-film">
          {items.map((it, i) => (
            <button
              key={it.id}
              className={
                perms.mode === "slideshow" && i === cursor ? "sp-thumb on" : "sp-thumb"
              }
              title={`${it.roomName}: ${it.title}`}
              onClick={() => {
                if (perms.mode === "slideshow") setCursor(i);
                else
                  document
                    .getElementById(`item-${i + 1}`)
                    ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
              }}
            >
              {it.url ? <img src={it.url} alt="" loading="lazy" /> : <span />}
              <em>{it.roomName}</em>
            </button>
          ))}
        </div>
      </nav>

      {shown.map((it) => (
        <ItemView
          key={it.id}
          item={it}
          total={items.length}
          comments={comments}
          canComment={interactive && perms.comments}
          onComment={addComment}
        />
      ))}
    </>
  );

  async function decide(kind: "approved" | "changes") {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const merged = [feedback.trim(), note.trim()].filter(Boolean).join("\n\n");
      await decideOnPackage({
        data: {
          token,
          decision: kind,
          note: `${merged}${merged ? "\n\n" : ""}[reviewed version ${version.slice(0, 400)}]`.slice(
            0,
            1000,
          ),
          name: pk.client_name || undefined,
        },
      });
      setDecision({ decision: kind, created_at: new Date().toISOString() });
      setConfirming(false);
    } catch {
      setError("We could not send that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function decideProposal(kind: "approved" | "changes") {
    if (!token || !proposal) return;
    const text = revision.trim();
    if (kind === "changes" && text.length < 3) {
      setError("Add A Note So The Sender Knows What To Revise.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const stamp = `[Scope Of Work & Budget Proposal, Grand Total ${formatWholeDollars(proposal.grandTotalCents)}]`;
      const res = await decideOnPackage({
        data: {
          token,
          decision: kind,
          note: `${kind === "changes" ? `${text}\n\n` : ""}${stamp}`.slice(0, 1000),
          name: signName.trim() || pk.client_name || undefined,
        },
      });
      if (res && res.ok === false) {
        setError("This Link Can No Longer Accept A Decision. Ask The Sender For A New Link.");
        return;
      }
      setDecision({ decision: kind, created_at: new Date().toISOString() });
      setPanel(null);
    } catch {
      setError("We Could Not Send That. Check Your Connection And Try Again.");
    } finally {
      setBusy(false);
    }
  }

  if (proposal) {
    const preparedBy =
      proposal.meta.preparedBy || (prepared ? prepared.replace(/^Prepared by /i, "") : "") || "";
    const statusLabel =
      decision?.decision === "approved"
        ? "Approved"
        : decision?.decision === "changes"
          ? "Revisions Requested"
          : "Ready For Review";
    const statusClass =
      decision?.decision === "approved" ? " is-ok" : decision?.decision === "changes" ? " is-warn" : "";
    const canDecide = interactive && !decision;
    const openPanel = (next: "approve" | "revise") => {
      setError(null);
      setPanel(next);
      setProposalView("scope");
      setTimeout(
        () => document.getElementById("sp-proposal-decide")?.scrollIntoView?.({ behavior: "smooth", block: "center" }),
        40,
      );
    };
    const summarySlot = !interactive ? (
      <p className="sp-pnote">Approval And Revision Actions Are Disabled In Preview.</p>
    ) : decision ? (
      <div className="sp-pdone" role="status">
        <b>{decision.decision === "approved" ? "Scope & Budget Approved" : "Revisions Requested"}</b>
        <span>
          {decision.decision === "approved"
            ? `Your Approval Was Sent On ${formatStamp(decision.created_at)}.`
            : "Your Revision Request Was Sent."}
        </span>
      </div>
    ) : panel ? (
      <div className="sp-pform" id="sp-proposal-decide">
        <b>{panel === "approve" ? "Approve This Scope & Budget" : "Request Revisions"}</b>
        <label className="sp-label" htmlFor="sp-sign-name">
          Your Name (Optional)
        </label>
        <input
          id="sp-sign-name"
          className="sp-in"
          value={signName}
          maxLength={120}
          onChange={(e) => setSignName(e.target.value)}
          placeholder={pk.client_name || "Full Name"}
        />
        {panel === "revise" ? (
          <>
            <label className="sp-label" htmlFor="sp-rev-note">
              What Should Change?
            </label>
            <textarea
              id="sp-rev-note"
              className="sp-in"
              rows={3}
              value={revision}
              maxLength={800}
              onChange={(e) => setRevision(e.target.value)}
              placeholder="List The Products, Quantities Or Labor Tasks To Revise."
            />
          </>
        ) : (
          <p className="sp-pnote">
            You Are Approving The Scope Of Work And A Grand Total Of {formatWholeDollars(proposal.grandTotalCents)}.
          </p>
        )}
        <div className="sp-pform-a">
          <button
            className="sp-btn sp-btn-primary"
            disabled={busy || (panel === "revise" && revision.trim().length < 3)}
            onClick={() => void decideProposal(panel === "approve" ? "approved" : "changes")}
          >
            {busy ? "Sending" : panel === "approve" ? "Confirm Approval" : "Send Revision Request"}
          </button>
          <button className="sp-btn" disabled={busy} onClick={() => setPanel(null)}>
            Cancel
          </button>
        </div>
        {error ? <p className="sp-err">{error}</p> : null}
      </div>
    ) : null;

    return (
      <>
        {banner}
        <main className="sp-wrap sp-proposal" style={shareBrandVars(branding, "sp")}>
          <header className="sp-ptop">
            <div className="sp-ptop-brand">
              {branding.kind === "workspace" ? (
                <ShareBrandMark branding={branding} />
              ) : (
                <RealDesignsLogoResponsive href={REAL_DESIGNS_HOME} />
              )}
              {preparedBy ? <span className="sp-ptop-by">Prepared By {preparedBy}</span> : null}
            </div>
            <div className="sp-ptop-a">
              <span className={"sp-pill" + statusClass}>{statusLabel}</span>
              <button className="sp-btn sp-pbtn" onClick={() => window.print()}>
                Export PDF
              </button>
              {canDecide && perms.approve ? (
                <button className="sp-btn sp-btn-primary sp-pbtn" onClick={() => openPanel("approve")}>
                  Approve Scope & Budget
                </button>
              ) : null}
            </div>
          </header>

          {proposalView === "rooms" && items.length > 0 ? (
            <section className="sp-prooms">
              <div className="sp-prooms-h">
                <button className="sp-btn sp-pbtn" onClick={() => setProposalView("scope")}>
                  Back To Scope & Budget
                </button>
                <h1 className="sp-title">Redesigned Rooms</h1>
              </div>
              {gallery}
            </section>
          ) : (
            <ScopeBudgetProposal
              propertyTitle={pk.property_label || title}
              proposal={proposal}
              mode="client"
              hasRooms={items.length > 0}
              onViewRooms={() => {
                setProposalView("rooms");
                window.scrollTo({ top: 0 });
              }}
              onApprove={canDecide && perms.approve ? () => openPanel("approve") : undefined}
              onRequestRevisions={canDecide && perms.changes ? () => openPanel("revise") : undefined}
              summarySlot={summarySlot}
            />
          )}

          {branding.kind === "workspace" ? (
            <ShareBrandFooter branding={branding} className="sp-foot" />
          ) : (
            <footer className="sp-foot sb-foot">
              <p className="sb-secure">Shared Securely Through REAL DESIGNS. No Account Needed.</p>
            </footer>
          )}
        </main>
      </>
    );
  }

  return (
    <>
      {banner}
      <main className="sp-wrap" style={shareBrandVars(branding, "sp")}>
        <header className="sp-head">
          {branding.kind === "workspace" ? (
            <ShareBrandMark branding={branding} />
          ) : (
            <RealDesignsLogoResponsive href={REAL_DESIGNS_HOME} />
          )}
          <span className="sp-kicker">{recipientLine(pk.client_name)}</span>
        </header>

        <section className="sp-hero">
          <h1 className="sp-title">{title}</h1>
          {pk.property_label ? <p className="sp-sub">{pk.property_label}</p> : null}
          <p className="sp-meta">
            {prepared ? <span>{prepared}</span> : null}
            {pk.created_at ? <span>Updated {formatDay(pk.created_at)}</span> : null}
          </p>
          {pk.intro ? <p className="sp-intro">{pk.intro}</p> : null}
        </section>

        {items.length === 0 ? (
          <section className="sp-card sp-center">
            <p>This presentation is temporarily unavailable.</p>
            <p className="sp-sub">
              {preview
                ? "Add at least one design before sharing. Your client would see this message."
                : "The sender has been notified. Check back shortly."}
            </p>
          </section>
        ) : (
          <>
            {gallery}
          </>
        )}

        {items.length > 0 && (perms.approve || perms.changes) ? (
          <section className="sp-card" id="decision">
            {!interactive ? (
              <>
                <h2 className="sp-h2">Your Client's Decision</h2>
                <p className="sp-sub">
                  Your client can{" "}
                  {[perms.approve ? "approve this presentation" : null, perms.changes ? "request changes" : null]
                    .filter(Boolean)
                    .join(" or ")}
                  {perms.comments ? " and leave comments" : ""}. Those actions are disabled in
                  preview.
                </p>
              </>
            ) : decision ? (
              <div className="sp-done">
                <h2 className="sp-h1">
                  {decision.decision === "approved" ? "Presentation Approved" : "Changes Requested"}
                </h2>
                <p>
                  {decision.decision === "approved"
                    ? `Your approval was sent${prepared ? ` to ${prepared.replace(/^Prepared by /, "")}` : ""} on ${formatStamp(decision.created_at)}.`
                    : "Your feedback was sent successfully."}
                </p>
                <div className="sp-actions">
                  <button
                    className="sp-btn"
                    onClick={() =>
                      document
                        .querySelector(".sp-hero")
                        ?.scrollIntoView?.({ behavior: "smooth", block: "start" })
                    }
                  >
                    Return To Presentation
                  </button>
                </div>
              </div>
            ) : (
              <>
                {perms.comments ? (
                  <>
                    <h2 className="sp-h2">Overall Feedback</h2>
                    <textarea
                      className="sp-in"
                      rows={3}
                      value={feedback}
                      placeholder="Share any general feedback about this presentation."
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </>
                ) : null}

                <h2 className="sp-h2">Your Decision</h2>
                {confirming ? (
                  <div className="sp-confirm">
                    <p>{approvalScopeMessage(items.length)}</p>
                    <div className="sp-actions">
                      <button
                        className="sp-btn sp-btn-primary"
                        disabled={busy}
                        onClick={() => decide("approved")}
                      >
                        {busy ? "Sending…" : "Confirm Approval"}
                      </button>
                      <button
                        className="sp-btn"
                        disabled={busy}
                        onClick={() => setConfirming(false)}
                      >
                        Go Back
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <label className="sp-label" htmlFor="sp-note">
                      Final Note To The Sender (Optional)
                    </label>
                    <textarea
                      id="sp-note"
                      className="sp-in"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <div className="sp-actions">
                      {perms.approve ? (
                        <button
                          className="sp-btn sp-btn-primary"
                          disabled={busy}
                          onClick={() => setConfirming(true)}
                        >
                          Approve Presentation
                        </button>
                      ) : null}
                      {perms.changes ? (
                        <button
                          className="sp-btn"
                          disabled={busy}
                          onClick={() => {
                            if (!canRequestChanges(feedback || note, comments)) {
                              setError(
                                "Add a comment or overall feedback so the sender knows what to change.",
                              );
                              return;
                            }
                            void decide("changes");
                          }}
                        >
                          Request Changes
                        </button>
                      ) : null}
                    </div>
                  </>
                )}
                {error ? <p className="sp-err">{error}</p> : null}
              </>
            )}
          </section>
        ) : null}

        <ShareBrandFooter branding={branding} className="sp-foot" />
      </main>
    </>
  );
}

function PreviewBanner() {
  return (
    <div className="sp-preview-bar" role="status">
      <span>
        <b>Owner Preview:</b> this is exactly what your client sees. Nothing here is recorded.
      </span>
      <a className="sp-btn sp-btn-sm" href="/app#v-present">
        Return To Presentations
      </a>
    </div>
  );
}
