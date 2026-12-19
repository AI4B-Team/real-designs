/**
 * Server-only Brand Preset helpers. Callers pass the database client: the
 * signed-in user's own client for their own account, or the admin client for a
 * public share link, after the share token has been resolved.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  toSharedBrandPreset,
  type BrandAccount,
  type SharedBrandPreset,
} from "@/lib/brand-presets";

type Db = SupabaseClient<any, any, any>;

const PRESET_COLUMNS =
  "id, user_id, name, company_name, logo_url, primary_color, accent_color, contact_name, contact_email, contact_phone, website_url, hide_realdesigns_branding, is_default, created_at, updated_at";

export { PRESET_COLUMNS };

/** Plan, admin role and founding seat for one account, read fresh every time. */
export async function loadBrandAccount(db: Db, userId: string): Promise<BrandAccount> {
  const [acct, role, founding] = await Promise.all([
    db.from("credit_accounts").select("plan").eq("user_id", userId).maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
    db.from("founding_members").select("id").eq("user_id", userId).maybeSingle(),
  ]);
  return {
    plan: acct.data?.plan ?? null,
    isAdmin: !!role.data,
    isFounding: !!founding.data,
  };
}

/**
 * The recipient-facing preset for a share link, with white-label verified
 * against the presentation owner's current entitlement. Any failure returns
 * null so a share page falls back to the official branding instead of failing.
 */
export async function sharedPresetFor(
  admin: Db,
  presetId: string | null | undefined,
  ownerId: string | null | undefined,
): Promise<SharedBrandPreset | null> {
  if (!presetId) return null;
  try {
    const { data: row } = await admin
      .from("brand_presets")
      .select(PRESET_COLUMNS)
      .eq("id", presetId)
      .maybeSingle();
    if (!row) return null;
    const owner = ownerId ? await loadBrandAccount(admin, ownerId) : null;
    return toSharedBrandPreset(row as Record<string, unknown>, owner);
  } catch {
    return null;
  }
}

/** Preset for one presentation package, by package id. */
export async function sharedPresetForPackage(
  admin: Db,
  packageId: string | null | undefined,
): Promise<SharedBrandPreset | null> {
  if (!packageId) return null;
  try {
    const { data: pkg } = await admin
      .from("presentation_packages")
      .select("user_id, brand_preset_id")
      .eq("id", packageId)
      .maybeSingle();
    if (!pkg?.brand_preset_id) return null;
    return await sharedPresetFor(admin, pkg.brand_preset_id, pkg.user_id);
  } catch {
    return null;
  }
}

/** Preset for a package share token, used for the access-code and error screens. */
export async function sharedPresetForPackageToken(
  admin: Db,
  token: string,
): Promise<SharedBrandPreset | null> {
  try {
    const { data: link } = await admin
      .from("presentation_links")
      .select("package_id")
      .eq("token", token)
      .maybeSingle();
    return await sharedPresetForPackage(admin, link?.package_id ?? null);
  } catch {
    return null;
  }
}

/** Preset for a quick approval link. The owner is the property's owner. */
export async function sharedPresetForPresentationToken(
  admin: Db,
  token: string,
): Promise<SharedBrandPreset | null> {
  try {
    const { data: pres } = await admin
      .from("presentations")
      .select("brand_preset_id, version_id")
      .eq("token", token)
      .maybeSingle();
    if (!pres?.brand_preset_id || !pres.version_id) return null;
    const { data: v } = await admin
      .from("versions")
      .select("rooms!inner ( projects!inner ( properties!inner ( owner_id ) ) )")
      .eq("id", pres.version_id)
      .maybeSingle();
    const ownerId = ((v as any)?.rooms?.projects?.properties?.owner_id ?? null) as string | null;
    return await sharedPresetFor(admin, pres.brand_preset_id, ownerId);
  } catch {
    return null;
  }
}

/** True when the signed-in user owns the preset. Reads through RLS, so only own rows are visible. */
export async function ownsPreset(db: Db, userId: string, presetId: string): Promise<boolean> {
  const { data } = await db
    .from("brand_presets")
    .select("id")
    .eq("id", presetId)
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}
