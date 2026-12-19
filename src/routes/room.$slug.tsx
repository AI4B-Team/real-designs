import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Link2 } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import { track } from "@/lib/analytics";
import { APP_LD, breadcrumbLd, jsonLd } from "@/lib/json-ld";
import { getRequestOrigin } from "@/lib/origin.functions";
import { buildShopRoomUrl, sanitizeRef, sumShopRoomProducts } from "@/lib/shop-room";
import { getShopRoomShowcase } from "@/lib/shop-room.functions";
import { absoluteUrl, SITE_URL } from "@/lib/site";
import "@/styles/rd-site.css";
import "@/styles/rd-shop-room.css";

export const Route = createFileRoute("/room/$slug")({
  validateSearch: (search: Record<string, unknown>): { ref?: string } => {
    const ref = sanitizeRef(search["ref"]);
    return ref ? { ref } : {};
  },
  loader: async ({ params }) => {
    const [room, origin] = await Promise.all([
      getShopRoomShowcase({ data: { slug: params.slug } }),
      getRequestOrigin(),
    ]);
    if (!room) throw notFound();
    return { room, origin };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Room Not Found | REAL DESIGNS" }, { name: "robots", content: "noindex" }],
      };
    }
    const { room, origin } = loaderData;
    const path = `/room/${room.slug}`;
    const title = `Shop This Room: ${room.title} | REAL DESIGNS`;
    const image = `${origin || SITE_URL}${room.afterImage}`;
    return {
      meta: [
        { title },
        { name: "description", content: room.description },
        { name: "robots", content: "index, follow" },
        { property: "og:title", content: title },
        { property: "og:description", content: room.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: absoluteUrl(path) },
        { property: "og:image", content: image },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: room.description },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: absoluteUrl(path) }],
      scripts: [
        breadcrumbLd([
          ["Home", "/"],
          ["Explore Design Styles", "/explore"],
          [room.title, path],
        ]),
        jsonLd({
          "@type": "ItemList",
          name: `Products In ${room.title}`,
          numberOfItems: room.products.length,
          itemListElement: room.products.map((p) => ({
            "@type": "ListItem",
            position: p.pin,
            item: {
              "@type": "Product",
              name: p.name,
              category: p.category,
              image,
              offers: {
                "@type": "Offer",
                url: p.productUrl,
                seller: { "@type": "Organization", name: p.merchant },
                // A price is published only when the retailer's price is known.
                ...(typeof p.price === "number"
                  ? { price: String(p.price), priceCurrency: p.currency ?? "USD" }
                  : {}),
              },
            },
          })),
        }),
        jsonLd({
          ...APP_LD,
          description: room.description,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            description: "Free plan with 5 designs a day.",
          },
        }),
      ],
    };
  },
  component: ShopRoomPage,
  notFoundComponent: ShopRoomNotFound,
  errorComponent: ShopRoomError,
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rd-site rd-lp">
      <SiteHeader />
      <section>
        <div className="wrap">
          <div className="sec-head">{children}</div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function ShopRoomNotFound() {
  return (
    <Shell>
      <h1>Room Not Found</h1>
      <p className="lede">This room link is not available. Explore other designs instead.</p>
      <div style={{ marginTop: 24 }}>
        <Link to="/explore" className="btn btn-primary">
          Explore Styles
        </Link>
      </div>
    </Shell>
  );
}

function ShopRoomError() {
  return (
    <Shell>
      <h1>This Room Could Not Load</h1>
      <p className="lede">Please refresh the page to try again.</p>
    </Shell>
  );
}

const VIEWS = [
  ["after", "Shoppable After"],
  ["slider", "Before / After Slider"],
  ["before", "Original Before"],
] as const;
type View = (typeof VIEWS)[number][0];

