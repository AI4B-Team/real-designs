import { z } from "zod";

/** Options and validation shared by the /webinar form and its server function. */
export const WEBINAR_ROLES = [
  "Real Estate Agent / Broker",
  "House Flipper / Investor / Airbnb Host",
  "Virtual Staging Freelancer / Agency",
  "Home Creator / Influencer / Homeowner",
] as const;

export const WEBINAR_SESSIONS = [
  { value: "Next Session", day: "Next Session", time: "Starts in 15 Minutes" },
  { value: "Today's Encore", day: "Today's Encore", time: "Tonight · 7:00 PM ET" },
] as const;

export type WebinarRole = (typeof WEBINAR_ROLES)[number];
export type WebinarSession = (typeof WEBINAR_SESSIONS)[number]["value"];

export const WebinarRegistration = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "Enter your first name.")
    .max(80, "First name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .max(255, "Email must be 255 characters or fewer.")
    .email("Enter a valid email address."),
  role: z.enum(WEBINAR_ROLES),
  session: z.enum(["Next Session", "Today's Encore"]),
});

export type WebinarRegistrationInput = z.infer<typeof WebinarRegistration>;

/** Field errors for the form, keyed by field name; empty when the input is valid. */
export function webinarFieldErrors(input: unknown): Partial<Record<keyof WebinarRegistrationInput, string>> {
  const parsed = WebinarRegistration.safeParse(input);
  if (parsed.success) return {};
  const out: Partial<Record<keyof WebinarRegistrationInput, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof WebinarRegistrationInput | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
