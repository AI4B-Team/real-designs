/**
 * One source of truth for how budgets are described anywhere in REAL DESIGNS.
 *
 * Two different things share the word "budget", and the copy keeps them apart:
 *
 *  - Project Budget is live on every plan and costs no credits. The owner
 *    types every amount; the app never suggests one.
 *  - Priced Budgets (automatic pricing from local contractor cost data) are
 *    still coming. They carry the neutral "Coming Soon" label, never Beta,
 *    Planned, PRO or Studio, and never a credit price.
 */
export const PROJECT_BUDGET_TITLE = "Project Budget";
export const PROJECT_BUDGET_COST = "Included, No Credits";
export const PROJECT_BUDGET_DESC =
  "Track your own estimates and actuals for each property. Available on every plan.";

export const BUDGET_TITLE = "Priced Budgets";
export const BUDGET_BADGE = "Coming Soon";
export const BUDGET_DESC =
  "Turn an approved design into an early budget with estimated materials and improvement categories, priced from local contractor cost data. Until then, track your own numbers in Project Budget.";
export const BUDGET_DISCLOSURE =
  "Planning estimates only. Final scope and pricing must be confirmed by licensed contractors.";
export const BUDGET_CTA = "Notify Me When It Launches";
