// REAL DESIGNS: Presentations. Property-centered client packages: build from
// existing designs, photos, videos and budgets, share a branded client link,
// track activity and export a print-ready PDF.
/* eslint-disable */
// @ts-nocheck
import { escapeHtml as esc } from "@/lib/safe-html";
import { createIcons, icons } from "lucide";
import { resolvePhotoUrl } from "@/lib/room-photos";
import { getPropertyTree, listSavedEstimates } from "@/lib/workspace.functions";
import { listMediaAssets } from "@/lib/property-media.functions";
import { listVideos } from "@/lib/reveal.functions";
import { budgetsLive, budgetAvailability } from "@/lib/budget-coming-soon";
import { sourceUuid } from "@/lib/presentation-packages.schemas";
import { presentationReadiness } from "@/lib/presentation-publish";
import { buildApprovalEmail } from "@/lib/approval-link";
import { productionSafeOrigin } from "@/lib/approval-link";
import {
  listPackages,
  getPackage,
  savePackage,
  deletePackage,
  createPackageLink,
  revokePackageLink,
} from "@/lib/presentation-packages.functions";
import { listBrandPresets } from "@/lib/brand-presets.functions";
import { BRAND_PRESETS_CHANGED_EVENT } from "@/lib/brand-presets";

const paint = () => {
  try {
    createIcons({ icons });
  } catch (_) {}
  resolveImgs();
};

/** Stored photo paths resolve asynchronously; fill them in after render. */
async function resolveImgs(root) {
  const scope = root || document;
  const list = Array.from(scope.querySelectorAll("img[data-ph]"));
  await Promise.all(
    list.map(async (img) => {
      const path = img.getAttribute("data-ph");
      img.removeAttribute("data-ph");
      try {
        const u = await resolvePhotoUrl(path);
        if (u) img.src = u;
      } catch (_) {}
    }),
  );
}
const toast = (m) => {
  try {
    window.rdToast ? window.rdToast(m) : console.log(m);
  } catch (_) {}
};
const money = (n) => "$" + Math.round(n || 0).toLocaleString("en-US");

export const PRES_SECTIONS = [
  { key: "cover", title: "Cover" },
  { key: "before_after", title: "Before And After" },
  { key: "designs", title: "Design Concepts" },
  { key: "photos", title: "Property Photos" },
  { key: "video", title: "Walkthrough Video" },
  { key: "budget", title: "Budget" },
  { key: "next", title: "Next Steps" },
];

function visibleSections() {
  return budgetsLive() ? PRES_SECTIONS : PRES_SECTIONS.filter((s) => s.key !== "budget");
}

const STATUS = {
  draft: ["p-gray", "Draft"],
  shared: ["p-blue", "Shared"],
  viewed: ["p-blue", "Opened"],
  approved: ["p-ok", "Approved"],
  changes: ["p-amb", "Changes Requested"],
};

const S = {
  rows: [],
  loading: false,
  loadError: false,

  sources: null,
  draft: null,
  step: 1,
  busy: false,
  openId: null,
};

function ago(iso) {
  if (!iso) return "no activity yet";
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return Math.floor(d / 60) + "m ago";
  if (d < 86400) return Math.floor(d / 3600) + "h ago";
  return Math.floor(d / 86400) + "d ago";
}

function shareUrl(token) {
  return productionSafeOrigin(location.origin) + "/pkg/" + token;
}

function activeLink(row) {
  return (row.links || []).find((l) => !l.revoked) || null;
}

/* ======================= LIBRARY ======================= */

