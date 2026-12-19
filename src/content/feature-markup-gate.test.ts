import { describe, expect, it } from "vitest";

import { gateFeatureMarkup, hiddenMarkers, removeElement } from "./feature-markup-gate";
import { overlaysHtml, viewsHtml } from "./rd-app-html";

describe("removeElement", () => {
  it("removes the element and all of its descendants", () => {
    const html = '<div><div id="x"><span><span>a</span></span></div><b>keep</b></div>';
    expect(removeElement(html, 'id="x"')).toBe("<div><b>keep</b></div>");
  });

  it("leaves markup untouched when the marker is absent", () => {
    const html = "<div><b>keep</b></div>";
    expect(removeElement(html, 'id="nope"')).toBe(html);
  });

  it("removes every occurrence of a marker", () => {
    const html = '<a data-tool="Budget">1</a><a data-tool="Budget">2</a><a>3</a>';
    expect(gateFeatureMarkup(html)).toBe("<a>3</a>");
  });
});

describe("gated app markup", () => {
  const views = gateFeatureMarkup(viewsHtml);
  const overlays = gateFeatureMarkup(overlaysHtml);

  it("ships the Project Budget view as a clean mount host", () => {
    expect(hiddenMarkers()).not.toContain('id="v-scope"');
    expect(views).toContain('id="v-scope"');
    expect(views).toContain('id="projectBudgetRoot"');
    const start = views.indexOf('id="v-scope"');
    const view = views.slice(start, views.indexOf("<!-- ====", start));
    for (const legacy of ["scopeGrid", "scopeCtl", "scBrief", "scSend", "bandList"]) {
      expect(view).not.toContain(legacy);
    }
  });

  it("never ships priced estimate markup while Contractor Scope is suppressed", () => {
    for (const marker of [
      'id="kpiBudget"',
      'id="budgetVsEstimateCard"',
      'id="toolrowBudget"',
      'id="studioBuildBudget"',
      'id="dfMarketField"',
      'id="dfBandField"',
      'data-tool="Budget"',
      "Build Budget",
      "Budget Versus Estimate",
    ]) {
      expect(views + overlays).not.toContain(marker);
    }
  });

  it("never ships planned API & White Label account markup to the DOM", () => {
    expect(views).not.toContain('data-pane="api"');
    expect(views).not.toContain('id="p-api"');
    expect(views).toContain('data-pane="brand"');
  });

  it("keeps the rest of the shell intact", () => {
    expect(views).toContain('id="v-dash"');
    expect(views).toContain('id="v-studio"');
    expect(views).toContain('data-tool="Redesign"');
  });
});
