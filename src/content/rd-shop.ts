// Shop the Design: product sourcing workspace launched from Studio, Designs and
// design detail. It extends the existing systems instead of duplicating them:
// selections are written to the shared project product store, which the existing
// Products page and Scope & Budget rollups read from.
/* eslint-disable */
// @ts-nocheck
import { escapeHtml as esc } from "@/lib/safe-html";
import { createIcons, icons } from "lucide";
import {
  visualSearchProvider,
  visionDetection,
  categoryIcon,
  isProductSearchConfigured,
  refreshProductSearchStatus,
  matchTypeLabel,
  matchStrengthLabel,
  availabilityLabel,
  safeMatchType,
  priceOf,
  rankMatches,
  PRODUCT_CATEGORIES,
  PRICE_TIERS,
  productionProducts,
  createManualProduct,
  parseProductCsv,
  lastCheckedLabel,
  isPriceStale,
  AFFILIATE_DISCLOSURE,
} from "@/lib/product-catalog";
import { dotLabelSide, sellerLine, shopCategoriesFor, shopSpaceOf } from "@/lib/shop-space";
import {
  addProduct,
  listProducts,
  removeProduct,
  setStatus,
  roomSelections,
  lockedCategories,
  shoppingTotal,
  listManualProducts,
  saveManualProducts,
  STATUS_LABEL,
} from "@/lib/project-products";
import { track } from "@/lib/analytics";
import { decorateAffiliateLinks } from "@/lib/affiliate-links";
import { buildShopRoomUrl, DEFAULT_SHOP_ROOM_SLUG, sanitizeRef } from "@/lib/shop-room";

const money = (n) =>
  n == null
    ? "Price Unavailable"
    : "$" + Number(n).toLocaleString(undefined, { maximumFractionDigits: n < 20 ? 2 : 0 });

const PHASES = ["Design", "Demo", "Rough In", "Finishes", "Furnishing", "Punch List"];
const BUDGET_CATS = PRICE_TIERS;
const SEGS = [
  ["all", "Best Matches"],
  ["close", "Closest Match"],
  ["saved", "Saved"],
];
const PREFS = [
  ["best", "Best Overall"],
  ["budget", "Budget"],
  ["premium", "Premium"],
];

const DISCLOSURE =
  "Product matches are suggestions generated from the design image. Prices, availability and specifications come from the retailer and can change at any time. Confirm dimensions and stock with the retailer before purchase. Some retailer links may be affiliate links, which can earn REAL DESIGNS a commission at no extra cost to you.";

function shell() {
  return `<div class="shop-head">
  <div class="shop-h-l">
    <span class="shop-kick">Shop The Design</span>
    <b id="shopTitle">Loading Design</b>
    <div class="shop-ctx" id="shopCtx"></div>
  </div>
  <div class="shop-h-r">
    <button class="shop-iconbtn" id="shopCompareBtn" disabled aria-label="Compare Products" data-tip="Select At Least Two Products To Compare"><i data-lucide="columns-2"></i><span class="shop-cnt" id="shopCmpCnt">0</span></button>
    <button class="shop-iconbtn" id="shopSelBtn" aria-label="Selected Products" data-tip="Selected Products"><i data-lucide="shopping-bag"></i><span class="shop-cnt" id="shopSelCnt">0</span></button>
    <button class="icon-btn" id="shopClose" aria-label="Close Shop The Design"><i data-lucide="x"></i></button>
  </div>
</div>
<div class="shop-body">
  <div class="shop-canvas">
    <div class="shop-tools">
      <button class="btn btn-dark btn-xs" id="shopDraw"><i data-lucide="square-dashed-mouse-pointer"></i>Add Object</button>
      <button class="btn btn-ghost btn-xs" id="shopDetect"><i data-lucide="scan-search"></i>Re-Scan Objects<em class="shop-cost">1 Credit</em></button>
      <button class="btn btn-ghost btn-xs" id="shopDots"><i data-lucide="eye"></i>Hide Dots</button>
      <button class="btn btn-ghost btn-xs" id="shopShareRoom"><i data-lucide="link"></i>Copy Shoppable Room Link</button>
      <span class="shop-hint" id="shopHint">Tap Any Dot To Shop That Item</span>
    </div>
    <div class="shop-stage" id="shopStage">
      <div class="shop-frame" id="shopFrame">
      <img id="shopImg" alt="Design being shopped">
      <div class="shop-dots" id="shopDotLayer"></div>
      <div class="shop-scan" id="shopScan" hidden><span></span>Scanning The Design For Shoppable Objects</div>
      </div>
    </div>
    <div class="shop-objs" id="shopObjs"></div>
    <section class="shop-cat" id="shopCat">
      <div class="shop-cat-h">
        <b>Shop This Room</b>
        <span>Browse products matched to the furniture, lighting, decor and finishes in this design.</span>
      </div>
      <div class="shop-cat-tabs" id="shopCatTabs" role="tablist"></div>
      <div class="shop-cat-grid" id="shopCatGrid"></div>
    </section>
  </div>
  <div class="shop-panel">
    <div class="shop-p-head">
      <button class="icon-btn shop-p-close" id="shopPanelClose" aria-label="Close Quick Matches"><i data-lucide="x"></i></button>
      <b id="shopObjName">Select An Object</b>
      <span id="shopObjSub">Pick a dot on the design, or draw a box around anything the scan missed.</span>
      <button class="shop-applyall" id="shopLock" hidden><i data-lucide="layers"></i>Apply To All Views</button>
    </div>
    <div class="shop-seg" id="shopSeg" role="tablist">${SEGS.map(
      (t, i) =>
        `<button class="shop-segb${i === 0 ? " on" : ""}" role="tab" data-tab="${t[0]}">${t[1]}</button>`,
    ).join("")}</div>
    <div class="shop-filters">
      <div class="shop-search"><i data-lucide="search"></i><input id="shopQ" type="text" placeholder="Search brand, material or product"></div>
      <div class="shop-filters-row">
        <select id="shopSort" class="shop-sel" aria-label="Sort results">
          <option value="match">Best Match</option>
          <option value="low">Price, Low To High</option>
          <option value="high">Price, High To Low</option>
          <option value="stock">In Stock First</option>
        </select>
        <select id="shopPref" class="shop-sel" aria-label="Match preference">${PREFS.map(
          (x) => `<option value="${x[0]}">${x[1]}</option>`,
        ).join("")}</select>
        <div class="shop-fwrap">
          <button class="shop-filterbtn" id="shopFiltersBtn" aria-expanded="false"><i data-lucide="sliders-horizontal"></i>Filters<span class="shop-fcnt" id="shopFCnt" hidden>0</span></button>
          <div class="shop-fpop" id="shopFPop" hidden></div>
        </div>
      </div>
    </div>
    <div class="shop-results" id="shopResults"></div>
    <div class="shop-disc-wrap">
      <button class="shop-disc-t" id="shopDiscT" aria-expanded="false">Product Match & Affiliate Information<i data-lucide="info"></i></button>
      <div class="shop-disc-b" id="shopDiscB" hidden>${DISCLOSURE}</div>
    </div>
  </div>
</div>
<div class="shop-drawer" id="shopDrawer" hidden></div>
<div class="shop-toast" id="shopToast"></div>`;
}

/* ---------------- product imagery ----------------
   A product either shows its real photo or one clean category tile. A photo
   that fails to load, or loads as an empty pixel, is swapped for the tile, so
   a card never shows a blank grey box. */
function noImgTile(p, cls) {
  const cat = String((p && p.category) || "").trim();
  return `<div class="shop-noimgtile ${cls || ""}" role="img" aria-label="${esc((cat || "Product") + " placeholder")}"><i data-lucide="${esc(categoryIcon(cat))}"></i><span>${esc(cat && cat !== "Other" ? cat : "No Product Image")}</span></div>`;
}
function validImageUrl(u) {
  return typeof u === "string" && /^(https?:)?\/\//i.test(u.trim());
}
function productImg(p, cls, attrs) {
  const url = ((p && p.images) || []).find(validImageUrl);
  if (!url) return noImgTile(p, cls);
  return `<img class="${cls || ""}" ${attrs || ""} src="${esc(url.trim())}" alt="${esc(p.name || "")}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-shop-img="${esc(String(p.category || ""))}" data-shop-cls="${esc(cls || "")}">`;
}
function swapBrokenImage(img) {
  if (!img || !img.isConnected || !img.hasAttribute("data-shop-img")) return;
  const tile = document.createElement("div");
  tile.innerHTML = noImgTile(
    { category: img.getAttribute("data-shop-img") },
    img.getAttribute("data-shop-cls") || "",
  );
  const el = tile.firstElementChild;
  if (!el) return;
  img.replaceWith(el);
  try {
    createIcons({ icons });
  } catch (_) {}
}
let imageGuardOn = false;
function guardProductImages() {
  if (imageGuardOn || typeof document === "undefined") return;
  imageGuardOn = true;
  /* error and load do not bubble, so both are caught on the way down. */
  document.addEventListener(
    "error",
    (e) => {
      const t = e.target;
      if (t && t.tagName === "IMG") swapBrokenImage(t);
    },
    true,
  );
  document.addEventListener(
    "load",
    (e) => {
      const t = e.target;
      if (t && t.tagName === "IMG" && t.hasAttribute("data-shop-img") && t.naturalWidth < 8)
        swapBrokenImage(t);
    },
    true,
  );
}

