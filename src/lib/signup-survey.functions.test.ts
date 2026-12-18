import { describe, expect, it } from "vitest";
import { validateOnboardingSubmission } from "./signup-survey.functions";

describe("onboarding completion validation", () => {
  it("rejects skipped onboarding submissions", () => {
    expect(() => validateOnboardingSubmission({ skipped: true })).toThrow(
      "Onboarding cannot be skipped.",
    );
  });

  it("requires a source when completing onboarding", () => {
    expect(() =>
      validateOnboardingSubmission({ completed: true, phone: "(555) 123-4567" }),
    ).toThrow("How you heard about us is required to finish onboarding.");
  });

  it("requires a phone number with at least seven digits", () => {
    expect(() =>
      validateOnboardingSubmission({
        completed: true,
        how_heard: "Google Search",
        phone: "555-123",
      }),
    ).toThrow("A valid phone number with at least 7 digits is required to finish onboarding.");
  });

  it("accepts a complete submission without marketing opt-in", () => {
    expect(() =>
      validateOnboardingSubmission({
        completed: true,
        how_heard: "Google Search",
        phone: "(555) 123-4567",
        marketing_opt_in: false,
      }),
    ).not.toThrow();
  });

  it("still allows incomplete profile updates", () => {
    expect(() => validateOnboardingSubmission({ full_name: "Jordan Reyes" })).not.toThrow();
  });
});
