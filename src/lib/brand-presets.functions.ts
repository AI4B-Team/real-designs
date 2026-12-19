import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  BRAND_PRESETS_UPGRADE_NOTICE,
  MAX_BRAND_PRESETS,
  WHITE_LABEL_ERROR,
  brandEntitlement,
  brandPresetIdSchema,
  brandPresetInputSchema,
  validateBrandPreset,
  type BrandEntitlement,
  type BrandPreset,
} from "@/lib/brand-presets";

export type BrandPresetResult =
  | { ok: true; preset: BrandPreset }
  | {
      ok: false;
      code: "plan_required" | "white_label_required" | "invalid" | "limit" | "not_found";
      message: string;
    };

function toPreset(row: any): BrandPreset {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    company_name: String(row.company_name ?? ""),
    logo_url: (row.logo_url ?? null) as string | null,
    primary_color: String(row.primary_color ?? "#c8102e"),
    accent_color: (row.accent_color ?? null) as string | null,
    contact_name: (row.contact_name ?? null) as string | null,
    contact_email: (row.contact_email ?? null) as string | null,
    contact_phone: (row.contact_phone ?? null) as string | null,
    website_url: (row.website_url ?? null) as string | null,
    hide_realdesigns_branding: row.hide_realdesigns_branding === true,
    is_default: row.is_default === true,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

/** Owner: saved presets plus what the account is allowed to do with them. */
export const listBrandPresets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ presets: BrandPreset[]; entitlement: BrandEntitlement }> => {
    const { supabase, userId } = context;
    const { loadBrandAccount, PRESET_COLUMNS } = await import("@/lib/brand-presets.server");
    const [account, rows] = await Promise.all([
      loadBrandAccount(supabase, userId),
      supabase
        .from("brand_presets")
        .select(PRESET_COLUMNS)
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(MAX_BRAND_PRESETS),
    ]);
    if (rows.error) throw new Error("Could not load your Brand Presets.");
    return {
      presets: (rows.data ?? []).map(toPreset),
      entitlement: brandEntitlement(account),
    };
  });

/** Owner: create or update a preset. Plan gating is decided here, never in the browser. */
export const upsertBrandPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => brandPresetInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<BrandPresetResult> => {
    const { supabase, userId } = context;
    const checked = validateBrandPreset(data);
    if (!checked.ok) return { ok: false, code: "invalid", message: checked.error };
    const values = checked.value;

    const { loadBrandAccount, PRESET_COLUMNS } = await import("@/lib/brand-presets.server");
    const entitlement = brandEntitlement(await loadBrandAccount(supabase, userId));
    if (!entitlement.canManage)
      return { ok: false, code: "plan_required", message: BRAND_PRESETS_UPGRADE_NOTICE };
    if (values.hide_realdesigns_branding && !entitlement.canWhiteLabel)
      return { ok: false, code: "white_label_required", message: WHITE_LABEL_ERROR };

    const id = data.id ?? null;
    if (!id) {
      const { count } = await supabase
        .from("brand_presets")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      if ((count ?? 0) >= MAX_BRAND_PRESETS)
        return {
          ok: false,
          code: "limit",
          message: `You Can Save Up To ${MAX_BRAND_PRESETS} Brand Presets. Delete one to add another.`,
        };
    }

    // Only one default per account: clear the others before this one is written.
    if (values.is_default) {
      let clear = supabase
        .from("brand_presets")
        .update({ is_default: false })
        .eq("user_id", userId)
        .eq("is_default", true);
      if (id) clear = clear.neq("id", id);
      const { error } = await clear;
      if (error) throw new Error("Could not update your default Brand Preset.");
    }

    if (id) {
      const { data: row, error } = await supabase
        .from("brand_presets")
        .update(values)
        .eq("id", id)
        .eq("user_id", userId)
        .select(PRESET_COLUMNS)
        .maybeSingle();
      if (error) throw new Error("Could not save that Brand Preset.");
      if (!row)
        return { ok: false, code: "not_found", message: "That Brand Preset Is No Longer Available." };
      return { ok: true, preset: toPreset(row) };
    }

    const { data: row, error } = await supabase
      .from("brand_presets")
      .insert({ ...values, user_id: userId })
      .select(PRESET_COLUMNS)
      .single();
    if (error) throw new Error("Could not save that Brand Preset.");
    return { ok: true, preset: toPreset(row) };
  });

/** Owner: make one preset the default for new presentations. */
export const setDefaultBrandPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => brandPresetIdSchema.parse(input))
  .handler(async ({ data, context }): Promise<BrandPresetResult> => {
    const { supabase, userId } = context;
    const { loadBrandAccount, PRESET_COLUMNS, ownsPreset } = await import(
      "@/lib/brand-presets.server"
    );
    const entitlement = brandEntitlement(await loadBrandAccount(supabase, userId));
    if (!entitlement.canManage)
      return { ok: false, code: "plan_required", message: BRAND_PRESETS_UPGRADE_NOTICE };
    if (!(await ownsPreset(supabase, userId, data.id)))
      return { ok: false, code: "not_found", message: "That Brand Preset Is No Longer Available." };

    const { error: clearErr } = await supabase
      .from("brand_presets")
      .update({ is_default: false })
      .eq("user_id", userId)
      .eq("is_default", true)
      .neq("id", data.id);
    if (clearErr) throw new Error("Could not update your default Brand Preset.");
    const { data: row, error } = await supabase
      .from("brand_presets")
      .update({ is_default: true })
      .eq("id", data.id)
      .eq("user_id", userId)
      .select(PRESET_COLUMNS)
      .maybeSingle();
    if (error || !row) throw new Error("Could not update your default Brand Preset.");
    return { ok: true, preset: toPreset(row) };
  });

/** Owner: delete a preset. Presentations that used it fall back to their own branding. */
export const deleteBrandPreset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => brandPresetIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("brand_presets")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Could not delete that Brand Preset.");
    return { ok: true };
  });
