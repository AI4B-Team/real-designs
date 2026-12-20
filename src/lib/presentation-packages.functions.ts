import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  pkgIdSchema,
  pkgSaveSchema,
  pkgLinkSchema,
  pkgShareTokenSchema,
  pkgCommentSchema,
  pkgDecisionSchema,
  sourceUuid,
} from "@/lib/presentation-packages.schemas";

/** Owner: every presentation package in the workspace, newest first. */
export const listPackages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("presentation_packages")
      .select("*")
      .eq("archived", false)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    const ids = (data ?? []).map((p: any) => p.id);
    let links: any[] = [];
    let assets: any[] = [];
    if (ids.length) {
      const [l, a] = await Promise.all([
        context.supabase
          .from("presentation_links")
          .select(
            "id, package_id, token, revoked, view_count, last_viewed_at, expires_at, access_code, created_at",
          )
          .in("package_id", ids),
        context.supabase
          .from("presentation_assets")
          .select("id, package_id, section_key")
          .in("package_id", ids),
      ]);
      links = l.data ?? [];
      assets = a.data ?? [];
    }
    return (data ?? []).map((p: any) => ({
      ...p,
      links: links.filter((l) => l.package_id === p.id),
      asset_count: assets.filter((a) => a.package_id === p.id).length,
    }));
  });

/** Owner: one package with its sections, assets, links, comments and activity. */
export const getPackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: pkg, error } = await supabase
      .from("presentation_packages")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!pkg) throw new Error("That presentation is not available.");
    const [s, a, l, c, act] = await Promise.all([
      supabase
        .from("presentation_sections")
        .select("*")
        .eq("package_id", data.id)
        .order("sort_order"),
      supabase
        .from("presentation_assets")
        .select("*")
        .eq("package_id", data.id)
        .order("sort_order"),
      supabase
        .from("presentation_links")
        .select("*")
        .eq("package_id", data.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("presentation_comments")
        .select("*")
        .eq("package_id", data.id)
        .order("created_at"),
      supabase
        .from("presentation_activity")
        .select("*")
        .eq("package_id", data.id)
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    // Budget/scope sections and assets carry priced numbers; drop them
    // server-side whenever pricing is not live so nothing invented reaches
    // the client, even for the owner's own preview.
    const { isBudgetSectionKey, checkBudgetsAvailable } = await import("@/lib/budget.server");
    const budgetsAvailable = await checkBudgetsAvailable();
    const sections = budgetsAvailable
      ? (s.data ?? [])
      : (s.data ?? []).filter((row: any) => !isBudgetSectionKey(row?.section_key));
    const assets = budgetsAvailable
      ? (a.data ?? [])
      : (a.data ?? []).filter((row: any) => !isBudgetSectionKey(row?.section_key));

    return {
      package: pkg,
      sections,
      assets,
      links: l.data ?? [],
      comments: c.data ?? [],
      activity: act.data ?? [],
    };
  });

/**
 * Owner: the exact report a recipient sees, rendered from the same payload
 * shape as the share link. Read-only — no view is recorded and no activity is
 * written, so previewing never pollutes client analytics.
 */
export const getOwnerPreviewPackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: pkg, error } = await supabase
      .from("presentation_packages")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!pkg) return { error: "not_found" } as { error: string };

    const [s, a, c, d] = await Promise.all([
      supabase
        .from("presentation_sections")
        .select("*")
        .eq("package_id", data.id)
        .eq("hidden", false)
        .order("sort_order"),
      supabase
        .from("presentation_assets")
        .select("*")
        .eq("package_id", data.id)
        .order("sort_order"),
      supabase
        .from("presentation_comments")
        .select("*")
        .eq("package_id", data.id)
        .order("created_at"),
      supabase
        .from("presentation_decisions")
        .select("*")
        .eq("package_id", data.id)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    const { isBudgetSectionKey, checkBudgetsAvailable } = await import("@/lib/budget.server");
    const budgetsAvailable = await checkBudgetsAvailable();
    const keep = (key: unknown) => budgetsAvailable || !isBudgetSectionKey(key as string);

    const { signRoomPhoto } = await import("@/lib/presentations.server");
    const assets = await Promise.all(
      (a.data ?? [])
        .filter((row: any) => keep(row?.section_key))
        .map(async (row: any) => ({
          ...row,
          url: await signRoomPhoto(row.url ?? null),
          compare_url: await signRoomPhoto(row.compare_url ?? null),
        })),
    );
    const dec = (d.data ?? [])[0] as any;

    // The preview shows the same verified branding a recipient gets.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sharedPresetFor } = await import("@/lib/brand-presets.server");
    const brandPreset = await sharedPresetFor(supabaseAdmin, pkg.brand_preset_id, pkg.user_id);

    return {
      brand_preset: brandPreset,
      package_id: pkg.id,
      title: pkg.title,
      property_label: pkg.property_label,
      project_name: pkg.project_name,
      client_name: pkg.client_name,
      intro: pkg.intro,
      logo_url: pkg.logo_url,
      accent: pkg.accent,
      cover_url: pkg.cover_url,
      status: pkg.status,
      settings: pkg.settings,
      created_at: pkg.created_at,
      sections: (s.data ?? [])
        .filter((row: any) => keep(row?.section_key))
        .map((row: any) => ({
          key: row.section_key,
          title: row.title,
          sort_order: row.sort_order,
        })),
      assets,
      comments: c.data ?? [],
      decision: dec
        ? {
            decision: dec.decision,
            client_name: dec.client_name,
            note: dec.note,
            created_at: dec.created_at,
          }
        : null,
    };
  });