function libraryHtml() {
  if (S.loading) return `<p class="pk-note">Loading Your Presentations…</p>`;
  /* A failed load must never look like an empty library: showing the empty
     state there invites the owner to rebuild packages they already have. */
  if (S.loadError) {
    return `<div class="pk-empty">
      <i data-lucide="triangle-alert"></i>
      <b>Could Not Load Presentations</b>
      <span>We could not reach your presentation library. Your existing presentations are safe.</span>
      <button class="btn btn-primary btn-sm" data-pk="retry"><i data-lucide="refresh-cw"></i>Try Again</button>
    </div>`;
  }
  if (!S.rows.length) {
    return `<div class="pk-empty">
      <i data-lucide="presentation"></i>
      <b>No Presentations Yet</b>
      <span>Build a client-ready package from a property's designs, photos and video. Share one branded link, then track every view and decision.</span>
      <button class="btn btn-primary btn-sm" data-pk="new"><i data-lucide="plus"></i>New Presentation</button>
    </div>`;
  }

  return S.rows
    .map((r) => {
      const ready = presentationReadiness(
        Array.from({ length: r.asset_count || 0 }, (_, i) => ({ id: "i" + i })),
      );
      const [cls, lab] = ready.isDraft ? ["p-gray", "Draft"] : STATUS[r.status] || STATUS.draft;
      const link = activeLink(r);
      const ctx = [
        r.property_label,
        r.client_name ? "For " + r.client_name : "No recipient",
      ]
        .filter(Boolean)
        .map(esc)
        .join(" · ");
      const dis = (ok) => (ok ? "" : " disabled aria-disabled=\"true\"");
      return `<div class="pk-row" data-id="${r.id}">
        <div class="pk-row-t">
          <b>${esc(r.title)}</b>
          <span>${ctx ? ctx + " · " : ""}${r.asset_count} Item${r.asset_count === 1 ? "" : "s"} · ${
            // A package with a live client link has been shared, whatever its
            // draft readiness says, so report its views instead of "Not Shared".
            !link && !(r.view_count || 0)
              ? "Not Shared"
              : (r.view_count || 0) + " View" + ((r.view_count || 0) === 1 ? "" : "s")
          } · ${esc(r.last_activity || "Created")} ${ago(r.last_activity_at || r.created_at)}</span>
          ${ready.isDraft ? `<span class="pk-note">${esc(ready.message)}</span>` : ""}
        </div>
        <span class="pill ${cls}">${lab}</span>
        <div class="pk-row-a">
          <button class="btn btn-ghost btn-xs" data-pk="open" title="Open Presentation" aria-label="Open Presentation"><i data-lucide="eye"></i>Open</button>
          <button class="btn btn-ghost btn-xs" data-pk="send" title="Send To Client" aria-label="Send To Client"${dis(ready.canSend)}><i data-lucide="send"></i>Send</button>
          <button class="btn btn-ghost btn-xs" data-pk="${link ? "copy" : "link"}" title="${link ? "Copy Client Link" : "Create Client Link"}" aria-label="${link ? "Copy Client Link" : "Create Client Link"}"${dis(ready.canCopyLink)}><i data-lucide="${
            link ? "copy" : "link"
          }"></i>${link ? "Copy Link" : "Client Link"}</button>
          <div class="pk-more">
            <button class="icon-btn xs" data-pk="more" title="More Actions" aria-label="More Actions" aria-haspopup="menu"><i data-lucide="more-horizontal"></i></button>
            <div class="pk-menu" role="menu" hidden>
              <button role="menuitem" data-pk="open"><i data-lucide="activity"></i>View Activity</button>
              <button role="menuitem" data-pk="report"${dis(ready.canPublish)}><i data-lucide="monitor-play"></i>View Report</button>
              <button role="menuitem" data-pk="pdf"${dis(ready.canExportPdf)}><i data-lucide="file-text"></i>Download PDF</button>

              <button role="menuitem" data-pk="edit"><i data-lucide="pencil"></i>Edit Details</button>
              <button role="menuitem" data-pk="dup"><i data-lucide="copy-plus"></i>Duplicate</button>
              <button role="menuitem" data-pk="revokerow"${dis(!!link)}><i data-lucide="ban"></i>Revoke</button>
              <button role="menuitem" data-pk="del"><i data-lucide="trash-2"></i>Delete</button>
            </div>
          </div>
        </div>

      </div>`;
    })
    .join("");
}


async function refresh() {
  const el = document.getElementById("pkList");
  if (!el) return;
  S.loading = !S.rows.length;
  S.loadError = false;
  el.innerHTML = libraryHtml();
  paint();
  try {
    S.rows = await listPackages();
  } catch (_) {
    S.rows = [];
    S.loadError = true;
  }
  S.loading = false;

  el.innerHTML = libraryHtml();
  paint();
}

/* ======================= SOURCES ======================= */

/** Saved Brand Presets for the builder's picker. Cached until they change. */
async function loadPresets(force) {
  if (S.presets && !force) return S.presets;
  try {
    const res = await listBrandPresets();
    S.presets = res.presets || [];
  } catch (_) {
    S.presets = S.presets || [];
  }
  return S.presets;
}

function defaultPresetId() {
  const def = (S.presets || []).find((p) => p.is_default);
  return def ? def.id : "";
}

function presetOptions(selected) {
  const list = S.presets || [];
  return (
    `<option value="">None, Use The Colors Below</option>` +
    list
      .map(
        (p) =>
          `<option value="${esc(p.id)}"${selected === p.id ? " selected" : ""}>${esc(p.name)}${p.is_default ? " (Default)" : ""}${p.hide_realdesigns_branding ? " · White-Label" : ""}</option>`,
      )
      .join("")
  );
}

async function loadSources() {
  if (S.sources) return S.sources;
  const [tree, estimates, media, videos] = await Promise.all([
    getPropertyTree().catch(() => []),
    listSavedEstimates().catch(() => []),
    listMediaAssets({ data: {} }).catch(() => ({ assets: [], versions: [] })),
    listVideos().catch(() => ({ projects: [], variants: [] })),
  ]);
  S.sources = { tree, estimates, media, videos };
  return S.sources;
}

function propertyOptions() {
  const t = (S.sources && S.sources.tree) || [];
  return t.map((p) => ({ id: p.id, label: p.address }));
}

/** Everything in the workspace that can go into a package, for one property. */
function sourceItems(propertyId) {
  const out = { designs: [], photos: [], videos: [], budget: [] };
  const src = S.sources || {};
  (src.tree || [])
    .filter((p) => !propertyId || p.id === propertyId)
    .forEach((p) =>
      (p.projects || []).forEach((pr) =>
        (pr.rooms || []).forEach((r) => {
          if (r.after_path)
            out.designs.push({
              id: "d_" + (r.version_id || r.id),
              title: r.name,
              caption: pr.name,
              url: r.after_path,
              compare_url: r.before_path || null,
              kind: r.before_path ? "before_after" : "image",
            });
        }),
      ),
    );
  ((src.media && src.media.assets) || [])
    .filter((a) => !propertyId || a.property_id === propertyId)
    .slice(0, 60)
    .forEach((a) =>
      out.photos.push({
        id: "m_" + a.id,
        title: a.room_label || a.file_name || "Photo",
        caption: a.status || "",
        url: a.storage_path || a.url || null,
        kind: "image",
      }),
    );
  ((src.videos && src.videos.projects) || []).slice(0, 40).forEach((v) => {
    const variant = ((src.videos && src.videos.variants) || []).find(
      (x) => x.video_project_id === v.id,
    );
    out.videos.push({
      id: "v_" + v.id,
      title: v.title || "Listing Video",
      caption: v.status || "",
      url: variant ? variant.output_path || variant.url || null : null,
      kind: "video",
    });
  });
  (budgetsLive() ? src.estimates || [] : [])
    .filter((e) => !propertyId || true)
    .slice(0, 30)
    .forEach((e) =>
      out.budget.push({
        id: "b_" + e.version_id,
        title: e.room_name + " — " + e.project_name,
        caption:
          e.total_low != null
            ? money(e.total_low) + " to " + money(e.total_high)
            : "No pricing yet",
        url: null,
        kind: "budget",
        meta: { low: e.total_low, high: e.total_high, address: e.address, room: e.room_name },
      }),
    );
  return out;
}

