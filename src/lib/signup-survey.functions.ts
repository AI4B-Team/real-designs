import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Signup / onboarding questionnaire.
 *
 * New members answer a short questionnaire the first time they open the app.
 * The answers live on their own row (they can edit it), and admins can read
 * every row in the back office so the list can be worked or pushed into the
 * CRM that the CRM Sync module already manages.
 */

const Survey = z.object({
  full_name: z.string().trim().max(120).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  role: z.string().trim().max(60).nullable().optional(),
  how_heard: z.string().trim().max(60).nullable().optional(),
  how_heard_detail: z.string().trim().max(200).nullable().optional(),
  listings_per_year: z.string().trim().max(40).nullable().optional(),
  primary_goal: z.string().trim().max(80).nullable().optional(),
  team_size: z.string().trim().max(40).nullable().optional(),
  marketing_opt_in: z.boolean().optional(),
  completed: z.boolean().optional(),
  skipped: z.boolean().optional(),
});

type SurveyInput = z.infer<typeof Survey>;

/** Enforces the completion contract even when a caller bypasses the form. */
export function validateOnboardingSubmission(data: SurveyInput) {
  if (data.skipped === true) throw new Error("Onboarding cannot be skipped.");
  if (data.completed !== true) return;
  if (!data.how_heard?.trim()) {
    throw new Error("How you heard about us is required to finish onboarding.");
  }
  if ((data.phone ?? "").replace(/\D/g, "").length < 7) {
    throw new Error("A valid phone number with at least 7 digits is required to finish onboarding.");
  }
}

/**
 * The welcome email goes out once, on the save that first completes
 * onboarding. Accounts that already completed or skipped it (existing
 * members) never receive it, and an unknown prior state counts as existing.
 */
export function shouldSendWelcomeEmail(input: {
  completing: boolean;
  previous: { completed?: boolean | null; skipped?: boolean | null } | null;
  email: string | null | undefined;
  lookupFailed: boolean;
}): boolean {
  if (!input.completing || input.lookupFailed) return false;
  if (!input.email?.trim()) return false;
  return !(input.previous?.completed === true || input.previous?.skipped === true);
}

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Admin access is required.");
}

/** The signed-in member's own answers, or null when they have not answered. */
export const getSignupSurvey = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("signup_profiles")
      .select("*")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { row: data ?? null, email: (context.claims as any)?.email ?? null };
  });

/** Creates or updates the member's questionnaire answers. */
export const saveSignupSurvey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const data = Survey.parse(input);
    validateOnboardingSubmission(data);
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId, claims } = context;
    const email: string | null = (claims as any)?.email ?? null;
    // Read the prior state before the upsert so first-time completion is detectable.
    const { data: previous, error: previousError } = await supabase
      .from("signup_profiles")
      .select("completed, skipped")
      .eq("user_id", userId)
      .maybeSingle();
    const payload: Record<string, unknown> = {
      user_id: userId,
      email,
      ...data,
      ...(data.completed === true ? { skipped: false } : {}),
    };
    const { data: row, error } = await supabase
      .from("signup_profiles")
      .upsert(payload as any, { onConflict: "user_id" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    if (
      shouldSendWelcomeEmail({
        completing: data.completed === true,
        previous: (previous as any) ?? null,
        email,
        lookupFailed: !!previousError,
      })
    ) {
      // Email is best-effort: a missing key or provider error never blocks onboarding.
      try {
        const { sendWelcomeEmail } = await import("@/lib/email/resend.server");
        const sent = await sendWelcomeEmail({
          to: email as string,
          name: data.full_name ?? undefined,
          idempotencyKey: `welcome/${userId}`,
        });
        if (!sent.ok && !sent.skipped) console.error("[onboarding] welcome email not sent");
      } catch {
        console.error("[onboarding] welcome email failed");
      }
      // Emails 2 and 3 are scheduled only for this first-time completion and
      // only with marketing opt-in. Also best-effort.
      if ((row as any)?.marketing_opt_in === true) {
        try {
          const { scheduleWelcomeSeries } = await import("@/lib/email/welcome-series.server");
          await scheduleWelcomeSeries({
            userId,
            email: email as string,
            name: data.full_name ?? undefined,
          });
        } catch {
          console.error("[onboarding] welcome series not scheduled");
        }
      }
    }
    return { row };
  });

/** True when the signed-in user may open the back-office signup list. */
export const isSignupAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { admin: !!data };
  });

/** Back office: every questionnaire answer, newest first. Admin only. */
export const listSignupSurveys = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as any);
    const { data, error } = await context.supabase
      .from("signup_profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    const counts: Record<string, number> = {};
    for (const r of rows) {
      const k = (r as any).how_heard || "Unknown";
      counts[k] = (counts[k] ?? 0) + 1;
    }
    return {
      rows,
      total: rows.length,
      completed: rows.filter((r: any) => r.completed).length,
      optIn: rows.filter((r: any) => r.marketing_opt_in).length,
      sources: Object.entries(counts).sort((a, b) => b[1] - a[1]),
    };
  });

/** Marks a signup lead as pushed into the CRM. Admin only. */
export const markSignupPushed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as any);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("signup_profiles")
      .update({ crm_pushed_at: new Date().toISOString() } as any)
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Pushes the current member's signup answers into any of their auto-push CRM connections. */
export const autoPushSignupToCrm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    const { data: conns } = await supabase
      .from("crm_connections")
      .select("*")
      .eq("auto_push", true);
    if (!conns?.length) return { ok: true, pushed: 0 };

    const { data: profile } = await supabase
      .from("signup_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (!profile) return { ok: true, pushed: 0 };
    if ((profile as any).crm_pushed_at) return { ok: true, pushed: 0 };

    const p: any = profile;
    const title = `New Signup — ${p.full_name || p.email || "Member"}`;
    const body = [
      p.email ? `Email: ${p.email}` : null,
      p.phone ? `Phone: ${p.phone}` : null,
      p.company ? `Company: ${p.company}` : null,
      p.role ? `Role: ${p.role}` : null,
      p.how_heard
        ? `Heard Via: ${p.how_heard}${p.how_heard_detail ? ` (${p.how_heard_detail})` : ""}`
        : null,
      p.listings_per_year ? `Listings Per Year: ${p.listings_per_year}` : null,
      Array.isArray(p.goals) && p.goals.length ? `Goals: ${p.goals.join(", ")}` : null,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000);

    const { pushCrm } = await import("@/lib/crm.server");
    let pushed = 0;
    for (const conn of conns as any[]) {
      try {
        const out = await pushCrm(
          conn.provider,
          conn.credential,
          { title, body, link: null, contactExternalId: null, contactEmail: p.email ?? null },
          conn.endpoint,
        );
        pushed += 1;
        await supabase.from("crm_sync_log").insert({
          user_id: userId,
          connection_id: conn.id,
          action: "push",
          status: "ok",
          detail: `${title} — ${out.detail}`,
        } as any);
      } catch (e: any) {
        await supabase.from("crm_sync_log").insert({
          user_id: userId,
          connection_id: conn.id,
          action: "push",
          status: "error",
          detail: String(e?.message || e).slice(0, 300),
        } as any);
      }
    }

    if (pushed > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("signup_profiles")
        .update({ crm_pushed_at: new Date().toISOString() } as any)
        .eq("user_id", userId);
    }
    return { ok: true, pushed };
  });
