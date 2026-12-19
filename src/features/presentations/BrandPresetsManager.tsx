import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import {
  BRAND_LIMITS,
  BRAND_PRESETS_CHANGED_EVENT,
  BRAND_PRESETS_UPGRADE_NOTICE,
  DEFAULT_PRIMARY_COLOR,
  WHITE_LABEL_ERROR,
  sanitizeHex,
  validateBrandPreset,
  type BrandEntitlement,
  type BrandPreset,
  type BrandPresetInput,
} from "@/lib/brand-presets";
import type { BrandPresetResult } from "@/lib/brand-presets.functions";
import { POWERED_BY, resolveShareBranding } from "@/lib/share-branding";

/**
 * Workspace Brand Presets manager.
 *
 * Shown in Presentations and in Account Brand settings. It lists saved
 * presets, edits one at a time and previews the recipient page live. The
 * browser only mirrors the plan rules to explain them; the server decides.
 */
export interface BrandPresetsDeps {
  load(): Promise<{ presets: BrandPreset[]; entitlement: BrandEntitlement }>;
  save(input: BrandPresetInput): Promise<BrandPresetResult>;
  setDefault(id: string): Promise<BrandPresetResult>;
  remove(id: string): Promise<unknown>;
  /** Tells other parts of the workspace that the saved presets changed. */
  onChanged?(): void;
}

type Draft = {
  id: string | null;
  name: string;
  company_name: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  website_url: string;
  hide_realdesigns_branding: boolean;
  is_default: boolean;
};

const blankDraft = (): Draft => ({
  id: null,
  name: "",
  company_name: "",
  logo_url: "",
  primary_color: DEFAULT_PRIMARY_COLOR,
  accent_color: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  website_url: "",
  hide_realdesigns_branding: false,
  is_default: false,
});

const draftFrom = (p: BrandPreset): Draft => ({
  id: p.id,
  name: p.name,
  company_name: p.company_name,
  logo_url: p.logo_url ?? "",
  primary_color: p.primary_color,
  accent_color: p.accent_color ?? "",
  contact_name: p.contact_name ?? "",
  contact_email: p.contact_email ?? "",
  contact_phone: p.contact_phone ?? "",
  website_url: p.website_url ?? "",
  hide_realdesigns_branding: p.hide_realdesigns_branding,
  is_default: p.is_default,
});

const FREE_ENTITLEMENT: BrandEntitlement = { plan: "free", canManage: false, canWhiteLabel: false };

/** The live mini preview: a small copy of what a client sees on a shared link. */
export function BrandPresetPreview({ draft, canWhiteLabel }: { draft: Draft; canWhiteLabel: boolean }) {
  const branding = resolveShareBranding({
    name: draft.company_name.trim() || "Your Company",
    logo_url: draft.logo_url,
    verified: true,
    accent: sanitizeHex(draft.primary_color) ?? DEFAULT_PRIMARY_COLOR,
    accent_secondary: draft.accent_color,
    contact: {
      name: draft.contact_name,
      email: draft.contact_email,
      phone: draft.contact_phone,
      website: draft.website_url,
    },
    white_label: draft.hide_realdesigns_branding && canWhiteLabel,
  });
  const accent2 = branding.accentSecondary ?? branding.accent;
  const c = branding.contact;
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [branding.logoUrl]);

  return (
    <div className="bp-prev" aria-label="Client Preview" data-testid="bp-preview">
      <div className="bp-prev-head">
        <span className="bp-prev-brand">
          {branding.logoUrl && !logoFailed ? (
            <img src={branding.logoUrl} alt="" onError={() => setLogoFailed(true)} />
          ) : null}
          <span>
            <b>{branding.name}</b>
            {branding.whiteLabel ? null : <em>Shared Through REAL DESIGNS</em>}
          </span>
        </span>
        <span className="bp-prev-for">Prepared For Your Client</span>
      </div>
      <div className="bp-prev-body">
        <span className="bp-prev-kicker" style={{ color: accent2 }}>
          Design Concepts
        </span>
        <b className="bp-prev-title">Kitchen Design Review</b>
        <div className="bp-prev-img" style={{ borderColor: accent2 }} />
        <div className="bp-prev-actions">
          <span className="bp-prev-btn" style={{ background: branding.accent, borderColor: branding.accent }}>
            Approve Presentation
          </span>
          <span className="bp-prev-pill" style={{ color: accent2, borderColor: accent2 }}>
            Request Changes
          </span>
        </div>
      </div>
      <div className="bp-prev-foot">
        {c ? (
          <div className="bp-prev-contact" style={{ borderTopColor: branding.accent }}>
            <b>{branding.name}</b>
            {c.name ? <span>{c.name}</span> : null}
            {c.email ? <span style={{ color: branding.accent }}>{c.email}</span> : null}
            {c.phone ? <span style={{ color: branding.accent }}>{c.phone}</span> : null}
            {c.website ? (
              <span style={{ color: branding.accent }}>
                {c.website.replace(/^https:\/\/(www\.)?/i, "").replace(/\/$/, "")}
              </span>
            ) : null}
          </div>
        ) : null}
        {branding.poweredBy ? <span className="bp-prev-powered">{POWERED_BY}</span> : null}
      </div>
    </div>
  );
}