/** Owner: create or update a package, replacing its sections and assets. */
export const savePackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgSaveSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // A preset can only be attached by the person who owns it.
    if (data.brand_preset_id) {
      const { ownsPreset } = await import("@/lib/brand-presets.server");
      if (!(await ownsPreset(supabase, userId, data.brand_preset_id)))
        throw new Error("That Brand Preset Is Not Available On Your Account.");
    }
    const meta = {
      user_id: userId,
      title: data.title,
      property_id: data.property_id ?? null,
      property_label: data.property_label ?? null,
      project_name: data.project_name ?? null,
      client_name: data.client_name ?? null,
      client_email: data.client_email || null,
      intro: data.intro ?? null,
      logo_url: data.logo_url ?? null,
      accent: data.accent ?? "#CC0000",
      cover_url: data.cover_url ?? null,
      ...(data.brand_preset_id !== undefined ? { brand_preset_id: data.brand_preset_id } : {}),
      ...(data.status ? { status: data.status } : {}),
      ...(data.settings ? { settings: data.settings } : {}),
    };

    let id = data.id ?? null;
    if (id) {
      const { error } = await supabase.from("presentation_packages").update(meta).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { data: row, error } = await supabase
        .from("presentation_packages")
        .insert(meta)
        .select("id")
        .single();
      if (error) throw new Error(error.message);

      id = row.id as string;
      await supabase.from("presentation_activity").insert({
        package_id: id,
        user_id: userId,
        kind: "created",
        detail: "Presentation created",
      });
    }

    // Sections and assets are replaced wholesale. That is two deletes and two
    // inserts, so it runs inside one database routine: a failed insert rolls
    // the deletes back instead of leaving a presentation with no content.
    if (data.sections || data.assets) {
      const { error } = await supabase.rpc("replace_presentation_children", {
        _package_id: id as string,
        _sections: data.sections
          ? data.sections.map((s, i) => ({
              section_key: s.section_key,
              title: s.title,
              hidden: s.hidden ?? false,
              sort_order: s.sort_order ?? i,
            }))
          : null,
        _assets: data.assets
          ? data.assets.map((a, i) => ({
              section_key: a.section_key,
              kind: a.kind,
              title: a.title ?? null,
              caption: a.caption ?? null,
              url: a.url ?? null,
              compare_url: a.compare_url ?? null,
              source_id: sourceUuid(a.source_id),
              meta: a.meta ?? {},
              sort_order: a.sort_order ?? i,
            }))
          : null,
      } as never);
      if (error) throw new Error(error.message);
    }

    await supabase
      .from("presentation_packages")
      .update({ last_activity: "Presentation updated", last_activity_at: new Date().toISOString() })
      .eq("id", id);

    return { id: id as string };
  });

