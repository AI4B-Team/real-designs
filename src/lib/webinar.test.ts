import { describe, expect, it } from "vitest";

import { WEBINAR_ROLES, WebinarRegistration, webinarFieldErrors } from "./webinar";

const valid = {
  first_name: " Ada ",
  email: " ada@example.com ",
  role: WEBINAR_ROLES[0],
  session: "Next Session",
};

describe("webinar registration validation", () => {
  it("accepts a name, a valid email, a listed role and a session, trimming spaces", () => {
    expect(webinarFieldErrors(valid)).toEqual({});
    expect(WebinarRegistration.parse(valid)).toMatchObject({
      first_name: "Ada",
      email: "ada@example.com",
    });
  });

  it("requires a first name", () => {
    expect(webinarFieldErrors({ ...valid, first_name: "   " })).toEqual({
      first_name: "Enter your first name.",
    });
  });

  it("requires a valid email", () => {
    for (const email of ["", "ada", "ada@", "ada@example"]) {
      expect(webinarFieldErrors({ ...valid, email })).toEqual({
        email: "Enter a valid email address.",
      });
    }
  });

  it("rejects a role or session that is not one of the options", () => {
    expect(WebinarRegistration.safeParse({ ...valid, role: "Other" }).success).toBe(false);
    expect(WebinarRegistration.safeParse({ ...valid, session: "Tomorrow" }).success).toBe(false);
  });
});