export function BrandPresetsManager(deps: BrandPresetsDeps) {
  const uid = useId();
  const [presets, setPresets] = useState<BrandPreset[]>([]);
  const [ent, setEnt] = useState<BrandEntitlement>(FREE_ENTITLEMENT);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  // Marks events this instance sent, so it does not reload for its own change.
  const selfRef = useRef(false);

  const reload = useCallback(async () => {
    try {
      const res = await depsRef.current.load();
      setPresets(res.presets);
      setEnt(res.entitlement);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    void reload();
    const onChange = () => {
      if (selfRef.current) return;
      void reload();
    };
    window.addEventListener(BRAND_PRESETS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(BRAND_PRESETS_CHANGED_EVENT, onChange);
  }, [reload]);

  const announce = useCallback(() => {
    selfRef.current = true;
    try {
      depsRef.current.onChanged?.();
      window.dispatchEvent(new Event(BRAND_PRESETS_CHANGED_EVENT));
    } finally {
      selfRef.current = false;
    }
  }, []);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const open = (d: Draft) => {
    setError(null);
    setNotice(null);
    setDraft(d);
  };

  const check = useMemo(() => (draft ? validateBrandPreset(draft) : null), [draft]);

  async function save() {
    if (!draft || busy) return;
    setNotice(null);
    if (!check || !check.ok) {
      setError(check && !check.ok ? check.error : "Check The Preset Details.");
      return;
    }
    if (!ent.canManage) {
      setError(BRAND_PRESETS_UPGRADE_NOTICE);
      return;
    }
    if (draft.hide_realdesigns_branding && !ent.canWhiteLabel) {
      setError(WHITE_LABEL_ERROR);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await depsRef.current.save({ ...draft, id: draft.id });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setDraft(null);
      setNotice("Brand Preset Saved.");
      await reload();
      announce();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not save that Brand Preset.");
    } finally {
      setBusy(false);
    }
  }

  async function makeDefault(id: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await depsRef.current.setDefault(id);
      if (!res.ok) setError(res.message);
      else {
        setNotice("Default Brand Preset Updated.");
        await reload();
        announce();
      }
    } catch {
      setError("Could not update your default Brand Preset.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: BrandPreset) {
    if (busy) return;
    const sure = window.confirm(
      `Delete "${p.name}"? Presentations using it go back to their own branding.`,
    );
    if (!sure) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await depsRef.current.remove(p.id);
      if (draft?.id === p.id) setDraft(null);
      setNotice("Brand Preset Deleted.");
      await reload();
      announce();
    } catch {
      setError("Could not delete that Brand Preset.");
    } finally {
      setBusy(false);
    }
  }

  const f = (name: string) => `${uid}-${name}`;
  const primaryHex = draft ? (sanitizeHex(draft.primary_color) ?? DEFAULT_PRIMARY_COLOR) : DEFAULT_PRIMARY_COLOR;
  const accentHex = draft ? (sanitizeHex(draft.accent_color) ?? primaryHex) : primaryHex;

  return (
    <div className="card bp-root" data-testid="brand-presets">
      <div className="card-h">
        <div>
          <h3>Brand Presets</h3>
          <div className="sub">Your logo, colors and contact card on client presentations</div>
        </div>
        {draft ? null : (
          <button type="button" className="btn btn-primary btn-xs" onClick={() => open(blankDraft())}>
            New Brand Preset
          </button>
        )}
      </div>
      <div className="card-b bp-body">
        {state === "ready" && !ent.canManage ? (
          <p className="bp-upgrade" role="note">
            <span>
              <b>Brand Presets Are A Paid Feature.</b> Try the preview here, then upgrade to Starter,
              Pro or Studio to save a preset.
            </span>
            <a className="btn btn-ghost btn-xs" href="/pricing">
              See Plans
            </a>
          </p>
        ) : null}

        {notice ? (
          <p className="bp-msg bp-msg-ok" role="status">
            {notice}
          </p>
        ) : null}
        {error && !draft ? (
          <p className="bp-msg bp-msg-err" role="alert">
            {error}
          </p>
        ) : null}

        {state === "loading" ? <p className="bp-note">Loading Your Brand Presets…</p> : null}
        {state === "error" ? (
          <p className="bp-note">
            We could not load your Brand Presets.{" "}
            <button type="button" className="bp-link" onClick={() => void reload()}>
              Try Again
            </button>
          </p>
        ) : null}

        {state === "ready" && !draft && presets.length === 0 ? (
          <p className="bp-note">
            No Brand Presets Yet. Create one to put your company on every client presentation.
          </p>
        ) : null}

        {state === "ready" && !draft && presets.length ? (
          <ul className="bp-list">
            {presets.map((p) => (
              <li className="bp-row" key={p.id}>
                <span className="bp-swatches" aria-hidden="true">
                  <i style={{ background: p.primary_color }} />
                  <i style={{ background: p.accent_color ?? p.primary_color }} />
                </span>
                <span className="bp-row-t">
                  <b>{p.name}</b>
                  <span>{p.company_name}</span>
                  <span className="bp-badges">
                    {p.is_default ? <span className="pill p-ok">Default</span> : null}
                    {p.hide_realdesigns_branding ? (
                      <span className="pill p-blue" title={ent.canWhiteLabel ? undefined : "Inactive until you are on Studio"}>
                        {ent.canWhiteLabel ? "White-Label" : "White-Label Paused"}
                      </span>
                    ) : null}
                  </span>
                </span>
                <span className="bp-row-a">
                  {p.is_default ? null : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={busy}
                      onClick={() => void makeDefault(p.id)}
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    disabled={busy}
                    aria-label={`Edit ${p.name}`}
                    onClick={() => open(draftFrom(p))}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    disabled={busy}
                    aria-label={`Delete ${p.name}`}
                    onClick={() => void remove(p)}
                  >
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {draft ? (
          <div className="bp-edit">
            <form
              className="bp-form"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <h4 className="bp-h4">{draft.id ? "Edit Brand Preset" : "New Brand Preset"}</h4>
              <div className="bp-two">
                <label className="bp-f" htmlFor={f("name")}>
                  <span>Preset Name</span>
                  <input
                    id={f("name")}
                    type="text"
                    maxLength={BRAND_LIMITS.name}
                    placeholder="Main Brand"
                    value={draft.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </label>
                <label className="bp-f" htmlFor={f("company")}>
                  <span>Company Name</span>
                  <input
                    id={f("company")}
                    type="text"
                    maxLength={BRAND_LIMITS.company}
                    placeholder="Your Company"
                    value={draft.company_name}
                    onChange={(e) => set("company_name", e.target.value)}
                  />
                </label>
              </div>
              <label className="bp-f" htmlFor={f("logo")}>
                <span>Logo URL</span>
                <input
                  id={f("logo")}
                  type="url"
                  inputMode="url"
                  maxLength={BRAND_LIMITS.url}
                  placeholder="https://yourcompany.com/logo.png"
                  value={draft.logo_url}
                  onChange={(e) => set("logo_url", e.target.value)}
                />
                <small>A secure link to a PNG or SVG. It must start with https://</small>
              </label>
              <div className="bp-two">
                <div className="bp-f">
                  <label htmlFor={f("primary")}>
                    <span>Primary Color</span>
                  </label>
                  <div className="bp-color">
                    <input
                      type="color"
                      aria-label="Primary Color Picker"
                      value={primaryHex}
                      onChange={(e) => set("primary_color", e.target.value)}
                    />
                    <input
                      id={f("primary")}
                      type="text"
                      maxLength={7}
                      placeholder="#C8102E"
                      value={draft.primary_color}
                      onChange={(e) => set("primary_color", e.target.value)}
                    />
                  </div>
                </div>
                <div className="bp-f">
                  <label htmlFor={f("accent")}>
                    <span>Accent Color</span>
                  </label>
                  <div className="bp-color">
                    <input
                      type="color"
                      aria-label="Accent Color Picker"
                      value={accentHex}
                      onChange={(e) => set("accent_color", e.target.value)}
                    />
                    <input
                      id={f("accent")}
                      type="text"
                      maxLength={7}
                      placeholder="Optional"
                      value={draft.accent_color}
                      onChange={(e) => set("accent_color", e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="bp-two">
                <label className="bp-f" htmlFor={f("cname")}>
                  <span>Contact Name</span>
                  <input
                    id={f("cname")}
                    type="text"
                    maxLength={BRAND_LIMITS.contactName}
                    value={draft.contact_name}
                    onChange={(e) => set("contact_name", e.target.value)}
                  />
                </label>
                <label className="bp-f" htmlFor={f("cemail")}>
                  <span>Contact Email</span>
                  <input
                    id={f("cemail")}
                    type="email"
                    maxLength={BRAND_LIMITS.email}
                    value={draft.contact_email}
                    onChange={(e) => set("contact_email", e.target.value)}
                  />
                </label>
              </div>
              <div className="bp-two">
                <label className="bp-f" htmlFor={f("cphone")}>
                  <span>Contact Phone</span>
                  <input
                    id={f("cphone")}
                    type="tel"
                    maxLength={BRAND_LIMITS.phone}
                    value={draft.contact_phone}
                    onChange={(e) => set("contact_phone", e.target.value)}
                  />
                </label>
                <label className="bp-f" htmlFor={f("web")}>
                  <span>Website URL</span>
                  <input
                    id={f("web")}
                    type="url"
                    inputMode="url"
                    maxLength={BRAND_LIMITS.url}
                    placeholder="https://yourcompany.com"
                    value={draft.website_url}
                    onChange={(e) => set("website_url", e.target.value)}
                  />
                </label>
              </div>

              <label className="bp-check">
                <input
                  type="checkbox"
                  checked={draft.is_default}
                  onChange={(e) => set("is_default", e.target.checked)}
                />
                <span>Set As Default</span>
              </label>

              <div className={"bp-wl" + (ent.canWhiteLabel ? "" : " is-locked")}>
                <label className="bp-check">
                  <input
                    type="checkbox"
                    disabled={!ent.canWhiteLabel}
                    checked={draft.hide_realdesigns_branding && ent.canWhiteLabel}
                    onChange={(e) => set("hide_realdesigns_branding", e.target.checked)}
                  />
                  <span>Hide REAL DESIGNS Branding (Studio White-Label)</span>
                </label>
                {ent.canWhiteLabel ? (
                  <small>Clients see only your company. No REAL DESIGNS logo or credit line.</small>
                ) : (
                  <p className="bp-wl-up">
                    <span>White-Label Mode Is Included With The Studio Plan.</span>
                    <a href="/pricing">Upgrade To Studio</a>
                  </p>
                )}
              </div>

              {error ? (
                <p className="bp-msg bp-msg-err" role="alert">
                  {error}
                  {!ent.canManage ? (
                    <>
                      {" "}
                      <a href="/pricing">See Plans</a>
                    </>
                  ) : null}
                </p>
              ) : null}

              <div className="bp-actions">
                <button type="submit" className="btn btn-primary btn-xs" disabled={busy}>
                  {busy ? "Saving…" : "Save Brand Preset"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  disabled={busy}
                  onClick={() => {
                    setDraft(null);
                    setError(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
            <div className="bp-prev-col">
              <span className="bp-prev-label">Live Client Preview</span>
              <BrandPresetPreview draft={draft} canWhiteLabel={ent.canWhiteLabel} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