/* ======================= BUILDER ======================= */

function newDraft() {
  return {
    id: null,
    title: "",
    property_id: null,
    property_label: "",
    client_name: "",
    client_email: "",
    intro: "",
    accent: "#CC0000",
    logo_url: "",
    brand_preset_id: "",
    settings: { allow_comments: true, allow_approve: true, allow_changes: true },
    sections: visibleSections().map((s, i) => ({ ...s, hidden: false, sort_order: i })),
    picked: {},
    access_code: "",
    expires_days: null,
  };
}

const STEPS = [
  ["Property And Details", "map-pin"],
  ["Select Assets", "images"],
  ["Sections And Order", "list-ordered"],
  ["Branding And Sharing", "share-2"],
];

function stepBar() {
  return `<div class="pk-steps">${STEPS.map(
    ([l, ic], i) =>
      `<div class="pk-step${S.step === i + 1 ? " on" : ""}${S.step > i + 1 ? " done" : ""}"><i data-lucide="${ic}"></i><span>${i + 1}. ${l}</span></div>`,
  ).join("")}</div>`;
}

function step1() {
  const d = S.draft;
  const opts = propertyOptions();
  return `<div class="pk-form">
    <label class="pk-f"><span>Presentation Title</span>
      <input id="pkTitle" value="${esc(d.title)}" placeholder="Kitchen & Living Room Concept"></label>
    <label class="pk-f"><span>Property</span>
      <select id="pkProp">
        <option value="">Select A Property</option>
        ${opts.map((o) => `<option value="${o.id}"${d.property_id === o.id ? " selected" : ""}>${esc(o.label)}</option>`).join("")}
      </select></label>
    <div class="pk-two">
      <label class="pk-f"><span>Client Name</span><input id="pkCName" value="${esc(d.client_name)}" placeholder="Client name"></label>
      <label class="pk-f"><span>Client Email</span><input id="pkCEmail" value="${esc(d.client_email)}" placeholder="client@email.com"></label>
    </div>
    <label class="pk-f"><span>Introduction</span>
      <textarea id="pkIntro" rows="4" placeholder="A short note that opens the presentation.">${esc(d.intro)}</textarea></label>
  </div>`;
}

const TABS_ALL = [
  ["designs", "Designs"],
  ["photos", "Photos"],
  ["videos", "Videos"],
  ["budget", "Budget"],
];
function tabs() {
  return budgetsLive() ? TABS_ALL : TABS_ALL.filter(([k]) => k !== "budget");
}

function step2() {
  const d = S.draft;
  const items = sourceItems(d.property_id);
  // Land on a tab that actually has something instead of an empty "Designs".
  const TABS = tabs();
  if (!d.tab) d.tab = (TABS.find(([k]) => (items[k] || []).length) || TABS[0])[0];

  const tab = d.tab || "designs";

  const list = items[tab] || [];
  const count = Object.keys(d.picked).length;
  return `<div class="pk-assets">
    <div class="pk-tabs">${TABS.map(
      ([k, l]) =>
        `<button class="pk-tab${tab === k ? " on" : ""}" data-pktab="${k}">${l} ${items[k].length}</button>`,
    ).join("")}</div>
    <p class="pk-note">${count} Item${count === 1 ? "" : "s"} Selected${
      d.property_id ? "" : " · Choose a property in step one to narrow these results"
    }</p>
    <div class="pk-grid">${
      list.length
        ? list
            .map((it) => {
              const on = !!d.picked[it.id];
              const thumb = it.url && it.kind !== "budget" && it.kind !== "video" ? it.url : null;
              return `<button class="pk-item${on ? " on" : ""}" data-pkpick="${it.id}" data-pksrc="${tab}">
          <span class="pk-thumb">${
            thumb
              ? `<img data-ph="${esc(thumb)}" alt="${esc(it.title)}" loading="lazy">`
              : `<i data-lucide="${it.kind === "video" ? "clapperboard" : it.kind === "budget" ? "calculator" : "image"}"></i>`
          }${on ? `<em><i data-lucide="check"></i></em>` : ""}</span>
          <b>${esc(it.title)}</b><span>${esc(it.caption || "")}</span>
        </button>`;
            })
            .join("")
        : `<p class="pk-note">Nothing Here Yet. Create designs or upload photos first.</p>`
    }</div>
  </div>`;
}