const money = (n: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(
    n,
  );

function ShopRoomPage() {
  const { room } = Route.useLoaderData();
  const { ref } = Route.useSearch();
  const [view, setView] = useState<View>("after");
  const [pos, setPos] = useState(50);
  const [active, setActive] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const total = sumShopRoomProducts(room.products);

  function selectProduct(id: string) {
    setActive(id);
    document
      .getElementById(`sr-item-${id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function copyLink() {
    const url = buildShopRoomUrl({ slug: room.slug, ref, origin: window.location.origin });
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older browsers and insecure contexts have no async clipboard.
      const box = document.createElement("textarea");
      box.value = url;
      box.setAttribute("readonly", "");
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    }
    setCopied(true);
    track("shop_room_link_copied", { slug: room.slug, has_ref: !!ref });
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="rd-site rd-lp sr-page">
      <SiteHeader />

      <section style={{ paddingTop: 44 }}>
        <div className="wrap">
          <div className="sr-head">
            <span className="eyebrow">Shop This Room</span>
            <h1>{room.title}</h1>
            <p className="lede">{room.description}</p>
            <div className="sr-meta">
              <span className="sr-chip mono">{room.style}</span>
              <span className="sr-chip mono">{room.roomType}</span>
              <span className="sr-chip mono">{room.products.length} Pieces</span>
            </div>
          </div>

          <div className="sr-bar">
            <div className="sr-tabs" role="tablist" aria-label="Room Views">
              {VIEWS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  className="sr-tab"
                  aria-selected={view === id}
                  onClick={() => setView(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-ghost btn-sm sr-copy" onClick={copyLink}>
              {copied ? <Check size={15} /> : <Link2 size={15} />}
              <span aria-live="polite">{copied ? "Link Copied" : "Copy Shoppable Room Link"}</span>
            </button>
          </div>

          <div className="sr-stage">
            {view === "before" ? (
              <div className="sr-frame">
                <img
                  className="sr-img"
                  src={room.beforeImage}
                  alt={`${room.roomType} before the redesign`}
                  width={room.beforeWidth}
                  height={room.beforeHeight}
                />
              </div>
            ) : (
              <div className="sr-frame" style={{ "--sr-pos": `${pos}%` } as React.CSSProperties}>
                <img
                  className="sr-img"
                  src={room.afterImage}
                  alt={`${room.title} after the redesign`}
                  width={room.afterWidth}
                  height={room.afterHeight}
                  fetchPriority="high"
                />
                {view === "after" ? (
                  <div className="sr-pin-layer">
                    {room.products.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`sr-pin${active === p.id ? " on" : ""}`}
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                        aria-label={`${p.pin}. ${p.name}`}
                        onClick={() => selectProduct(p.id)}
                      >
                        {p.pin}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="sr-ba-before">
                      <img src={room.beforeImage} alt="" />
                    </div>
                    <span className="sr-ba-tag l">Before</span>
                    <span className="sr-ba-tag r">After</span>
                    <input
                      className="sr-ba-range"
                      type="range"
                      min={0}
                      max={100}
                      value={pos}
                      onChange={(e) => setPos(Number(e.target.value))}
                      aria-label="Drag To Compare Before And After"
                    />
                    <div className="sr-ba-divider" />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="alt" id="shop">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">The Pieces</span>
            <h2>Shop Every Piece In This Room</h2>
            {total > 0 ? <p className="lede">Listed pieces total {money(total)}.</p> : null}
          </div>
          <div className="sr-shop-panel">
            {room.products.map((p) => (
              <article
                className={`sr-item${active === p.id ? " on" : ""}`}
                id={`sr-item-${p.id}`}
                key={p.id}
              >
                <span className="sr-item-n">{p.pin}</span>
                <h3>{p.name}</h3>
                <div className="sr-item-body">
                  <p className="sr-item-cat">{p.category}</p>
                  {typeof p.price === "number" ? (
                    <p className="sr-item-price">{money(p.price, p.currency)}</p>
                  ) : null}
                  <a
                    className="btn btn-ghost btn-sm"
                    href={p.affiliateUrl ?? p.productUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() =>
                      track("shop_room_product_clicked", { slug: room.slug, merchant: p.merchant })
                    }
                  >
                    Shop At {p.merchant} <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
          <p className="sr-note">
            {room.linkNote} Some retailer links are affiliate links, which can earn REAL DESIGNS a
            commission at no extra cost to you.{" "}
            <Link to="/affiliate-disclosure">Affiliate Disclosure</Link>
          </p>
        </div>
      </section>

      <SiteFooter />

      <div className="sr-sticky">
        <span>{ref ? `Designed By @${ref} With REAL DESIGNS` : "Designed With REAL DESIGNS"}</span>
        <Link
          to="/auth"
          search={ref ? { mode: "signup", ref } : { mode: "signup" }}
          className="btn btn-primary btn-sm"
          onClick={() => track("shop_room_signup_clicked", { slug: room.slug, has_ref: !!ref })}
        >
          Redesign Your Own Room Free
        </Link>
      </div>
    </div>
  );
}
