import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { SiteFooter, SiteHeader } from "@/components/seo/SiteChrome";
import { PHOTOS } from "@/content/rd-photos";
import { COMPARISON_PAGES, getComparisonPage } from "@/content/seo/comparisons";
import { APP_LD, breadcrumbLd, faqLd, jsonLd } from "@/lib/json-ld";
import { absoluteUrl } from "@/lib/site";
import "@/styles/rd-site.css";

export const Route = createFileRoute("/compare/$competitor")({
  loader: ({ params }) => {
    const page = getComparisonPage(params.competitor);
    if (!page) throw notFound();
    return { page };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Page Not Found | REAL DESIGNS" }, { name: "robots", content: "noindex" }],
      };
    }
    const { page } = loaderData;
    const path = `/compare/${page.slug}`;
    return {
      meta: [
        { title: page.metaTitle },
        { name: "description", content: page.metaDescription },
        { property: "og:title", content: page.metaTitle },
        { property: "og:description", content: page.metaDescription },
        { property: "og:type", content: "article" },
        { property: "og:url", content: absoluteUrl(path) },
        { property: "og:image", content: absoluteUrl("/og-cover.jpg") },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: page.metaTitle },
        { name: "twitter:description", content: page.metaDescription },
        { name: "twitter:image", content: absoluteUrl("/og-cover.jpg") },
      ],
      links: [{ rel: "canonical", href: absoluteUrl(path) }],
      scripts: [
        breadcrumbLd([
          ["Home", "/"],
          ["Compare", "/pricing/compare"],
          [page.h1, path],
        ]),
        jsonLd({
          ...APP_LD,
          description: page.metaDescription,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            description: "Free plan with 5 designs a day.",
          },
        }),
        faqLd(page.faqs),
      ],
    };
  },
  component: ComparisonRoute,
  notFoundComponent: ComparisonNotFound,
  errorComponent: ComparisonError,
});

function ComparisonNotFound() {
  return (
    <div className="rd-site rd-lp">
      <SiteHeader />
      <section>
        <div className="wrap">
          <div className="sec-head">
            <h1>Comparison Not Found</h1>
            <p className="lede">We do not have a comparison at this address.</p>
            <div style={{ marginTop: 24 }}>
              <Link to="/pricing" className="btn btn-primary">
                See Plans
              </Link>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function ComparisonError() {
  return (
    <div className="rd-site rd-lp">
      <SiteHeader />
      <section>
        <div className="wrap">
          <div className="sec-head">
            <h1>This Page Could Not Load</h1>
            <p className="lede">Please refresh the page to try again.</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function ComparisonRoute() {
  const { page } = Route.useLoaderData();
  const others = COMPARISON_PAGES.filter((p) => p.slug !== page.slug);

  return (
    <div className="rd-site rd-lp">
      <SiteHeader />

      <section className="hero arch" id="top" style={{ paddingTop: 54 }}>
        <div className="wrap">
          <div className="hero-head">
            <span className="eyebrow">{page.eyebrow}</span>
            <h1>{page.h1}</h1>
            <p className="lede">{page.lede}</p>
          </div>
        </div>
        <div className="wrap lp-prose">
          {page.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Side By Side</span>
            <h2>What Each One Offers.</h2>
            <p className="lede">
              {page.competitor} details are taken from the public sources listed under the table,
              checked {page.checked}. Plans and features change, so confirm on{" "}
              <a href={page.competitorUrl} rel="noopener noreferrer nofollow" target="_blank">
                their site
              </a>{" "}
              before you buy.
            </p>
          </div>
          <div className="cmp-wrap">
            <table className="cmp-t">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">REAL DESIGNS</th>
                  <th scope="col">{page.competitor}</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((r) => (
                  <tr key={r.feature}>
                    <td>{r.feature}</td>
                    <td>{r.us}</td>
                    <td>{r.them}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: 14, fontSize: "0.85rem" }}>
            Sources:{" "}
            {page.sources.map((s, i) => (
              <span key={s.href}>
                {i > 0 && ", "}
                <a href={s.href} rel="noopener noreferrer nofollow" target="_blank">
                  {s.label}
                </a>
              </span>
            ))}
            .
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Same Room</span>
            <h2>Before And After In REAL DESIGNS.</h2>
          </div>
          <div className="lp-ba">
            <figure>
              <img
                src={PHOTOS[page.beforePhoto]}
                alt={page.beforeCaption}
                loading="lazy"
                width={1200}
                height={900}
              />
              <figcaption>
                <b className="mono">Before</b> {page.beforeCaption}
              </figcaption>
            </figure>
            <figure>
              <img
                src={PHOTOS[page.afterPhoto]}
                alt={page.afterCaption}
                loading="lazy"
                width={1200}
                height={900}
              />
              <figcaption>
                <b className="mono">After</b> {page.afterCaption}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Where We Differ</span>
            <h2>What REAL DESIGNS Adds.</h2>
          </div>
          <div className="lp-steps">
            {page.advantages.map((a, i) => (
              <div className="lp-step card" key={a.title}>
                <span className="mono lp-step-n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="wrap lp-prose" style={{ marginTop: 38 }}>
          <article>
            <h2>When {page.competitor} May Suit You Better</h2>
            <ul>
              {page.theirStrengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section id="faq">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Questions</span>
            <h2>Answers Before You Choose.</h2>
          </div>
          <div className="lp-faq">
            {page.faqs.map((f) => (
              <details key={f.q}>
                <summary>
                  <h3>{f.q}</h3>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Keep Reading</span>
            <h2>More To Compare.</h2>
          </div>
          <div className="lp-links">
            {others.map((p) => (
              <Link
                className="card lp-link"
                to="/compare/$competitor"
                params={{ competitor: p.slug }}
                key={p.slug}
              >
                <b>{p.h1}</b>
                <span className="mono">/compare/{p.slug}</span>
              </Link>
            ))}
            <Link className="card lp-link" to="/pricing">
              <b>Plans &amp; Pricing</b>
              <span className="mono">/pricing</span>
            </Link>
            <Link className="card lp-link" to="/pricing/compare">
              <b>Compare Plans</b>
              <span className="mono">/pricing/compare</span>
            </Link>
            <Link className="card lp-link" to="/pricing/credits">
              <b>Credits &amp; Project Packs</b>
              <span className="mono">/pricing/credits</span>
            </Link>
            <Link className="card lp-link" to="/explore">
              <b>Explore Styles</b>
              <span className="mono">/explore</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="dark arch">
        <div className="wrap">
          <div className="sec-head">
            <h2>Try It On Your Own Photo.</h2>
            <p className="lede">Start on the Free plan with 5 designs a day. No card needed.</p>
            <div style={{ marginTop: 24 }}>
              <Link to="/free/ai-interior-design" className="btn btn-primary btn-lg">
                Start Free
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
