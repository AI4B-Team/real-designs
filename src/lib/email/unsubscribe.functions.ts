import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { unsubscribeSecret, verifyUnsubscribeToken } from "./unsubscribe.server";

/**
 * Public: turns marketing email off for the account named in a signed
 * unsubscribe link. The link's token is the only credential, and the only
 * thing this can change is that account's marketing opt-in.
 */
export const unsubscribeFromMarketing = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ u: z.string().max(100), t: z.string().max(200) }).parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const isUuid = z.string().uuid().safeParse(data.u).success;
    if (!isUuid || !verifyUnsubscribeToken(data.u, data.t, unsubscribeSecret())) {
      return { ok: false };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("signup_profiles")
      .update({ marketing_opt_in: false })
      .eq("user_id", data.u);
    if (error) {
      console.error(`[unsubscribe] update failed: ${error.message}`);
      throw new Error("We could not update your email preferences. Please try again.");
    }
    return { ok: true };
  });