/** Owner: archive one package so it leaves the library. */
export const deletePackage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("presentation_packages")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Owner: mint a client share link for one package. */
export const createPackageLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgLinkSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const expires =
      data.expires_days == null
        ? null
        : new Date(Date.now() + data.expires_days * 86400000).toISOString();
    const { data: row, error } = await supabase
      .from("presentation_links")
      .insert({
        package_id: data.package_id,
        user_id: userId,
        access_code: data.access_code || null,
        expires_at: expires,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await supabase
      .from("presentation_packages")
      .update({
        status: "shared",
        last_activity: "Share link created",
        last_activity_at: new Date().toISOString(),
      })
      .eq("id", data.package_id);
    await supabase.from("presentation_activity").insert({
      package_id: data.package_id,
      user_id: userId,
      kind: "shared",
      detail: "Share link created",
    });
    return row;
  });

/** Owner: revoke a share link without deleting its history. */
export const revokePackageLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pkgIdSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("presentation_links")
      .update({ revoked: true })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Public: the client-facing package behind a share token. */
export const getSharedPackage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => pkgShareTokenSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: payload, error } = await supabaseAdmin.rpc("get_presentation_share", {
      _token: data.token,
      _code: data.code ?? null,
    } as never);
    if (error) throw new Error(error.message);
    const p = (payload ?? {}) as any;
    const {
      sharedPresetForPackage,
      sharedPresetForPackageToken,
    } = await import("@/lib/brand-presets.server");
    if (p.error) {
      // A link that exists but is locked, expired or revoked still shows the
      // sender's verified branding, so a white-label link never flashes ours.
      return {
        error: String(p.error),
        brand_preset: await sharedPresetForPackageToken(supabaseAdmin, data.token),
      };
    }
    // White-label is decided here from the owner's plan today, not from
    // anything stored on the presentation or sent by the browser.
    p.brand_preset = await sharedPresetForPackage(supabaseAdmin, p.package_id);
    const { signRoomPhoto } = await import("@/lib/presentations.server");
    const { isBudgetSectionKey, checkBudgetsAvailable } = await import("@/lib/budget.server");
    const budgetsAvailable = await checkBudgetsAvailable();

    const rawAssets = Array.isArray(p.assets) ? p.assets : [];
    const visibleAssets = budgetsAvailable
      ? rawAssets
      : rawAssets.filter((a: any) => !isBudgetSectionKey(a?.section_key));
    // An empty presentation is never "viewed": it shows the unavailable state,
    // so counting it would inflate the owner's analytics.
    if (visibleAssets.length) {
      await supabaseAdmin.rpc("record_presentation_share_view", { _token: data.token } as never);
    }
    p.assets = await Promise.all(
      visibleAssets.map(async (a: any) => ({
        ...a,
        url: await signRoomPhoto(a.url ?? null),
        compare_url: await signRoomPhoto(a.compare_url ?? null),
      })),
    );

    if (Array.isArray(p.sections) && !budgetsAvailable) {
      p.sections = p.sections.filter((sec: any) => !isBudgetSectionKey(sec?.section_key));
    }
    return p;
  });

/** Public: a client comment on one section of a shared package. */
export const commentOnPackage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => pkgCommentSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: res, error } = await supabaseAdmin.rpc("add_presentation_comment", {
      _token: data.token,
      _section: data.section ?? null,
      _name: data.name ?? null,
      _body: data.body,
    } as never);
    if (error) throw new Error(error.message);
    return res as { ok: boolean; reason?: string };
  });

/** Public: the client's approve / request-changes decision. */
export const decideOnPackage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => pkgDecisionSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: res, error } = await supabaseAdmin.rpc("decide_presentation_share", {
      _token: data.token,
      _decision: data.decision,
      _name: data.name ?? null,
      _note: data.note ?? null,
    } as never);
    if (error) throw new Error(error.message);
    return res as { ok: boolean; status?: string; reason?: string };
  });
