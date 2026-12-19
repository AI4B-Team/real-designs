import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Webinar bonus: 25 credits, once per account.
 *
 * Both functions act only on the signed-in caller (context.userId); no user id
 * is ever accepted from the client. The once-only rule lives in the database
 * (public.claim_webinar_bonus and the webinar_bonus_claims primary key), so a
 * double click or a retry can never grant twice.
 */

export type WebinarBonusStatus = { claimed: boolean; balance: number | null };

export type WebinarBonusClaim =
  | { ok: true; granted: boolean; alreadyClaimed: boolean; balance: number | null }
  | { ok: false };

async function readBalance(userId: string): Promise<number | null> {
  try {
    const { readAccount } = await import("./credits.server");
    const account = await readAccount(userId);
    return typeof account.balance === "number" ? account.balance : null;
  } catch (error) {
    console.error(`[webinar-bonus] balance unavailable: ${String((error as Error)?.message ?? error)}`);
    return null;
  }
}

export const getWebinarBonusStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WebinarBonusStatus> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("webinar_bonus_claims")
      .select("user_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) console.error(`[webinar-bonus] status lookup failed: ${error.message}`);
    return { claimed: !!data, balance: await readBalance(context.userId) };
  });

export const claimWebinarBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WebinarBonusClaim> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("claim_webinar_bonus", {
      _user_id: context.userId,
    });
    if (error || !data || typeof data !== "object" || Array.isArray(data)) {
      console.error(`[webinar-bonus] claim failed: ${error?.message ?? "empty result"}`);
      return { ok: false };
    }
    const result = data as Record<string, unknown>;
    const balance = result["balance"];
    return {
      ok: true,
      granted: result["granted"] === true,
      alreadyClaimed: result["already_claimed"] === true,
      balance: typeof balance === "number" ? balance : null,
    };
  });
