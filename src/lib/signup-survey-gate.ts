/**
 * Decides whether a signed-in member still owes the signup questionnaire.
 *
 * A missing row, or a row that is neither completed nor skipped, is a new
 * member who must finish it. Existing members (completed or skipped) never do.
 */
export function needsSignupSurvey(
  row: { completed?: boolean | null; skipped?: boolean | null } | null | undefined,
): boolean {
  return !(row && (row.completed || row.skipped));
}
