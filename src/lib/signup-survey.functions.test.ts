import { describe, expect, it } from "vitest";
import { validateOnboardingSubmission } from "./signup-survey.functions";
import { needsSignupSurvey } from "./signup-survey-gate";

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

  it("never requires a phone number to complete onboarding", () => {
    expect(() =>
      validateOnboardingSubmission({ completed: true, how_heard: "Google Search" }),
    ).not.toThrow();
    expect(() =>
      validateOnboardingSubmission({ completed: true, how_heard: "Google Search", phone: null }),
    ).not.toThrow();
  });

  it("rejects a blank source even when a phone number is supplied", () => {
    expect(() =>
      validateOnboardingSubmission({ completed: true, how_heard: "   ", phone: "(555) 123-4567" }),
    ).toThrow("How you heard about us is required to finish onboarding.");
  });

  it("accepts a complete submission without marketing opt-in", () => {
    expect(() =>
      validateOnboardingSubmission({
        completed: true,
        how_heard: "Google Search",
        marketing_opt_in: false,
      }),
    ).not.toThrow();
  });

  it("still allows incomplete profile updates", () => {
    expect(() => validateOnboardingSubmission({ full_name: "Jordan Reyes" })).not.toThrow();
  });
});

describe("who is sent to the signup questionnaire", () => {
  it("sends a member with no profile row", () => {
    expect(needsSignupSurvey(null)).toBe(true);
    expect(needsSignupSurvey(undefined)).toBe(true);
  });

  it("sends a member whose row is neither completed nor skipped", () => {
    expect(needsSignupSurvey({ completed: false, skipped: false })).toBe(true);
    expect(needsSignupSurvey({ completed: null, skipped: null })).toBe(true);
    expect(needsSignupSurvey({})).toBe(true);
  });

  it("lets completed members straight in", () => {
    expect(needsSignupSurvey({ completed: true, skipped: false })).toBe(false);
  });

  it("lets existing members who skipped straight in", () => {
    expect(needsSignupSurvey({ completed: false, skipped: true })).toBe(false);
  });
});