function spThumb(p) {
  guardProductImages();
  return productImg(p, "");
}

let host = null;

export function openShop(ctx) {
  const root = document.querySelector(".rd-app") || document.body;
  if (!host) {
    host = document.createElement("div");
    host.className = "shop-wrap";
    root.appendChild(host);
  }
  host.innerHTML = shell();
  host.classList.add("on");
  document.body.style.overflow = "hidden";
  guardProductImages();
  mount(ctx || {});
  track("shop_opened", { design: ctx && ctx.designLabel, room: ctx && ctx.roomLabel });
}

function closeShop() {
  if (!host) return;
  host.classList.remove("on");
  host.innerHTML = "";
  document.body.style.overflow = "";
}

function mount(ctx) {
  const $ = (id) => host.querySelector("#" + id);
  const paintIcons = () => {
    try {
      createIcons({ icons });
    } catch (_) {}
  };
  const toast = (m) => {
    const t = $("shopToast");
    if (!t) return;
    t.textContent = m;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = window.setTimeout(() => t.classList.remove("on"), 3200);
  };

  const design = {
    image: ctx.image || "",
    roomType: ctx.roomType || "Living Room",
    /* Interior, exterior or landscape: decides which objects can be tagged
       and which products can be matched. */
    space: shopSpaceOf(ctx.roomType, ctx.space),
    roomId: String(ctx.roomId || "room-unassigned"),
    roomLabel: ctx.roomLabel || "Unassigned Room",
    propertyId: String(ctx.propertyId || "prop-unassigned"),
    propertyLabel: ctx.propertyLabel || "No Property Selected",
    designId: String(ctx.designId || "design-current"),
    designLabel: ctx.designLabel || "Current Design",
    budgetMax: ctx.budgetMax || null,
    colors: ctx.colors || [],
    materials: ctx.materials || [],
  };

  let objects = [];
  let active = null;
  let results = [];
  let tab = "all";
  let sort = "match";
  let query = "";
  let priceRange = "";
  let availFilter = "";
  let merchFilter = "";
  let brandFilter = "";
  let materialFilter = "";
  let colorFilter = "";
  let dimFilter = "";
  let pref = "best";
  let hidden = [];
  let drawing = false;
  let compare = [];
  let savedLater = [];
  let dotsOn = true;
  let scanFailed = false;
  const matchCache = {};
  let catCat = "all";

  $("shopTitle").textContent = design.designLabel;
  $("shopCtx").innerHTML =
    `<span><i data-lucide="map-pin"></i>${esc(design.propertyLabel)}</span>` +
    `<span><i data-lucide="sofa"></i>${esc(design.roomLabel)}</span>` +
    (isProductSearchConfigured()
      ? ""
      : `<span class="shop-warn"><i data-lucide="triangle-alert"></i>No Retailer Feed Connected, Saved Links Only</span>`);
  const img = $("shopImg");
  if (design.image) img.src = design.image;
  else
    img.replaceWith(
      Object.assign(document.createElement("div"), {
        className: "shop-noimg",
        textContent: "No Design Image Available",
      }),
    );

  paintIcons();
  syncCounts();

  /* ---------------- detection ---------------- */
  async function detect(force) {
    $("shopScan").hidden = false;
    $("shopDotLayer").innerHTML = "";
    scanFailed = false;
    try {
      objects = await visionDetection.detect(design.image, design.roomType, {
        force: !!force,
        space: design.space,
      });
      const locked = lockedCategories(design.roomId);
      objects.forEach((o) => (o.locked = locked.indexOf(o.category) > -1));
      paintDots();
      paintCatTabs();
      if (!objects.length) {
        emptyObjects();
        paintCatalog();
      } else selectObject(objects[0]);
    } catch (e) {
      scanFailed = true;
      objects = [];
      paintDots();
      paintCatTabs();
      emptyObjects(e && e.message ? String(e.message) : "");
      $("shopResults").innerHTML = scanEmptyBlock();
      wireScanEmpty();
      paintCatalog();
    } finally {
      $("shopScan").hidden = true;
    }
  }

  function scanEmptyBlock() {
    return scanFailed
      ? `<div class="shop-empty"><b>We Could Not Scan This Image. Add Objects Manually.</b><span>Nothing was charged for the failed scan. Draw a box around any item and we will search for matching products.</span><button class="btn btn-dark btn-xs" id="shopEmptyAdd"><i data-lucide="square-dashed-mouse-pointer"></i>Add Object</button><button class="btn btn-ghost btn-xs" id="shopRetry"><i data-lucide="refresh-cw"></i>Try Again</button></div>`
      : `<div class="shop-empty"><b>No Objects Detected Confidently. Tap Add Object To Mark One Yourself.</b><span>We only place a dot when we are sure what it is sitting on.</span><button class="btn btn-dark btn-xs" id="shopEmptyAdd"><i data-lucide="square-dashed-mouse-pointer"></i>Add Object</button></div>`;
  }

  function wireScanEmpty() {
    paintIcons();
    const a = $("shopEmptyAdd");
    if (a) a.addEventListener("click", startDrawing);
    const r = $("shopRetry");
    if (r) r.addEventListener("click", () => detect(true));
  }

  function emptyObjects(msg) {
    $("shopObjs").innerHTML = `<div class="shop-empty"><b>${
      scanFailed
        ? "We Could Not Scan This Image. Add Objects Manually."
        : "No Objects Detected Confidently. Tap Add Object To Mark One Yourself."
    }</b><span>${esc(msg || "Draw a box around any item in the design and we will search for matching products.")}</span></div>`;
  }

  function confPill(o) {
    if (o.origin === "manual" || typeof o.confidence !== "number") return "";
    const low = o.confidence < 0.65;
    return `<em class="shop-conf${low ? " low" : ""}">${Math.round(o.confidence * 100)}%</em>`;
  }

  function paintDots() {
    const layer = $("shopDotLayer");
    layer.innerHTML = objects
      .map((o) => {
        const on = active && active.id === o.id;
        return (
          `<button class="shop-dot${on ? " on" : ""}${o.locked ? " locked" : ""} ${dotLabelSide(o.box.x + o.box.w / 2, o.box.y + o.box.h / 2)}" data-dot="${o.id}" style="left:${(o.box.x + o.box.w / 2) * 100}%;top:${(o.box.y + o.box.h / 2) * 100}%" title="${esc(o.label)}"><span></span><em>${esc(o.label)}${typeof o.confidence === "number" && o.origin === "auto" ? ` · ${Math.round(o.confidence * 100)}%` : ""}</em></button>` +
          (on
            ? `<div class="shop-hbox" data-box="${o.id}" style="left:${o.box.x * 100}%;top:${o.box.y * 100}%;width:${o.box.w * 100}%;height:${o.box.h * 100}%"><i class="shop-hres" data-res="${o.id}"></i></div>`
            : "")
        );
      })
      .join("");
    layer.querySelectorAll("[data-dot]").forEach((b) =>
      b.addEventListener("click", () => {
        const o = objects.find((x) => x.id === b.getAttribute("data-dot"));
        if (o) selectObject(o);
      }),
    );
    wireHotspotEdit(layer);
    $("shopObjs").innerHTML =
      `<div class="shop-objs-h">Detected Objects</div>` +
      objects
        .map(
          (o) =>
            `<button class="shop-obj${active && active.id === o.id ? " on" : ""}" data-obj="${o.id}"><i data-lucide="${o.origin === "manual" ? "square-dashed" : "circle-dot"}"></i>${esc(o.label)}${confPill(o)}${o.locked ? '<em class="shop-lockpill">Selected</em>' : ""}</button>`,
        )
        .join("");
    $("shopObjs")
      .querySelectorAll("[data-obj]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          const o = objects.find((x) => x.id === b.getAttribute("data-obj"));
          if (o) selectObject(o);
        }),
      );
    layer.classList.toggle("hide", !dotsOn);
    paintIcons();
  }

  /** Drag to reposition, corner handle to resize. Editing an auto hotspot makes it manual. */
  function wireHotspotEdit(layer) {
    const stageEl = imageFrame();
    const box = layer.querySelector("[data-box]");
    if (!box || !stageEl) return;
    const o = objects.find((x) => x.id === box.getAttribute("data-box"));
    if (!o) return;
    const clamp = (v, max) => Math.min(max, Math.max(0, v));

    const drag = (e, mode) => {
      e.preventDefault();
      e.stopPropagation();
      const r = stageEl.getBoundingClientRect();
      const sx = e.clientX,
        sy = e.clientY;
      const b0 = { ...o.box };
      const move = (ev) => {
        const dx = (ev.clientX - sx) / r.width;
        const dy = (ev.clientY - sy) / r.height;
        if (mode === "move") {
          o.box.x = clamp(b0.x + dx, 1 - b0.w);
          o.box.y = clamp(b0.y + dy, 1 - b0.h);
        } else {
          o.box.w = Math.max(0.03, Math.min(1 - b0.x, b0.w + dx));
          o.box.h = Math.max(0.03, Math.min(1 - b0.y, b0.h + dy));
        }
        box.style.left = o.box.x * 100 + "%";
        box.style.top = o.box.y * 100 + "%";
        box.style.width = o.box.w * 100 + "%";
        box.style.height = o.box.h * 100 + "%";
      };
      const up = () => {
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
        if (o.origin === "auto") {
          o.origin = "manual";
          o.confidence = undefined;
        }
        delete matchCache[design.designId + "::" + o.id];
        paintDots();
        selectObject(o);
      };
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    };

    box.addEventListener("mousedown", (e) => {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-res")) return;
      drag(e, "move");
    });
    const res = box.querySelector("[data-res]");
    if (res) res.addEventListener("mousedown", (e) => drag(e, "resize"));
  }

  function setDrawing(v) {
    drawing = !!v;
    const b = $("shopDraw");
    if (b) b.classList.toggle("on", drawing);
    const h = $("shopHint");
    if (h)
      h.textContent = drawing
        ? "Drag A Box Around The Item You Want To Shop"
        : "Tap Any Dot To Shop That Item";
  }
  function startDrawing() {
    setDrawing(true);
    const st = $("shopStage");
    if (st) st.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------------- product imagery ---------------- */
  /** Products with no real photography show one shared empty state, never the room photo. */
  function thumb(p, cls) {
    return productImg(p, cls || "");
  }

  function isSaved(id) {
    return !!savedLater.find((x) => x.id === id);
  }
  function saveBtn(p) {
    const on = isSaved(p.id);
    return `<button class="shop-bm${on ? " on" : ""}" data-bm="${p.id}" aria-label="${on ? "Remove From Saved" : "Save"}" data-tip="${on ? "Remove From Saved" : "Save"}"><i data-lucide="bookmark"></i></button>`;
  }
  function toggleSaved(p) {
    const was = isSaved(p.id);
    if (was) savedLater = savedLater.filter((x) => x.id !== p.id);
    else savedLater.push(p);
    syncCounts();
    repaintAll();
    toastUndo(was ? "Removed From Saved" : "Saved", () => {
      if (was) savedLater.push(p);
      else savedLater = savedLater.filter((x) => x.id !== p.id);
      syncCounts();
      repaintAll();
    });
    track(was ? "shop_product_unsaved" : "shop_product_saved", { merchant: p.merchant });
  }
  function toastUndo(msg, undo) {
    const t = $("shopToast");
    if (!t) return;
    t.innerHTML = `<span>${esc(msg)}</span><button class="shop-undo" type="button">Undo</button>`;
    t.classList.add("on");
    const b = t.querySelector(".shop-undo");
    if (b)
      b.addEventListener("click", () => {
        t.classList.remove("on");
        undo();
      });
    clearTimeout(t._h);
    t._h = window.setTimeout(() => t.classList.remove("on"), 4200);
  }

  /* ---------------- search ---------------- */
  /** One shared match store keyed by design + detected object id. */
  async function matchesFor(o) {
    const key = design.designId + "::" + o.id;
    if (matchCache[key]) return matchCache[key];
    const provider = visualSearchProvider();
    const found = provider.id !== "none"
      ? await provider.search({
          imageUrl: design.image,
          crop: o.box,
          category: o.category,
          query: o.label || undefined,
          space: design.space,
          traits: { colors: design.colors, materials: design.materials },
        })
      : [];
    // Nothing that is sample, mock or demo data may ever reach the workspace.
    const list = productionProducts(found).concat(manualFor(o));
    list.forEach((p) => (p.__objId = o.id));
    matchCache[key] = list;
    return list;
  }

  async function selectObject(o, opts) {
    active = o;
    catCat = o.id;
    paintDots();
    $("shopObjName").textContent = o.label + " Matches";
    $("shopObjSub").textContent =
      o.origin === "manual"
        ? "Custom object you outlined on the design."
        : "Detected in the design image.";
    $("shopLock").hidden = false;
    $("shopResults").innerHTML = skeleton();
    openSheet();
    paintCatTabs();
    track("shop_object_selected", { category: o.category });
    try {
      results = await matchesFor(o);
      paintResults();
      paintCatalog(opts && opts.scroll);
    } catch (e) {
      $("shopResults").innerHTML = errorBlock("Product search is unavailable right now.");
      wireRetry();
    }
  }

  function skeleton() {
    return `<div class="shop-skel">${Array.from({ length: 4 })
      .map(() => `<div class="shop-sk"><i></i><div><b></b><em></em><u></u></div></div>`)
      .join("")}</div>`;
  }

  function errorBlock(msg) {
    return `<div class="shop-empty"><b>Something Went Wrong</b><span>${esc(msg)} Try again, or search manually by keyword.</span><button class="btn btn-dark btn-xs" id="shopRetry"><i data-lucide="refresh-cw"></i>Try Again</button></div>`;
  }
  function wireRetry() {
    paintIcons();
    const r = $("shopRetry");
    if (r) r.addEventListener("click", () => (active ? selectObject(active) : detect()));
  }

  function activeFilterCount() {
    return [
      priceRange,
      availFilter,
      merchFilter,
      brandFilter,
      materialFilter,
      colorFilter,
      dimFilter,
    ].filter(Boolean).length;
  }

  function filtered(source) {
    let list = source ? source.slice() : tab === "saved" ? savedLater.slice() : results.slice();
    list = list.filter((p) => hidden.indexOf(p.id) < 0);
    if (tab === "close")
      list = list.filter((p) => ["exact", "close"].indexOf(safeMatchType(p)) > -1);
    if (pref === "budget") list = list.filter((p) => (priceOf(p) || 0) <= 500);
    if (pref === "premium") list = list.filter((p) => (priceOf(p) || 0) > 500);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          (p.name + " " + p.brand + " " + p.merchant + " " + p.materials.join(" "))
            .toLowerCase()
            .indexOf(q) > -1,
      );
    }
    if (priceRange) {
      const [a, b] = priceRange.split("-").map(Number);
      list = list.filter((p) => {
        const v = priceOf(p);
        return v != null && v >= a && v <= b;
      });
    }
    if (availFilter) list = list.filter((p) => p.availability === availFilter);
    if (merchFilter) list = list.filter((p) => p.merchant === merchFilter);
    if (brandFilter) list = list.filter((p) => p.brand === brandFilter);
    if (materialFilter) list = list.filter((p) => (p.materials || []).indexOf(materialFilter) > -1);
    if (colorFilter) list = list.filter((p) => (p.colors || []).indexOf(colorFilter) > -1);
    if (dimFilter) list = list.filter((p) => !p.width || p.width <= Number(dimFilter));
    if (sort === "low") list.sort((a, b) => (priceOf(a) ?? 1e9) - (priceOf(b) ?? 1e9));
    else if (sort === "high") list.sort((a, b) => (priceOf(b) ?? -1) - (priceOf(a) ?? -1));
    else if (sort === "stock")
      list.sort(
        (a, b) =>
          (a.availability === "in_stock" ? -1 : 1) - (b.availability === "in_stock" ? -1 : 1),
      );
    else
      list = rankMatches(list, {
        budgetMax: pref === "budget" ? 500 : design.budgetMax,
        category: active && active.category,
      });
    return list;
  }

  function uniq(get) {
    return Array.from(new Set(results.flatMap((p) => [].concat(get(p) || [])).filter(Boolean)));
  }

  function opts(values, current) {
    return values
      .map((v) => `<option value="${esc(v)}"${v === current ? " selected" : ""}>${esc(v)}</option>`)
      .join("");
  }

  /** Filters popover: every secondary filter lives here, never on the panel. */
  function paintFilterPop() {
    const pop = $("shopFPop");
    if (!pop) return;
    pop.innerHTML = `<div class="shop-fpop-h"><b>Filters</b><button class="shop-flink" id="shopClearF">Clear Filters</button></div>
      <label class="shop-fp"><span>Price</span><select id="shopPrice" class="shop-sel"><option value="">Any Price</option>
        <option value="0-250"${priceRange === "0-250" ? " selected" : ""}>Under $250</option>
        <option value="250-750"${priceRange === "250-750" ? " selected" : ""}>$250 To $750</option>
        <option value="750-1500"${priceRange === "750-1500" ? " selected" : ""}>$750 To $1,500</option>
        <option value="1500-99999"${priceRange === "1500-99999" ? " selected" : ""}>Over $1,500</option></select></label>
      <label class="shop-fp"><span>Availability</span><select id="shopAvail" class="shop-sel"><option value="">Any Availability</option>
        <option value="in_stock"${availFilter === "in_stock" ? " selected" : ""}>In Stock Only</option>
        <option value="limited"${availFilter === "limited" ? " selected" : ""}>Limited Stock</option></select></label>
      <label class="shop-fp"><span>Retailer</span><select id="shopMerch" class="shop-sel"><option value="">All Retailers</option>${opts(
        uniq((p) => p.merchant),
        merchFilter,
      )}</select></label>
      <label class="shop-fp"><span>Brand</span><select id="shopBrand" class="shop-sel"><option value="">All Brands</option>${opts(
        uniq((p) => p.brand),
        brandFilter,
      )}</select></label>
      <label class="shop-fp"><span>Material</span><select id="shopMat" class="shop-sel"><option value="">Any Material</option>${opts(
        uniq((p) => p.materials),
        materialFilter,
      )}</select></label>
      <label class="shop-fp"><span>Color</span><select id="shopColor" class="shop-sel"><option value="">Any Color</option>${opts(
        uniq((p) => p.colors),
        colorFilter,
      )}</select></label>
      <label class="shop-fp"><span>Dimensions</span><select id="shopDim" class="shop-sel"><option value="">Any Width</option>
        <option value="60"${dimFilter === "60" ? " selected" : ""}>Up To 60" Wide</option>
        <option value="84"${dimFilter === "84" ? " selected" : ""}>Up To 84" Wide</option>
        <option value="96"${dimFilter === "96" ? " selected" : ""}>Up To 96" Wide</option></select></label>`;
    const bind = (id, fn) => {
      const el = $(id);
      if (el)
        el.addEventListener("change", (e) => {
          fn(e.target.value);
          paintResults();
        });
    };
    bind("shopPrice", (v) => (priceRange = v));
    bind("shopAvail", (v) => (availFilter = v));
    bind("shopMerch", (v) => (merchFilter = v));
    bind("shopBrand", (v) => (brandFilter = v));
    bind("shopMat", (v) => (materialFilter = v));
    bind("shopColor", (v) => (colorFilter = v));
    bind("shopDim", (v) => (dimFilter = v));
    $("shopClearF").addEventListener("click", clearFilters);
    try {
      if (window.rdInitSelects) window.rdInitSelects(pop);
    } catch (_) {}
  }

  function clearFilters() {
    priceRange =
      availFilter =
      merchFilter =
      brandFilter =
      materialFilter =
      colorFilter =
      dimFilter =
        "";
    paintFilterPop();
    paintResults();
  }

  function paintResults() {
    const fc = $("shopFCnt");
    const n = activeFilterCount();
    if (fc) {
      fc.hidden = n === 0;
      fc.textContent = String(n);
    }
    const all = filtered();
    const list = all.slice(0, 3);
    const box = $("shopResults");
    if (!list.length) {
      box.innerHTML =
        !visualSearchProvider().configured && !activeFilterCount() && !query
          ? noProviderBlock()
          : `<div class="shop-empty"><b>No Matches In This View</b><span>Widen the price range, clear a filter, or search by keyword to find a stand-in for this item.</span><button class="btn btn-ghost btn-xs" id="shopClear"><i data-lucide="filter-x"></i>Clear Filters</button></div>`;
      paintIcons();
      wireNoProvider();
      const c = $("shopClear");
      if (c) c.addEventListener("click", resetAllFilters);
      paintCatalog();
      return;
    }
    box.innerHTML =
      `<div class="shop-count">Top ${list.length} Of ${all.length} ${all.length === 1 ? "Match" : "Matches"}</div>` +
      list.map((p) => card(p)).join("") +
      (active && all.length > 1
        ? `<button class="shop-viewall" id="shopViewAll">View All ${esc(active.label)} Matches<i data-lucide="arrow-down"></i></button>`
        : "");
    paintIcons();
    wireCards(box);
    const va = $("shopViewAll");
    if (va)
      va.addEventListener("click", () => {
        catCat = active ? active.id : "all";
        paintCatTabs();
        paintCatalog(true);
        closeSheet();
      });
    paintCatalog();
  }

  function resetAllFilters() {
    query = "";
    tab = "all";
    pref = "best";
    $("shopQ").value = "";
    $("shopPref").value = "best";
    host
      .querySelectorAll(".shop-segb")
      .forEach((t) => t.classList.toggle("on", t.getAttribute("data-tab") === "all"));
    clearFilters();
  }

  /** Shared card wiring used by both the quick-match panel and the full catalog. */
  function wireCards(box) {
    box.querySelectorAll("[data-bm]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const p = allKnownProducts().find((x) => x.id === b.getAttribute("data-bm"));
        if (p) toggleSaved(p);
      }),
    );
    box
      .querySelectorAll("[data-open]")
      .forEach((b) => b.addEventListener("click", () => openDetail(b.getAttribute("data-open"))));
    box.querySelectorAll("[data-add]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        openAdd(b.getAttribute("data-add"));
      }),
    );
    box.querySelectorAll("[data-more]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = b.parentElement.classList.contains("on");
        host.querySelectorAll(".shop-more").forEach((m) => m.classList.remove("on"));
        b.parentElement.classList.toggle("on", !open);
      }),
    );
    box.querySelectorAll("[data-act]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = b.getAttribute("data-act");
        const id = b.getAttribute("data-id");
        const p = allKnownProducts().find((x) => x.id === id);
        host.querySelectorAll(".shop-more").forEach((m) => m.classList.remove("on"));
        if (!p) return;
        if (act === "save") {
          if (!savedLater.find((x) => x.id === p.id)) savedLater.push(p);
          toast("Saved For Later");
          track("shop_product_saved", { merchant: p.merchant });
          repaintAll();
        } else if (act === "compare") {
          if (compare.find((x) => x.id === p.id)) compare = compare.filter((x) => x.id !== p.id);
          else if (compare.length >= 4) return toast("Compare Holds Four Products At A Time");
          else compare.push(p);
          syncCounts();
          repaintAll();
        } else if (act === "detail") {
          openDetail(p.id);
        } else if (act === "hide") {
          hidden.push(p.id);
          repaintAll();
        } else if (act === "remove") {
          const rec = listProducts().find((r) => r.roomId === design.roomId && r.id === p.id);
          if (rec) removeProduct(rec.recordId);
          syncCounts();
          repaintAll();
          toast("Removed From Project");
        }
      }),
    );
  }

  function allKnownProducts() {
    return Object.keys(matchCache)
      .reduce((acc, k) => acc.concat(matchCache[k]), [])
      .concat(savedLater)
      .concat(results);
  }

  function repaintAll() {
    paintResults();
  }

  /* ---------------- full catalog ---------------- */
  function paintCatTabs() {
    const wrap = $("shopCatTabs");
    if (!wrap) return;
    if (!objects.length) {
      wrap.innerHTML = "";
      return;
    }
    const tabs = [["all", "All Products"]].concat(objects.map((o) => [o.id, o.label]));
    wrap.innerHTML = tabs
      .map(
        (t) =>
          `<button class="shop-cattab${catCat === t[0] ? " on" : ""}" role="tab" data-cat="${esc(t[0])}">${esc(t[1])}</button>`,
      )
      .join("");
    wrap.querySelectorAll("[data-cat]").forEach((b) =>
      b.addEventListener("click", () => {
        catCat = b.getAttribute("data-cat");
        paintCatTabs();
        const o = objects.find((x) => x.id === catCat);
        if (o && o !== active) selectObject(o);
        else paintCatalog();
      }),
    );
  }

  async function paintCatalog(scrollTo) {
    const grid = $("shopCatGrid");
    if (!grid) return;
    if (!objects.length) {
      grid.innerHTML = `<div class="shop-empty"><b>No Shoppable Objects Detected</b><span>Draw a box around any item in the design and we will search for matching products.</span></div>`;
      return;
    }
    const targets = catCat === "all" ? objects : objects.filter((o) => o.id === catCat);
    const excludeIds = {};
    if (catCat === "all" && active)
      (matchCache[design.designId + "::" + active.id] || []).forEach((p) => (excludeIds[p.id] = 1));
    if (!targets.length) return;
    const missing = targets.filter((o) => !matchCache[design.designId + "::" + o.id]);
    if (missing.length) {
      grid.innerHTML = skeletonGrid();
      try {
        await Promise.all(missing.map((o) => matchesFor(o)));
      } catch (e) {
        grid.innerHTML = errorBlock("The product catalog could not load.");
        wireRetry();
        return;
      }
    }
    const seen = {};
    let pool = [];
    targets.forEach((o) => {
      (matchCache[design.designId + "::" + o.id] || []).forEach((p) => {
        if (seen[p.id] || excludeIds[p.id]) return;
        seen[p.id] = 1;
        pool.push(p);
      });
    });
    const list = filtered(tab === "saved" ? savedLater : pool);
    if (!list.length) {
      grid.innerHTML =
        !visualSearchProvider().configured && !activeFilterCount() && !query
          ? noProviderBlock()
          : `<div class="shop-empty"><b>No Products In This View</b><span>Clear a filter or search by keyword to see more products for this room.</span><button class="btn btn-ghost btn-xs" id="shopCatClear"><i data-lucide="filter-x"></i>Clear Filters</button></div>`;
      paintIcons();
      wireNoProvider();
      const c = $("shopCatClear");
      if (c) c.addEventListener("click", resetAllFilters);
      return;
    }
    grid.innerHTML = list.map((p) => card(p, true)).join("");
    paintIcons();
    wireCards(grid);
    if (scrollTo) {
      const sec = $("shopCat");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function skeletonGrid() {
    return Array.from({ length: 4 })
      .map(() => `<div class="shop-sk big"><i></i><div><b></b><em></em><u></u></div></div>`)
      .join("");
  }

  function openSheet() {
    host.classList.add("sheet-on");
  }
  function closeSheet() {
    host.classList.remove("sheet-on");
  }

  /** Real retailer links the user saved for this room, matched to the object. */
  function manualFor(o) {
    return listManualProducts(design.roomId).filter(
      (p) => !o || !p.category || p.category === "Other" || p.category === o.category,
    );
  }

  function checkedLabel(p) {
    if (p.availability === "unavailable") return "No Longer Available At This Retailer.";
    if (priceOf(p) == null) return "No Price Saved For This Product.";
    return (
      lastCheckedLabel(p.lastVerified) +
      (isPriceStale(p.lastVerified) ? ", Verify On The Retailer Page." : ".")
    );
  }

  /** Availability is only shown when a connected source actually reported it. */
  function availabilityTag(p) {
    if (p.availability === "unknown")
      return `<span class="shop-tag amb">Availability Not Checked</span>`;
    if (p.availability === "unavailable")
      return `<span class="shop-tag bad">No Longer Available</span>`;
    return `<span class="shop-tag ${p.availability === "in_stock" ? "ok" : "amb"}">${availabilityLabel(p.availability)}</span>`;
  }

  /** Honest empty state used whenever no product provider is connected. */
  function noProviderBlock() {
    return `<div class="shop-empty"><b>No Product Provider Connected Yet</b>
      <span>We do not show sample or placeholder inventory. Save a real retailer link for this item, or import a CSV of products you already sourced.</span>
      <button class="btn btn-dark btn-xs" id="shopAddLink"><i data-lucide="link"></i>Save Product Link</button>
      <button class="btn btn-ghost btn-xs" id="shopImportCsv"><i data-lucide="upload"></i>Import CSV</button>
      <span class="shop-disc-s">${esc(AFFILIATE_DISCLOSURE)}</span></div>`;
  }

  function wireNoProvider() {
    paintIcons();
    const a = $("shopAddLink");
    if (a) a.addEventListener("click", openLinkForm);
    const c = $("shopImportCsv");
    if (c) c.addEventListener("click", openCsvForm);
  }

  function openLinkForm() {
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr">
      <div class="shop-dr-h"><b>Save Product Link</b><button class="icon-btn" id="drClose" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b">
        <label class="shop-f col"><span>Retailer Link</span><input id="mlUrl" type="url" placeholder="https://retailer.com/product"></label>
        <label class="shop-f col"><span>Product Title</span><input id="mlTitle" type="text" placeholder="What is it?"></label>
        <label class="shop-f col"><span>Price You Saw (Optional)</span><input id="mlPrice" type="number" min="0" step="0.01" placeholder="Leave blank if unknown"></label>
        <label class="shop-f col"><span>Image URL (Optional)</span><input id="mlImg" type="url" placeholder="https://"></label>
        <div class="shop-disc"><i data-lucide="info"></i><span>We store only what you enter. We never invent price, stock, shipping or discounts.</span></div>
      </div>
      <div class="shop-dr-f"><button class="btn btn-dark btn-xs" id="mlGo"><i data-lucide="check"></i>Save Product</button><button class="btn btn-ghost btn-xs" id="mlCancel">Cancel</button></div>
    </div>`;
    paintIcons();
    $("drClose").addEventListener("click", () => (d.hidden = true));
    $("mlCancel").addEventListener("click", () => (d.hidden = true));
    $("mlGo").addEventListener("click", () => {
      try {
        const price = $("mlPrice").value.trim();
        const product = createManualProduct({
          url: $("mlUrl").value.trim(),
          title: $("mlTitle").value.trim(),
          image: $("mlImg").value.trim(),
          price: price ? Number(price) : undefined,
          category: active ? active.category : "Other",
        });
        saveManualProducts(design.roomId, [product]);
        d.hidden = true;
        toast("Product Link Saved");
        if (active) selectObject(active);
        else paintResults();
      } catch (e) {
        toast(e && e.message ? String(e.message) : "That Link Could Not Be Saved");
      }
    });
  }

  function openCsvForm() {
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr">
      <div class="shop-dr-h"><b>Import Products From CSV</b><button class="icon-btn" id="drClose" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b">
        <div class="shop-disc"><i data-lucide="info"></i><span>Columns: url, title, price, currency, image, category, merchant. Only the url column is required.</span></div>
        <label class="shop-f col"><span>Paste CSV</span><textarea id="csvText" rows="8" placeholder="url,title,price"></textarea></label>
        <input id="csvFile" type="file" accept=".csv,text/csv">
        <div id="csvErr" class="shop-disc" hidden></div>
      </div>
      <div class="shop-dr-f"><button class="btn btn-dark btn-xs" id="csvGo"><i data-lucide="check"></i>Import Products</button><button class="btn btn-ghost btn-xs" id="csvCancel">Cancel</button></div>
    </div>`;
    paintIcons();
    $("drClose").addEventListener("click", () => (d.hidden = true));
    $("csvCancel").addEventListener("click", () => (d.hidden = true));
    $("csvFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) $("csvText").value = await f.text();
    });
    $("csvGo").addEventListener("click", () => {
      const res = parseProductCsv($("csvText").value);
      if (!res.products.length) {
        const box = $("csvErr");
        box.hidden = false;
        box.innerHTML = `<i data-lucide="triangle-alert"></i><span>${esc(res.errors[0] || "No products were found in that file.")}</span>`;
        paintIcons();
        return;
      }
      const added = saveManualProducts(design.roomId, res.products);
      d.hidden = true;
      toast(added + (added === 1 ? " Product Imported" : " Products Imported"));
      if (active) selectObject(active);
      else paintResults();
    });
  }

  function card(p, big) {
    const mt = safeMatchType(p);
    const inCmp = !!compare.find((x) => x.id === p.id);
    const added = !!listProducts().find((r) => r.roomId === design.roomId && r.id === p.id);
    // Two status labels at most: match closeness, then availability.
    const matchLabel =
      mt === "exact" && p.verifiedSku
        ? "Exact Product"
        : mt === "close"
          ? "Close Match"
          : "Similar Match";
    const dims = [p.width && p.width + '" W', p.depth && p.depth + '" D']
      .filter(Boolean)
      .join(" × ");
    return `<div class="shop-card${big ? " big" : ""}" data-open="${p.id}">
      <div class="shop-card-img">${thumb(p)}${saveBtn(p)}</div>
      <div class="shop-card-b">
        <div class="shop-card-t"><b>${esc(p.name)}</b><span class="shop-price">${money(priceOf(p))}${p.salePrice && p.regularPrice && p.regularPrice > p.salePrice ? `<s>${money(p.regularPrice)}</s>` : ""}</span></div>
        <div class="shop-meta">${esc(sellerLine(p))}${dims ? " &middot; " + dims : ""}</div>
        <div class="shop-tagrow">
          <span class="shop-tag ${mt === "exact" ? "ok" : "amb"}">${matchLabel}</span>
          ${availabilityTag(p)}
        </div>
        <div class="shop-checked">${esc(checkedLabel(p))}</div>
        <div class="shop-why">${esc(p.matchNotes[0] || "Matched on category and palette.")}</div>
        <div class="shop-card-a">
          ${
            added
              ? `<button class="btn btn-dark btn-xs is-added" disabled><i data-lucide="check"></i>Added</button>`
              : `<button class="btn btn-dark btn-xs" data-add="${p.id}"><i data-lucide="plus"></i>Add To Project</button>`
          }
          <div class="shop-more">
            <button class="shop-morebtn" data-more="${p.id}" aria-label="More actions"><i data-lucide="more-horizontal"></i></button>
            <div class="shop-moremenu">
              <button data-act="compare" data-id="${p.id}">${inCmp ? "Remove From Compare" : "Compare"}</button>
              <a href="${esc(p.affiliateUrl || p.productUrl)}" target="_blank" rel="noopener noreferrer sponsored">View At Retailer</a>
              <button data-act="detail" data-id="${p.id}">Product Details</button>
              ${added ? `<button data-act="remove" data-id="${p.id}">Remove From Project</button>` : `<button data-act="hide" data-id="${p.id}">Hide This Match</button>`}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- detail drawer ---------------- */
  function productImages(p) {
    return (p.images || []).filter(Boolean);
  }
  function galleryHtml(p) {
    const imgs = productImages(p);
    if (!imgs.length) {
      return `<div class="shop-dr-gal"><div class="shop-img-box empty"><div class="shop-noimgtile big"><i data-lucide="${esc(categoryIcon(p.category))}"></i><span>No Product Image</span></div></div></div>`;
    }
    const thumbs = imgs.slice(0, 5);
    const multi = imgs.length > 1;
    return `<div class="shop-dr-gal" id="drGal">
      <div class="shop-img-box"><img id="drGalMain" src="${esc(imgs[0])}" alt="${esc(p.name)}" referrerpolicy="no-referrer" data-shop-img="${esc(String(p.category || ""))}" data-shop-cls="">
        ${multi ? `<button class="shop-gal-nav prev" data-gal="prev" aria-label="Previous Image"><i data-lucide="chevron-left"></i></button><button class="shop-gal-nav next" data-gal="next" aria-label="Next Image"><i data-lucide="chevron-right"></i></button><span class="shop-gal-count" id="drGalCount">1 of ${imgs.length}</span>` : ""}
      </div>
      ${multi ? `<div class="shop-gal-thumbs">${thumbs.map((u, i) => `<button class="shop-gal-th${i === 0 ? " on" : ""}" data-gal-i="${i}" aria-label="Image ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join("")}</div>` : ""}
    </div>`;
  }
  function wireGallery(p) {
    const imgs = productImages(p);
    if (imgs.length < 1) return;
    const main = $("drGalMain");
    if (!main) return;
    let i = 0;
    const set = (n) => {
      i = (n + imgs.length) % imgs.length;
      main.src = imgs[i];
      const c = $("drGalCount");
      if (c) c.textContent = `${i + 1} of ${imgs.length}`;
      document
        .querySelectorAll(".shop-gal-th")
        .forEach((b) => b.classList.toggle("on", Number(b.getAttribute("data-gal-i")) === i));
    };
    document.querySelectorAll("[data-gal]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        set(i + (b.getAttribute("data-gal") === "next" ? 1 : -1));
      }),
    );
    document
      .querySelectorAll(".shop-gal-th")
      .forEach((b) => b.addEventListener("click", () => set(Number(b.getAttribute("data-gal-i")))));
    main.addEventListener("click", () => {
      const lb = document.createElement("div");
      lb.className = "shop-lightbox";
      lb.innerHTML = `<img src="${esc(imgs[i])}" alt="${esc(p.name)}">`;
      lb.addEventListener("click", () => lb.remove());
      document.body.appendChild(lb);
    });
  }
  function openDetail(id) {
    const p = results.concat(savedLater).find((x) => x.id === id);
    if (!p) return;
    const mt = safeMatchType(p);
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr">
      <div class="shop-dr-h"><b>Product Detail</b>${saveBtn(p)}<button class="icon-btn" id="drClose" aria-label="Close product detail"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b">
        ${galleryHtml(p)}

        <h4>${esc(p.name)}</h4>
        <div class="shop-meta">${esc(sellerLine(p))}</div>
        <div class="shop-dr-price">${money(priceOf(p))}${p.salePrice ? `<s>${money(p.regularPrice)}</s>` : ""}<span class="shop-tag ${p.availability === "in_stock" ? "ok" : "amb"}">${availabilityLabel(p.availability)}</span></div>
        <div class="shop-tagrow"><span class="shop-tag ${mt === "exact" ? "ok" : "amb"}">${matchTypeLabel(mt)}</span><span class="shop-tag">${matchStrengthLabel(p.matchStrength)}</span></div>
        <div class="shop-dr-sec"><b>Why This Was Matched</b><ul>${p.matchNotes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>
        <div class="shop-dr-sec"><b>Specifications</b><dl>
          ${p.width || p.depth || p.height ? `<div><dt>Dimensions</dt><dd>${[p.width && p.width + '" W', p.depth && p.depth + '" D', p.height && p.height + '" H'].filter(Boolean).join(" × ")}</dd></div>` : ""}
          <div><dt>Materials</dt><dd>${esc(p.materials.join(", ") || "Not Listed")}</dd></div>
          <div><dt>Colors</dt><dd>${esc(p.colors.join(", ") || "Not Listed")}</dd></div>
          <div><dt>Delivery</dt><dd>${esc(p.delivery || "Not Listed")}</dd></div>
          <div><dt>Verified With Retailer</dt><dd>${p.verifiedSku ? "Yes" : '<span class="shop-tag amb">Not Yet Connected</span>'}</dd></div>
        </dl></div>
        <div class="shop-disc"><i data-lucide="clock"></i><span>${esc(checkedLabel(p))} Confirm the current price and availability on the retailer page before buying.</span></div>
        <div class="shop-disc"><i data-lucide="badge-percent"></i><span>${esc(AFFILIATE_DISCLOSURE)}</span></div>
        <div class="shop-disc"><i data-lucide="info"></i><span>${DISCLOSURE}</span></div>
      </div>
      <div class="shop-dr-f">
        <button class="btn btn-dark btn-xs" id="drAdd"><i data-lucide="plus"></i>Add To Project</button>
        <button class="btn btn-ghost btn-xs" id="drSave"><i data-lucide="bookmark"></i>Save For Later</button>
        <a class="btn btn-ghost btn-xs" href="${esc(p.affiliateUrl || p.productUrl)}" target="_blank" rel="noopener noreferrer sponsored"><i data-lucide="external-link"></i>View At Retailer</a>
      </div>
    </div>`;
    paintIcons();
    wireGallery(p);
    $("drClose").addEventListener("click", () => (d.hidden = true));

    $("drAdd").addEventListener("click", () => openAdd(p.id));
    const syncDrSave = () => {
      const b = $("drSave");
      if (b)
        b.innerHTML = `<i data-lucide="bookmark"></i>${isSaved(p.id) ? "Saved" : "Save For Later"}`;
      const bm = d.querySelector("[data-bm]");
      if (bm) bm.classList.toggle("on", isSaved(p.id));
      paintIcons();
    };
    syncDrSave();
    $("drSave").addEventListener("click", () => {
      toggleSaved(p);
      syncDrSave();
    });
    d.querySelectorAll("[data-bm]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleSaved(p);
        syncDrSave();
      }),
    );
    track("shop_product_viewed", { merchant: p.merchant, category: p.category });
  }

  /* ---------------- add to project ---------------- */
  function openAdd(id) {
    const p = results.concat(savedLater).find((x) => x.id === id);
    if (!p) return;
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr">
      <div class="shop-dr-h"><b>Add To Project</b><button class="icon-btn" id="drClose" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b">
        <div class="shop-mini">${thumb(p, "mini")}<div><b>${esc(p.name)}</b><span>${esc(p.merchant)} &middot; ${money(priceOf(p))}</span></div></div>
        <label class="shop-f"><span>Quantity</span><input id="afQty" type="number" min="1" value="1"></label>
        <label class="shop-f"><span>Room</span><input id="afRoom" type="text" value="${esc(design.roomLabel)}" readonly></label>
        <label class="shop-f"><span>Price Tier</span><select id="afCat">${BUDGET_CATS.map((x) => `<option>${x}</option>`).join("")}</select></label>
        <div class="shop-adv">
          <button type="button" class="shop-adv-t" id="afMore" aria-expanded="false">More Options<i data-lucide="chevron-down"></i></button>
          <div class="shop-adv-b" id="afMoreB" hidden>
            <label class="shop-f"><span>Phase</span><select id="afPhase">${PHASES.map((x) => `<option${x === "Furnishing" ? " selected" : ""}>${x}</option>`).join("")}</select></label>
            <label class="shop-f"><span>Status</span><select id="afStatus"><option value="selected">Selected</option><option value="saved">Saved</option><option value="approved">Approved</option></select></label>
            <label class="shop-f col"><span>Notes</span><textarea id="afNote" rows="2" placeholder="Anything the buyer or client should know"></textarea></label>
          </div>
        </div>
      </div>
      <div class="shop-dr-f"><button class="btn btn-dark btn-xs" id="afGo"><i data-lucide="check"></i>Add To Project</button><button class="btn btn-ghost btn-xs" id="afCancel">Cancel</button></div>
    </div>`;
    paintIcons();
    try {
      if (window.rdInitSelects) window.rdInitSelects(d);
    } catch (_) {}
    $("drClose").addEventListener("click", () => (d.hidden = true));
    $("afCancel").addEventListener("click", () => (d.hidden = true));
    $("afMore").addEventListener("click", () => {
      const b = $("afMoreB");
      b.hidden = !b.hidden;
      $("afMore").setAttribute("aria-expanded", String(!b.hidden));
      $("afMore").classList.toggle("on", !b.hidden);
    });
    $("afGo").addEventListener("click", () => {
      const r = addProduct({
        product: p,
        status: $("afStatus").value,
        quantity: Math.max(1, Number($("afQty").value) || 1),
        propertyId: design.propertyId,
        propertyLabel: design.propertyLabel,
        roomId: design.roomId,
        roomLabel: design.roomLabel,
        designId: design.designId,
        designLabel: design.designLabel,
        hotspotId: active ? active.id : "",
        detectedCategory: active ? active.category : p.category,
        phase: $("afPhase").value,
        priceTier: $("afCat").value,
        notes: $("afNote").value.trim(),
        dnaScope: "none",
      });
      d.hidden = true;
      syncCounts();
      if (active) active.locked = true;
      paintDots();
      paintResults();
      toast(r.duplicate ? "Product Already On This Room, Updated Instead" : "Added To Project");
      track("shop_product_added", {
        merchant: p.merchant,
        category: p.category,
        price: priceOf(p),
      });
    });
  }

  /* ---------------- selected products + compare ---------------- */
  function openSelected() {
    const list = roomSelections(design.roomId);
    const roll = shoppingTotal((r) => r.roomId === design.roomId);
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr">
      <div class="shop-dr-h"><b>Selected Products</b><button class="icon-btn" id="drClose" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b">
        ${
          list.length
            ? list
                .map(
                  (
                    r,
                  ) => `<div class="shop-mini">${thumb(r, "mini")}<div><b>${esc(r.name)}</b><span>${esc(r.merchant)} &middot; ${money(priceOf(r))} &times; ${r.quantity} &middot; ${STATUS_LABEL[r.status]}</span></div>
                  <button class="icon-btn" data-rm="${r.recordId}" aria-label="Remove product"><i data-lucide="trash-2"></i></button></div>`,
                )
                .join("")
            : `<div class="shop-empty"><b>Nothing Selected Yet</b><span>Add products from the matches panel and they appear here and on the Products page.</span></div>`
        }
        <div class="shop-roll"><div><span>Products</span><b>${roll.count}</b></div>
          ${roll.unpriced ? `<div><span>Without A Saved Price</span><b>${roll.unpriced}</b></div>` : ""}
          <div class="tot"><span>Shopping Total</span><b>${money(roll.subtotal)}</b></div></div>
        <div class="shop-disc"><i data-lucide="info"></i><span>This is a shopping total for the products you saved. It is not a renovation budget or project cost estimate, and excludes tax, delivery, labor and materials.</span></div>
      </div>
      <div class="shop-dr-f"><button class="btn btn-dark btn-xs" id="selGo"><i data-lucide="shopping-bag"></i>Open Products Page</button></div>
    </div>`;
    paintIcons();
    $("drClose").addEventListener("click", () => (d.hidden = true));
    d.querySelectorAll("[data-rm]").forEach((b) =>
      b.addEventListener("click", () => {
        removeProduct(b.getAttribute("data-rm"));
        syncCounts();
        openSelected();
      }),
    );
    $("selGo").addEventListener("click", () => {
      closeShop();
      if (typeof ctx.go === "function") ctx.go("products");
    });
  }

  function openCompare() {
    if (compare.length < 2) return toast("Select At Least Two Products To Compare");
    const d = $("shopDrawer");
    d.hidden = false;
    d.innerHTML = `<div class="shop-dr wide">
      <div class="shop-dr-h"><b>Compare Products</b><button class="icon-btn" id="drClose" aria-label="Close"><i data-lucide="x"></i></button></div>
      <div class="shop-dr-b"><div class="shop-cmp">${compare
        .map(
          (p) => `<div class="shop-cmp-c">${thumb(p, "cmp")}<b>${esc(p.name)}</b>
        <span class="shop-meta">${esc(p.merchant)}</span>
        <div class="shop-price">${money(priceOf(p))}</div>
        <dl><div><dt>Size</dt><dd>${[p.width && p.width + '"', p.depth && p.depth + '"', p.height && p.height + '"'].filter(Boolean).join(" × ") || "Not Listed"}</dd></div>
        <div><dt>Material</dt><dd>${esc(p.materials.join(", ") || "Not Listed")}</dd></div>
        <div><dt>Stock</dt><dd>${availabilityLabel(p.availability)}</dd></div>
        <div><dt>Match</dt><dd>${matchStrengthLabel(p.matchStrength)}</dd></div></dl>
        <button class="btn btn-dark btn-xs" data-add="${p.id}"><i data-lucide="plus"></i>Add To Project</button></div>`,
        )
        .join("")}</div></div>
    </div>`;
    paintIcons();
    $("drClose").addEventListener("click", () => (d.hidden = true));
    d.querySelectorAll("[data-add]").forEach((b) =>
      b.addEventListener("click", () => openAdd(b.getAttribute("data-add"))),
    );
  }

  function syncCounts() {
    const savedTab = host.querySelector('.shop-segb[data-tab="saved"]');
    if (savedTab)
      savedTab.textContent = savedLater.length ? `Saved (${savedLater.length})` : "Saved";
    const s = $("shopSelCnt");
    if (s) s.textContent = String(listProducts().filter((r) => r.roomId === design.roomId).length);
    const c = $("shopCmpCnt");
    if (c) c.textContent = String(compare.length);
    const cb = $("shopCompareBtn");
    if (cb) {
      cb.disabled = compare.length < 2;
      cb.setAttribute(
        "data-tip",
        compare.length < 2
          ? "Select At Least Two Products To Compare"
          : "Compare " + compare.length + " Products",
      );
    }
  }

  /**
   * The overlay frame is shrink-wrapped to the rendered image, so pointer
   * positions measured against it map 1:1 to normalized image coordinates.
   */
  function imageFrame() {
    return $("shopFrame") || $("shopImg") || $("shopStage");
  }

  /* ---------------- manual object draw ---------------- */
  const stage = $("shopStage");
  let start = null;
  let ghost = null;
  stage.addEventListener("mousedown", (e) => {
    if (!drawing) return;
    const r = imageFrame().getBoundingClientRect();
    start = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    ghost = document.createElement("div");
    ghost.className = "shop-ghost";
    imageFrame().appendChild(ghost);
  });
  stage.addEventListener("mousemove", (e) => {
    if (!drawing || !start || !ghost) return;
    const r = imageFrame().getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    Object.assign(ghost.style, {
      left: Math.min(x, start.x) * 100 + "%",
      top: Math.min(y, start.y) * 100 + "%",
      width: Math.abs(x - start.x) * 100 + "%",
      height: Math.abs(y - start.y) * 100 + "%",
    });
  });
  stage.addEventListener("mouseup", (e) => {
    if (!drawing || !start) return;
    const r = imageFrame().getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    const box = {
      x: Math.min(x, start.x),
      y: Math.min(y, start.y),
      w: Math.abs(x - start.x),
      h: Math.abs(y - start.y),
    };
    if (ghost) ghost.remove();
    ghost = null;
    start = null;
    drawing = false;
    $("shopDraw").classList.remove("on");
    if (box.w < 0.03 || box.h < 0.03) return;
    const cat = window.prompt(
      "What Is This Item? For example: " + shopCategoriesFor(design.space).slice(0, 5).join(", "),
      shopCategoriesFor(design.space)[0] || "Chair",
    );
    if (!cat) return;
    const o = {
      id: "manual-" + Date.now(),
      category: cat.trim(),
      label: cat.trim(),
      box,
      origin: "manual",
    };
    objects.push(o);
    selectObject(o);
    track("shop_manual_object", { category: o.category });
  });

  /* ---------------- wiring ---------------- */
  $("shopClose").addEventListener("click", closeShop);
  const pc = $("shopPanelClose");
  if (pc) pc.addEventListener("click", closeSheet);
  $("shopDetect").addEventListener("click", () => detect(true));
  $("shopSelBtn").addEventListener("click", openSelected);
  $("shopCompareBtn").addEventListener("click", openCompare);
  $("shopDraw").addEventListener("click", () => setDrawing(!drawing));
  $("shopShareRoom").addEventListener("click", async () => {
    const url = buildShopRoomUrl({
      slug: ctx.shareSlug || DEFAULT_SHOP_ROOM_SLUG,
      ref: sanitizeRef(ctx.shareRef),
      origin: window.location.origin,
    });
    try {
      await navigator.clipboard.writeText(url);
    } catch (_) {
      // No async clipboard (older browser or blocked permission).
      const box = document.createElement("textarea");
      box.value = url;
      box.setAttribute("readonly", "");
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (_) {}
      box.remove();
      if (!ok) return toast("That Link Could Not Be Copied");
    }
    toast("Shoppable Room Link Copied");
    track("shop_copy_room_link", { slug: ctx.shareSlug || DEFAULT_SHOP_ROOM_SLUG });
  });
  $("shopDots").addEventListener("click", () => {
    dotsOn = !dotsOn;
    $("shopDotLayer").classList.toggle("hide", !dotsOn);
    $("shopDots").innerHTML =
      `<i data-lucide="${dotsOn ? "eye" : "eye-off"}"></i>${dotsOn ? "Hide Dots" : "Show Dots"}`;
    paintIcons();
  });
  $("shopLock").addEventListener("click", () =>
    toast("This Selection Now Applies To Every View Of This Room"),
  );
  host.querySelectorAll(".shop-segb").forEach((b) =>
    b.addEventListener("click", () => {
      tab = b.getAttribute("data-tab");
      host.querySelectorAll(".shop-segb").forEach((x) => x.classList.toggle("on", x === b));
      paintResults();
    }),
  );
  let qt = null;
  $("shopQ").addEventListener("input", (e) => {
    query = e.target.value.trim();
    clearTimeout(qt);
    qt = window.setTimeout(paintResults, 180);
  });
  $("shopSort").addEventListener("change", (e) => {
    sort = e.target.value;
    paintResults();
  });
  $("shopPref").addEventListener("change", (e) => {
    pref = e.target.value;
    paintResults();
  });
  paintFilterPop();
  $("shopFiltersBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const pop = $("shopFPop");
    pop.hidden = !pop.hidden;
    $("shopFiltersBtn").setAttribute("aria-expanded", String(!pop.hidden));
  });
  host.addEventListener("click", (e) => {
    const pop = $("shopFPop");
    if (pop && !pop.hidden && !e.target.closest(".shop-fwrap")) pop.hidden = true;
    if (!e.target.closest(".shop-more"))
      host.querySelectorAll(".shop-more").forEach((m) => m.classList.remove("on"));
  });
  $("shopDiscT").addEventListener("click", () => {
    const b = $("shopDiscB");
    b.hidden = !b.hidden;
    $("shopDiscT").setAttribute("aria-expanded", String(!b.hidden));
  });
  host.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeShop();
  });
  /* Escape works wherever focus sits, and leaving the workspace by any
     other route must never leave the page scroll locked behind the overlay. */
  if (!window.__rdShopGlobals) {
    window.__rdShopGlobals = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && host && host.classList.contains("on")) closeShop();
    });
    window.addEventListener("hashchange", () => {
      if (host && host.classList.contains("on")) closeShop();
    });
  }

  refreshProductSearchStatus().then((on) => {
    const warn = host && host.querySelector(".shop-warn");
    if (on && warn) warn.remove();
    if (on && active) {
      delete matchCache[design.designId + "::" + active.id];
      selectObject(active);
    }
  });
  decorateAffiliateLinks(host);

  detect();
}

