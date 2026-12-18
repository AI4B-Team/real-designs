import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Public "Forgot Password" request. No sign-in is possible at this point, so
 * the handler only ever returns a generic result and repeat requests are
 * limited by the auth provider's own email rate limits.
 */
const ResetRequest = z.object({
  email: z.string().max(320),
  redirectTo: z.string().max(2048).optional(),
});

export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ResetRequest.parse(input))
  .handler(async ({ data }) => {
    const { requestPasswordResetEmail } = await import("@/lib/email/password-reset.server");
    return requestPasswordResetEmail({ email: data.email, redirectTo: data.redirectTo });
  });