function step3() {
  const d = S.draft;
  const used = {};
  Object.values(d.picked).forEach((p) => (used[p.section_key] = (used[p.section_key] || 0) + 1));
  return `<div class="pk-secs">
    <p class="pk-note">Reorder sections, rename them or hide any section the client should not see.</p>
    ${d.sections
      .map(
        (s, i) => `<div class="pk-sec${s.hidden ? " off" : ""}" data-sec="${s.key}">
        <button class="icon-btn xs" data-secmove="up" ${i === 0 ? "disabled" : ""} title="Move Up"><i data-lucide="chevron-up"></i></button>
        <button class="icon-btn xs" data-secmove="down" ${i === d.sections.length - 1 ? "disabled" : ""} title="Move Down"><i data-lucide="chevron-down"></i></button>
        <input class="pk-sec-t" data-sectitle value="${esc(s.title)}">
        <span class="pk-sec-c">${used[s.key] || 0} Item${(used[s.key] || 0) === 1 ? "" : "s"}</span>
        <button class="icon-btn xs" data-sechide title="${s.hidden ? "Show Section" : "Hide Section"}"><i data-lucide="${s.hidden ? "eye-off" : "eye"}"></i></button>
      </div>`,
      )
      .join("")}
  </div>`;
}

function step4() {
  const d = S.draft;
  const st = d.settings;
  return `<div class="pk-form">
    <label class="pk-f"><span>Brand Preset</span>
      <select id="pkPreset">${presetOptions(d.brand_preset_id || "")}</select></label>
    <p class="pk-note pk-preset-note">${
      d.brand_preset_id
        ? "This preset supplies the logo, colors and contact card your client sees."
        : (S.presets || []).length
          ? "Pick a preset to show your company, colors and contact card."
          : "No Brand Presets Yet. Create one under Brand Presets to show your company on client links."
    }</p>
    <div class="pk-two">
      <label class="pk-f"><span>Accent Color</span><input id="pkAccent" type="color" value="${esc(d.accent)}"></label>
      <label class="pk-f"><span>Logo URL</span><input id="pkLogo" value="${esc(d.logo_url)}" placeholder="https://"></label>
    </div>
    <div class="pk-toggles">
      <label><input type="checkbox" data-set="allow_comments" ${st.allow_comments ? "checked" : ""}> Allow Client Comments</label>
      <label><input type="checkbox" data-set="allow_approve" ${st.allow_approve ? "checked" : ""}> Allow Client Approval</label>
      <label><input type="checkbox" data-set="allow_changes" ${st.allow_changes ? "checked" : ""}> Allow Change Requests</label>
    </div>
    <div class="pk-two">
      <label class="pk-f"><span>Access Code</span><input id="pkCode" value="${esc(d.access_code)}" placeholder="Optional"></label>
      <label class="pk-f"><span>Link Expires</span>
        <select id="pkExp">
          <option value="">Never</option>
          <option value="7"${d.expires_days === 7 ? " selected" : ""}>In 7 Days</option>
          <option value="30"${d.expires_days === 30 ? " selected" : ""}>In 30 Days</option>
          <option value="90"${d.expires_days === 90 ? " selected" : ""}>In 90 Days</option>
        </select></label>
    </div>
    <p class="pk-note">Saving creates the presentation and a branded client link. The client does not need an account.</p>
  </div>`;
}

function builderHtml() {
  const body = S.step === 1 ? step1() : S.step === 2 ? step2() : S.step === 3 ? step3() : step4();
  return `<div class="pk-modal" role="dialog" aria-modal="true">
    <div class="pk-box">
      <div class="pk-head">
        <b>${S.draft.id ? "Edit Presentation" : "New Presentation"}</b>
        <button class="icon-btn" data-pk="close" aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      ${stepBar()}
      <div class="pk-body">${body}</div>
      <div class="pk-foot">
        <button class="btn btn-ghost btn-sm" data-pk="back" ${S.step === 1 ? "disabled" : ""}>Back</button>
        <button class="btn btn-primary btn-sm" data-pk="${S.step === 4 ? "save" : "next"}" ${S.busy ? "disabled" : ""}>
          ${S.busy ? "Saving…" : S.step === 4 ? "Save & Create Link" : "Continue"}</button>
      </div>
    </div>
  </div>`;
}

function renderBuilder() {
  const host = document.getElementById("pkModal");
  if (!host) return;
  host.innerHTML = S.draft ? builderHtml() : "";
  paint();
}

function readStep() {
  const d = S.draft;
  const v = (id) => {
    const el = document.getElementById(id);
    return el ? el.value : "";
  };
  if (S.step === 1) {
    d.title = v("pkTitle").trim();
    d.property_id = v("pkProp") || null;
    const opt = propertyOptions().find((o) => o.id === d.property_id);
    d.property_label = opt ? opt.label : "";
    d.client_name = v("pkCName").trim();
    d.client_email = v("pkCEmail").trim();
    d.intro = v("pkIntro").trim();
  }
  if (S.step === 3) {
    document.querySelectorAll(".pk-sec").forEach((el) => {
      const key = el.getAttribute("data-sec");
      const s = d.sections.find((x) => x.key === key);
      const inp = el.querySelector("[data-sectitle]");
      if (s && inp) s.title = inp.value.trim() || s.title;
    });
  }
  if (S.step === 4) {
    d.brand_preset_id = v("pkPreset") || "";
    d.accent = v("pkAccent") || "#CC0000";
    d.logo_url = v("pkLogo").trim();
    d.access_code = v("pkCode").trim();
    const e = v("pkExp");
    d.expires_days = e ? Number(e) : null;
  }
}

const SECTION_FOR = { designs: "designs", photos: "photos", videos: "video", budget: "budget" };