/** Renders the selected-product list into the existing Products page. */
export function renderSelectedProducts(mountEl, go) {
  if (!mountEl) return;
  const list = listProducts();
  const roll = shoppingTotal();
  if (!list.length) {
    mountEl.innerHTML = `<div class="card"><div class="card-b"><b style="display:block;margin-bottom:5px">No Products Selected Yet</b>
      <span style="font-size:.8rem;color:var(--mute-2)">Open any saved design and choose Shop This Design to source real products from the image. Everything you add lands here.</span></div></div>`;
    return;
  }
  const groups = {};
  list.forEach((r) => {
    const k = r.roomLabel || "Unassigned Room";
    (groups[k] = groups[k] || []).push(r);
  });
  mountEl.innerHTML =
    Object.keys(groups)
      .map(
        (
          k,
        ) => `<div class="sp-group"><div class="sp-group-h"><b>${esc(k)}</b><span>${groups[k].length} Products</span></div>
    ${groups[k]
      .map(
        (r) => `<div class="sp-row">${spThumb(r)}
      <div class="sp-main"><b>${esc(r.name)}</b><span>${esc(sellerLine(r))} &middot; ${esc(r.priceTier || "Unassigned Price Tier")} &middot; ${esc(r.phase)}</span></div>
      <span class="shop-tag">${STATUS_LABEL[r.status]}</span>
      <span class="sp-price">${money(priceOf(r))}${r.quantity > 1 ? ` &times; ${r.quantity}` : ""}<em class="shop-checked">${esc(lastCheckedLabel(r.lastVerified))}</em></span>
      <a class="btn btn-ghost btn-xs" href="${esc(r.affiliateUrl || r.productUrl)}" target="_blank" rel="noopener noreferrer sponsored"><i data-lucide="external-link"></i>Retailer</a>
      <button class="btn btn-ghost btn-xs" data-sp-approve="${r.recordId}"><i data-lucide="check"></i>Approve</button>
      <button class="icon-btn" data-sp-rm="${r.recordId}" aria-label="Remove product"><i data-lucide="trash-2"></i></button></div>`,
      )
      .join("")}</div>`,
      )
      .join("") +
    `<div class="shop-roll"><div><span>Products</span><b>${roll.count}</b></div>
    ${roll.unpriced ? `<div><span>Without A Saved Price</span><b>${roll.unpriced}</b></div>` : ""}
    <div class="tot"><span>Shopping Total</span><b>${money(roll.subtotal)}</b></div></div>
    <div class="shop-disc"><i data-lucide="info"></i><span>This is a shopping total for the products you saved. It is not a renovation budget or project cost estimate.</span></div>
    <div class="shop-disc"><i data-lucide="info"></i><span>${DISCLOSURE}</span></div>`;
  try {
    createIcons({ icons });
  } catch (_) {}
  mountEl.querySelectorAll("[data-sp-rm]").forEach((b) =>
    b.addEventListener("click", () => {
      removeProduct(b.getAttribute("data-sp-rm"));
      renderSelectedProducts(mountEl, go);
    }),
  );
  mountEl.querySelectorAll("[data-sp-approve]").forEach((b) =>
    b.addEventListener("click", () => {
      setStatus(b.getAttribute("data-sp-approve"), "approved");
      renderSelectedProducts(mountEl, go);
    }),
  );
}