async function openBuilder(id) {
  S.draft = newDraft();
  S.step = 1;
  renderBuilder();
  await Promise.all([loadSources(), loadPresets()]);
  // Sources can take a moment; keep anything typed into step one meanwhile.
  if (!id) {
    readStep();
    // A new presentation starts on the workspace's default Brand Preset.
    S.draft.brand_preset_id = defaultPresetId();
  }

  if (id) {
    try {
      const p = await getPackage({ data: { id } });
      const d = S.draft;
      d.id = p.package.id;
      d.title = p.package.title || "";
      d.property_id = p.package.property_id || null;
      d.property_label = p.package.property_label || "";
      d.client_name = p.package.client_name || "";
      d.client_email = p.package.client_email || "";
      d.intro = p.package.intro || "";
      d.accent = p.package.accent || "#CC0000";
      d.logo_url = p.package.logo_url || "";
      d.brand_preset_id = p.package.brand_preset_id || "";
      d.settings = Object.assign(
        { allow_comments: true, allow_approve: true, allow_changes: true },
        p.package.settings || {},
      );
      if (p.sections.length)
        d.sections = p.sections.map((s, i) => ({
          key: s.section_key,
          title: s.title,
          hidden: s.hidden,
          sort_order: i,
        }));
      p.assets.forEach((a) => {
        // Picks are keyed by the prefixed builder id; the stored id is a bare uuid.
        const pickId = (a.meta && a.meta.pick_id) || a.source_id || "a_" + a.id;
        d.picked[pickId] = {
          section_key: a.section_key,
          kind: a.kind,
          title: a.title,
          caption: a.caption,
          url: a.url,
          compare_url: a.compare_url,
          meta: a.meta || {},
        };
      });
    } catch (e) {
      toast(e?.message || "Could not open that presentation.");
    }
  }
  renderBuilder();
}

async function saveDraft() {
  const d = S.draft;
  readStep();
  if (!d.title) {
    S.step = 1;
    renderBuilder();
    toast("Give the presentation a title.");
    return;
  }
  S.busy = true;
  renderBuilder();
  const assets = Object.entries(d.picked)
    .filter(([, a]) => budgetsLive() || a.section_key !== "budget")
    .map(([sid, a], i) => ({
      section_key: a.section_key,
      kind: a.kind,
      title: a.title || null,
      caption: a.caption || null,
      url: a.url || null,
      compare_url: a.compare_url || null,
      source_id: sourceUuid(sid),
      meta: Object.assign({}, a.meta || {}, { pick_id: sid }),
      sort_order: i,
    }));
  try {
    const res = await savePackage({
      data: {
        id: d.id,
        title: d.title,
        property_id: d.property_id,
        property_label: d.property_label || null,
        client_name: d.client_name || null,
        client_email: d.client_email || null,
        intro: d.intro || null,
        logo_url: d.logo_url || null,
        accent: d.accent,
        brand_preset_id: d.brand_preset_id || null,
        settings: d.settings,
        sections: d.sections
          .filter((s) => budgetsLive() || s.key !== "budget")
          .map((s, i) => ({
            section_key: s.key,
            title: s.title,
            hidden: !!s.hidden,
            sort_order: i,
          })),
        assets,
      },
    });
    let link = null;
    if (!d.id) {
      link = await createPackageLink({
        data: {
          package_id: res.id,
          access_code: d.access_code || null,
          expires_days: d.expires_days,
        },
      });
    }
    S.busy = false;
    S.draft = null;
    renderBuilder();
    await refresh();
    if (link) {
      try {
        await navigator.clipboard.writeText(shareUrl(link.token));
        toast("Presentation Saved. Client link copied to your clipboard.");
      } catch (_) {
        toast("Presentation Saved And Shared.");
      }
    } else toast("Presentation Saved.");
  } catch (e) {
    S.busy = false;
    renderBuilder();
    toast(e?.message || "Could not save that presentation.");
  }
}

/* ======================= DETAIL / EXPORT ======================= */

async function openDetail(id) {
  const host = document.getElementById("pkModal");
  if (!host) return;
  host.innerHTML = `<div class="pk-modal"><div class="pk-box"><div class="pk-body"><p class="pk-note">Loading…</p></div></div></div>`;
  let p;
  try {
    p = await getPackage({ data: { id } });
  } catch (e) {
    host.innerHTML = "";
    toast(e?.message || "Could not open that presentation.");
    return;
  }
  const link = (p.links || []).find((l) => !l.revoked);
  const dready = presentationReadiness(p.assets || []);
  const [cls, lab] = dready.isDraft ? ["p-gray", "Draft"] : STATUS[p.package.status] || STATUS.draft;

  host.innerHTML = `<div class="pk-modal" role="dialog" aria-modal="true"><div class="pk-box">
    <div class="pk-head"><b>${esc(p.package.title)}</b><span class="pill ${cls}">${lab}</span>
      <button class="icon-btn" data-pk="close" aria-label="Close"><i data-lucide="x"></i></button></div>
    <div class="pk-body">
      <div class="pk-detail">
        <div class="pk-kpi"><b>${p.assets.length}</b><span>Items</span></div>
        <div class="pk-kpi"><b>${p.package.view_count || 0}</b><span>Views</span></div>
        <div class="pk-kpi"><b>${p.comments.length}</b><span>Comments</span></div>
        <div class="pk-kpi"><b>${(p.sections || []).filter((s) => !s.hidden).length}</b><span>Sections</span></div>
      </div>
      ${
        link
          ? `<div class="pk-linkbox"><input readonly value="${esc(shareUrl(link.token))}">
              <button class="btn btn-dark btn-xs" data-pk="copytok" data-tok="${esc(link.token)}">Copy</button>
              <button class="btn btn-ghost btn-xs" data-pk="revoke" data-lid="${link.id}">Revoke</button></div>`
          : `<button class="btn btn-primary btn-sm" data-pk="mklink" data-id="${p.package.id}"><i data-lucide="link"></i>Create Client Link</button>`
      }
      <h4 class="pk-h4">Activity</h4>
      ${
        p.activity.length
          ? p.activity
              .map(
                (a) =>
                  `<div class="pk-act"><i data-lucide="${
                    a.kind === "approved"
                      ? "check-circle-2"
                      : a.kind === "changes"
                        ? "refresh-cw"
                        : a.kind === "opened"
                          ? "eye"
                          : a.kind === "comment"
                            ? "message-square"
                            : "circle-dot"
                  }"></i><div><b>${esc(a.detail || a.kind)}</b><span>${new Date(
                    a.created_at,
                  ).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}</span></div></div>`,
              )
              .join("")
          : `<p class="pk-note">No Activity Yet. The timeline fills in once your client opens the link.</p>`
      }
      ${
        p.comments.length
          ? `<h4 class="pk-h4">Client Comments</h4>` +
            p.comments
              .map(
                (c) =>
                  `<div class="pk-act"><i data-lucide="message-square"></i><div><b>${esc(c.author_name || "Client")}</b><span>${esc(c.body)}</span></div></div>`,
              )
              .join("")
          : ""
      }
    </div>
    <div class="pk-foot">
      <button class="btn btn-ghost btn-sm" data-pk="edit" data-id="${p.package.id}">Edit</button>
      <button class="btn btn-ghost btn-sm" data-pk="report" data-id="${p.package.id}"${dready.canPublish ? "" : ' disabled aria-disabled="true"'}><i data-lucide="monitor-play"></i>View Report</button>
      <button class="btn btn-primary btn-sm" data-pk="pdf" data-id="${p.package.id}"${dready.canExportPdf ? "" : ' disabled aria-disabled="true"'}>Export PDF</button>
    </div>
    ${dready.message ? `<p class="pk-note pk-foot-note">${esc(dready.message)}</p>` : ""}

  </div></div>`;
  paint();
}
/**
 * View Report — the owner opens the exact recipient view in a new tab. It is
 * the same renderer as the client link, in read-only preview mode, so nothing
 * is downloaded, exported or recorded.
 */
function openReport(id) {
  const row = S.rows.find((x) => x.id === id);
  if (
    row &&
    !presentationReadiness(Array.from({ length: row.asset_count || 0 }, (_, i) => ({ id: "i" + i })))
      .canPublish
  ) {
    return toast("Add at least one design before viewing the report.");
  }
  const w = window.open("/presentation/" + encodeURIComponent(id) + "/preview", "_blank", "noopener");
  if (!w) toast("Allow pop-ups to view the report.");
}


async function exportPdf(id) {
  let p;
  try {
    p = await getPackage({ data: { id } });
  } catch (e) {
    toast(e?.message || "Could not export that presentation.");
    return;
  }
  const pk = p.package;
  const urls = {};
  await Promise.all(
    p.assets.map(async (a) => {
      if (a.url) urls[a.url] = (await resolvePhotoUrl(a.url)) || "";
    }),
  );
  const secs = (p.sections || []).filter(
    (s) => !s.hidden && (budgetsLive() || s.section_key !== "budget"),
  );
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(pk.title)}</title>
  <style>
    body{font-family:'DM Sans',system-ui,sans-serif;color:#111;margin:38px}
    h1{font-size:26px;margin:0 0 4px} h2{font-size:15px;text-transform:uppercase;letter-spacing:.08em;margin:28px 0 10px;color:${esc(pk.accent)}}
    .sub{color:#666;font-size:13px;margin-bottom:18px}
    .g{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    figure{margin:0} img{width:100%;border-radius:8px;border:1px solid #e5e5e5}
    figcaption{font-size:12px;color:#555;margin-top:4px}
    .line{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:6px 0;font-size:13px}
    @media print{ a{display:none} }
  </style></head><body>
  <h1>${esc(pk.title)}</h1>
  <div class="sub">${esc(pk.property_label || "")}${pk.client_name ? " · Prepared for " + esc(pk.client_name) : ""}</div>
  ${pk.intro ? `<p>${esc(pk.intro)}</p>` : ""}
  ${secs
    .map((s) => {
      const list = p.assets.filter((a) => a.section_key === s.section_key);
      if (!list.length) return "";
      const body =
        s.section_key === "budget"
          ? list
              .map(
                (a) =>
                  `<div class="line"><span>${esc(a.title || "")}</span><b>${esc(a.caption || "")}</b></div>`,
              )
              .join("")
          : `<div class="g">${list
              .map(
                (a) =>
                  `<figure>${a.url && urls[a.url] ? `<img src="${esc(urls[a.url])}">` : ""}<figcaption>${esc(a.title || "")}</figcaption></figure>`,
              )
              .join("")}</div>`;
      return `<h2>${esc(s.title)}</h2>${body}`;
    })
    .join("")}
  </body></html>`;
  const w = window.open("", "_blank");
  if (!w) {
    toast("Allow pop-ups to export the PDF.");
    return;
  }
  w.document.write(html);
  w.document.close();
  setTimeout(() => {
    try {
      w.print();
    } catch (_) {}
  }, 700);
}


/** Send To Client: a finished, accurate draft the sender delivers themselves. */
async function sendPresentation(id) {
  const row = S.rows.find((x) => x.id === id);
  if (!row) return;
  const ready = presentationReadiness(
    Array.from({ length: row.asset_count || 0 }, (_, i) => ({ id: "i" + i })),
  );
  if (!ready.canSend) return toast("Add at least one design before sharing.");
  let link = activeLink(row);
  if (!link) {
    try {
      link = await createPackageLink({ data: { package_id: id } });
      await refresh();
    } catch (err) {
      return toast(err?.message || "Could not create that link.");
    }
  }
  const mail = buildApprovalEmail({
    target: {
      design_id: row.id,
      version_id: row.id,
      asset_ref: row.id,
      room_name: "Design",
      address: row.property_label || null,
      status: "saved",
    },
    token: link.token,
    origin: location.origin,
    recipient_name: row.client_name || null,
  });
  const url = shareUrl(link.token);
  const body = mail.body.replace(mail.url, url);
  window.location.href =
    "mailto:" +
    encodeURIComponent(row.client_email || "") +
    "?subject=" +
    encodeURIComponent(row.title || mail.subject) +
    "&body=" +
    encodeURIComponent(body);
  toast("Email App Opened. Delivery occurs through your email app and cannot be confirmed by REAL DESIGNS.");
}

async function duplicatePresentation(id) {
  try {
    const p = await getPackage({ data: { id } });
    await savePackage({
      data: {
        title: (p.package.title || "Presentation") + " Copy",
        property_id: p.package.property_id,
        property_label: p.package.property_label,
        client_name: p.package.client_name,
        client_email: p.package.client_email,
        intro: p.package.intro,
        logo_url: p.package.logo_url,
        accent: p.package.accent || "#CC0000",
        brand_preset_id: p.package.brand_preset_id || null,
        settings: p.package.settings || {},
        sections: (p.sections || []).map((s, i) => ({
          section_key: s.section_key,
          title: s.title,
          hidden: !!s.hidden,
          sort_order: i,
        })),
        assets: (p.assets || []).map((a, i) => ({
          section_key: a.section_key,
          kind: a.kind,
          title: a.title,
          caption: a.caption,
          url: a.url,
          compare_url: a.compare_url,
          source_id: sourceUuid(a.source_id),
          meta: a.meta || {},
          sort_order: i,
        })),
      },
    });
    await refresh();
    toast("Presentation Duplicated.");
  } catch (err) {
    toast(err?.message || "Could not duplicate that presentation.");
  }
}

/* ======================= MOUNT ======================= */

let wired = false;

/** Deep link from Reports: open a package detail once the view mounts. */
try {
  (window as any).__rdOpenPackage = (id) => {
    PENDING_OPEN = id;
  };
} catch (_) {}
let PENDING_OPEN = null;

export function mountPresent() {
  const host = document.getElementById("presRoot");
  if (!host) return;
  budgetAvailability().catch(() => {});
  if (!document.getElementById("pkModal")) {
    const m = document.createElement("div");
    m.id = "pkModal";
    host.appendChild(m);
  }
  if (!wired) {
    wired = true;
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    // Presets edited in the Brand Presets panel show up in the builder's picker.
    window.addEventListener(BRAND_PRESETS_CHANGED_EVENT, () => {
      loadPresets(true).then(() => {
        const d = S.draft;
        if (!d) return;
        if (d.brand_preset_id && !(S.presets || []).some((p) => p.id === d.brand_preset_id))
          d.brand_preset_id = "";
        const sel = document.getElementById("pkPreset");
        if (sel) sel.innerHTML = presetOptions(d.brand_preset_id || "");
      });
    });
    document.addEventListener("keydown", (e: any) => {
      if (e.key !== "Escape") return;
      const m = document.getElementById("pkModal");
      if (!m || !m.innerHTML.trim()) return;
      S.draft = null;
      m.innerHTML = "";
    });
  }

  refresh().then(() => {
    if (PENDING_OPEN) {
      const id = PENDING_OPEN;
      PENDING_OPEN = null;
      try {
        openDetail(id);
      } catch (_) {}
    }
  });
}

async function onClick(e) {
  const t = e.target.closest("[data-pk],[data-pktab],[data-pkpick],[data-secmove],[data-sechide]");
  if (!t) return;
  const row = e.target.closest(".pk-row");
  const id = t.getAttribute("data-id") || (row ? row.getAttribute("data-id") : null);
  const a = t.getAttribute("data-pk");

  if (a === "brand-presets") {
    const panel = document.getElementById("brandPresetsPresent");
    if (panel) {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      const btn = panel.querySelector("button");
      if (btn) btn.focus({ preventScroll: true });
    }
    return;
  }

  if (
    !S.draft &&
    (t.hasAttribute("data-pktab") ||
      t.hasAttribute("data-pkpick") ||
      t.hasAttribute("data-secmove") ||
      t.hasAttribute("data-sechide"))
  )
    return;
  if (t.hasAttribute("data-pktab")) {
    S.draft.tab = t.getAttribute("data-pktab");
    return renderBuilder();
  }
  if (t.hasAttribute("data-pkpick")) {
    const sid = t.getAttribute("data-pkpick");
    const src = t.getAttribute("data-pksrc");
    if (S.draft.picked[sid]) delete S.draft.picked[sid];
    else {
      const it = (sourceItems(S.draft.property_id)[src] || []).find((x) => x.id === sid);
      if (it)
        S.draft.picked[sid] = {
          section_key: it.kind === "before_after" ? "before_after" : SECTION_FOR[src],
          kind: it.kind,
          title: it.title,
          caption: it.caption,
          url: it.url,
          compare_url: it.compare_url || null,
          meta: it.meta || {},
        };
    }
    return renderBuilder();
  }
  if (t.hasAttribute("data-secmove")) {
    readStep();
    const key = t.closest(".pk-sec").getAttribute("data-sec");
    const arr = S.draft.sections;
    const i = arr.findIndex((s) => s.key === key);
    const j = t.getAttribute("data-secmove") === "up" ? i - 1 : i + 1;
    if (j >= 0 && j < arr.length) {
      const [s] = arr.splice(i, 1);
      arr.splice(j, 0, s);
    }
    return renderBuilder();
  }
  if (t.hasAttribute("data-sechide")) {
    readStep();
    const key = t.closest(".pk-sec").getAttribute("data-sec");
    const s = S.draft.sections.find((x) => x.key === key);
    if (s) s.hidden = !s.hidden;
    return renderBuilder();
  }

  if (a === "more") {
    const menu = t.parentNode.querySelector(".pk-menu");
    document.querySelectorAll(".pk-menu").forEach((m) => {
      if (m !== menu) m.hidden = true;
    });
    if (menu) menu.hidden = !menu.hidden;
    return;
  }
  if (t.disabled || t.getAttribute("aria-disabled") === "true") return;
  if (a === "new") return openBuilder(null);
  if (a === "retry") return void refresh();

  if (a === "close") {
    S.draft = null;
    const host = document.getElementById("pkModal");
    if (host) host.innerHTML = "";
    return;
  }
  if (a === "back") {
    readStep();
    S.step = Math.max(1, S.step - 1);
    return renderBuilder();
  }
  if (a === "next") {
    readStep();
    if (S.step === 1 && !S.draft.title) {
      const ti = document.getElementById("pkTitle");
      if (ti) {
        ti.classList.add("pk-invalid");
        ti.focus();
        ti.addEventListener("input", () => ti.classList.remove("pk-invalid"), { once: true });
      }
      return toast("Give the presentation a title.");
    }
    if (S.step === 1 && !S.draft.property_id) {
      const ps = document.getElementById("pkProp");
      if (ps) {
        ps.classList.add("pk-invalid");
        ps.focus();
        ps.addEventListener("change", () => ps.classList.remove("pk-invalid"), { once: true });
      }
      return toast("Pick A Property For This Presentation.");
    }
    if (S.step === 2 && !Object.keys(S.draft.picked).length) {
      return toast("Select At Least One Item To Include.");
    }
    S.step = Math.min(4, S.step + 1);
    return renderBuilder();
  }
  if (a === "save") return saveDraft();
  if (a === "open" && id) return openDetail(id);
  if (a === "edit" && id) return openBuilder(id);
  if (a === "report" && id) return openReport(id);
  if (a === "pdf" && id) {

    const row = S.rows.find((x) => x.id === id);
    if (row && !presentationReadiness(Array.from({ length: row.asset_count || 0 }, (_, i) => ({ id: "i" + i }))).canExportPdf)
      return toast("Add at least one design before exporting a PDF.");
    return exportPdf(id);
  }
  if (a === "send" && id) return sendPresentation(id);
  if (a === "dup" && id) return duplicatePresentation(id);
  if (a === "revokerow" && id) {
    const row = S.rows.find((x) => x.id === id);
    const lk = row && activeLink(row);
    if (!lk) return toast("There is no active link to revoke.");
    try {
      await revokePackageLink({ data: { id: lk.id } });
      toast("Link Revoked.");
      await refresh();
    } catch (err) {
      toast(err?.message || "Could not revoke that link.");
    }
    return;
  }
  if (a === "copytok") {
    try {
      await navigator.clipboard.writeText(shareUrl(t.getAttribute("data-tok")));
      toast("Client Link Copied.");
    } catch (_) {}
    return;
  }
  if (a === "copy" && id) {
    const r = S.rows.find((x) => x.id === id);
    const link = r && activeLink(r);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(shareUrl(link.token));
      toast("Client Link Copied.");
    } catch (_) {}
    return;
  }
  if ((a === "link" || a === "mklink") && id) {
    try {
      const link = await createPackageLink({ data: { package_id: id } });
      await navigator.clipboard.writeText(shareUrl(link.token)).catch(() => {});
      toast("Client Link Created And Copied.");
      await refresh();
      if (a === "mklink") openDetail(id);
    } catch (err) {
      toast(err?.message || "Could not create that link.");
    }
    return;
  }
  if (a === "revoke") {
    try {
      await revokePackageLink({ data: { id: t.getAttribute("data-lid") } });
      toast("Link Revoked.");
      await refresh();
    } catch (err) {
      toast(err?.message || "Could not revoke that link.");
    }
    return;
  }
  if (a === "del" && id) {
    if (!confirm("Delete this presentation? The client link stops working.")) return;
    try {
      await deletePackage({ data: { id } });
      await refresh();
      toast("Presentation Deleted.");
    } catch (err) {
      toast(err?.message || "Could not delete that presentation.");
    }
  }
}

function onChange(e) {
  const t = e.target;
  if (!S.draft) return;
  if (t.id === "pkProp") {
    readStep();
    return renderBuilder();
  }
  if (t.hasAttribute && t.hasAttribute("data-set")) {
    S.draft.settings[t.getAttribute("data-set")] = t.checked;
  }
}
