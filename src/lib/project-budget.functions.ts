import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  BUDGET_LIMITS,
  STARTER_TEMPLATE,
  isBudgetCategory,
  isBudgetStatus,
  sanitizeProposalMeta,
  validateBudgetItem,
  type BudgetItem,
  type BudgetProperty,
  type ProposalMeta,
} from "@/features/budget/budget-math";
import { featureServerEnabled } from "@/features/registry/features";

/**
 * Project Budget server functions. Every call runs as the signed-in person, so
 * the database's own access rules apply on top of the checks here: a line is
 * only ever read or written by its owner, on a property that owner holds.
 */

const COLUMNS =
  "id, property_id, room_name, category, item_name, estimated_cents, actual_cents, vendor, status, notes, sort_order";

const uuid = z.string().uuid();
const cents = z.number().int().min(0).max(BUDGET_LIMITS.cents);

const itemInput = z.object({
  id: uuid.nullish(),
  property_id: uuid,
  room_name: z.string().max(200),
  category: z.string().max(60),
  item_name: z.string().max(400),
  estimated_cents: cents,
  actual_cents: cents.nullable(),
  vendor: z.string().max(400).nullable(),
  status: z.string().max(20),
  notes: z.string().max(4000).nullable(),
});

export type BudgetItemResult =
  | { ok: true; item: BudgetItem }
  | { ok: false; code: "invalid" | "not_found" | "limit" | "unavailable"; message: string };

export type BudgetSeedResult =
  | { ok: true; items: BudgetItem[] }
  | { ok: false; code: "not_found" | "not_empty" | "unavailable"; message: string };

const UNAVAILABLE = "Project Budget Is Not Available Right Now.";
const NO_PROPERTY = "That Property Could Not Be Found.";

function toItem(row: any): BudgetItem {
  return {
    id: String(row.id),
    property_id: String(row.property_id),
    room_name: String(row.room_name ?? "General"),
    category: isBudgetCategory(row.category) ? row.category : "Other",
    item_name: String(row.item_name ?? ""),
    estimated_cents: Number(row.estimated_cents ?? 0),
    actual_cents: row.actual_cents === null || row.actual_cents === undefined ? null : Number(row.actual_cents),
    vendor: (row.vendor ?? null) as string | null,
    status: isBudgetStatus(row.status) ? row.status : "planned",
    notes: (row.notes ?? null) as string | null,
    sort_order: Number(row.sort_order ?? 0),
  };
}

function propertyLabel(row: any): string {
  return [row.address, row.city, row.state]
    .map((p) => String(p ?? "").trim())
    .filter(Boolean)
    .join(", ");
}

async function ownsProperty(supabase: any, userId: string, propertyId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not check that property.");
  return !!data;
}

/** Properties the signed-in person owns, newest first. */
export const listBudgetProperties = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ properties: BudgetProperty[] }> => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("properties")
      .select("id, address, city, state, created_at")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(500);
    if (error) throw new Error("Could not load your properties.");
    return {
      properties: (data ?? []).map((p) => ({
        id: String(p.id),
        label: propertyLabel(p) || "Untitled Property",
      })),
    };
  });

/** Every budget line for one property the signed-in person owns. */
export const listBudgetItems = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ property_id: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<{ items: BudgetItem[] }> => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase
      .from("project_budget_items")
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("property_id", data.property_id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(BUDGET_LIMITS.items);
    if (error) throw new Error("Could not load this budget.");
    return { items: (rows ?? []).map(toItem) };
  });

/** Create or update one line. */
export const upsertBudgetItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => itemInput.parse(input))
  .handler(async ({ data, context }): Promise<BudgetItemResult> => {
    if (!featureServerEnabled("budget")) return { ok: false, code: "unavailable", message: UNAVAILABLE };
    const { supabase, userId } = context;
    const checked = validateBudgetItem({ ...data, id: data.id ?? null });
    if (!checked.ok) return { ok: false, code: "invalid", message: checked.error };
    const v = checked.value;

    if (!(await ownsProperty(supabase, userId, v.property_id)))
      return { ok: false, code: "not_found", message: NO_PROPERTY };

    if (data.id) {
      const { property_id: _fixed, ...changes } = v;
      const { data: row, error } = await supabase
        .from("project_budget_items")
        .update(changes)
        .eq("id", data.id)
        .eq("user_id", userId)
        .eq("property_id", v.property_id)
        .select(COLUMNS)
        .maybeSingle();
      if (error) throw new Error("Could not save that line item.");
      if (!row) return { ok: false, code: "not_found", message: "That Line Item No Longer Exists." };
      return { ok: true, item: toItem(row) };
    }

    const { data: last, error: lastErr, count } = await supabase
      .from("project_budget_items")
      .select("sort_order", { count: "exact" })
      .eq("user_id", userId)
      .eq("property_id", v.property_id)
      .order("sort_order", { ascending: false })
      .limit(1);
    if (lastErr) throw new Error("Could not save that line item.");
    if ((count ?? 0) >= BUDGET_LIMITS.items)
      return {
        ok: false,
        code: "limit",
        message: `A Budget Can Hold Up To ${BUDGET_LIMITS.items} Line Items.`,
      };
    const sort_order = Number(last?.[0]?.sort_order ?? -1) + 1;

    const { data: row, error } = await supabase
      .from("project_budget_items")
      .insert({ ...v, user_id: userId, sort_order })
      .select(COLUMNS)
      .single();
    if (error) throw new Error("Could not save that line item.");
    return { ok: true, item: toItem(row) };
  });

/** Delete one line the signed-in person owns. */
export const deleteBudgetItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase
      .from("project_budget_items")
      .delete()
      .eq("id", data.id)
      .eq("user_id", userId)
      .select("id");
    if (error) throw new Error("Could not delete that line item.");
    return { ok: (rows ?? []).length > 0 };
  });

/**
 * Fill an empty budget with the starter checklist. Every amount starts at
 * zero: the owner enters real quotes, the app never proposes a price.
 */
export const seedBudgetStarterTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ property_id: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<BudgetSeedResult> => {
    if (!featureServerEnabled("budget")) return { ok: false, code: "unavailable", message: UNAVAILABLE };
    const { supabase, userId } = context;
    if (!(await ownsProperty(supabase, userId, data.property_id)))
      return { ok: false, code: "not_found", message: NO_PROPERTY };

    const { count, error: countErr } = await supabase
      .from("project_budget_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("property_id", data.property_id);
    if (countErr) throw new Error("Could not load this budget.");
    if ((count ?? 0) > 0)
      return {
        ok: false,
        code: "not_empty",
        message: "The Starter Template Only Loads Into An Empty Budget.",
      };

    const { data: rows, error } = await supabase
      .from("project_budget_items")
      .insert(
        STARTER_TEMPLATE.map((t, i) => ({
          user_id: userId,
          property_id: data.property_id,
          room_name: t.room_name,
          category: t.category,
          item_name: t.item_name,
          estimated_cents: 0,
          status: "planned",
          sort_order: i,
        })),
      )
      .select(COLUMNS);
    if (error) throw new Error("Could not load the starter template.");
    return {
      ok: true,
      items: (rows ?? []).map(toItem).sort((a, b) => a.sort_order - b.sort_order),
    };
  });

/**
 * A signed thumbnail for each room on one property the signed-in person owns:
 * the room's newest finished design, or its original photo when it has none.
 */
export const listBudgetRoomThumbnails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ property_id: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<{ thumbnails: Record<string, string> }> => {
    const { supabase, userId } = context;
    const { signPropertyRoomThumbnails } = await import("@/lib/presentations.server");
    return { thumbnails: await signPropertyRoomThumbnails(supabase, data.property_id, userId) };
  });

const proposalMetaInput = z
  .object({
    preparedFor: z.string().max(400),
    preparedBy: z.string().max(400),
    targetTimeline: z.string().max(400),
    contingencyPct: z.number().min(0).max(100),
    proposalDate: z.string().max(400),
    validUntil: z.string().max(400),
    notes: z.array(z.string().max(1000)).max(40),
  })
  .partial();

export interface BudgetProposalShare {
  package_id: string;
  token: string;
  share_path: string;
}

const SHARE_FAILED = "Could Not Share This Proposal.";

/**
 * Share one property's budget as a client proposal. Sharing is the owner's
 * choice to show these lines to a client: it reuses the newest presentation
 * for the property, or starts one, turns the budget on for it and returns its
 * share link.
 */
export const shareBudgetProposal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        property_id: uuid,
        property_label: z.string().trim().min(1).max(200),
        meta: proposalMetaInput.optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<BudgetProposalShare> => {
    if (!featureServerEnabled("budget")) throw new Error(UNAVAILABLE);
    const { supabase, userId } = context;
    if (!(await ownsProperty(supabase, userId, data.property_id))) throw new Error(NO_PROPERTY);

    const meta: Partial<ProposalMeta> = sanitizeProposalMeta(data.meta);
    const clientName = meta.preparedFor ? meta.preparedFor.slice(0, 120) : null;
    const now = new Date().toISOString();

    const { data: found, error: findErr } = await supabase
      .from("presentation_packages")
      .select("id, settings")
      .eq("user_id", userId)
      .eq("property_id", data.property_id)
      .eq("archived", false)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(1);
    if (findErr) throw new Error(SHARE_FAILED);
    const existing = found?.[0] ?? null;

    let packageId: string;
    if (existing) {
      packageId = String(existing.id);
      const before =
        existing.settings && typeof existing.settings === "object" && !Array.isArray(existing.settings)
          ? (existing.settings as Record<string, unknown>)
          : {};
      const { error } = await supabase
        .from("presentation_packages")
        .update({
          settings: {
            ...before,
            proposal_meta: { ...sanitizeProposalMeta(before["proposal_meta"]), ...meta },
            include_budget: true,
          } as never,
          ...(clientName ? { client_name: clientName } : {}),
          last_activity: "Budget proposal shared",
          last_activity_at: now,
        })
        .eq("id", packageId)
        .eq("user_id", userId);
      if (error) throw new Error(SHARE_FAILED);
    } else {
      const { data: row, error } = await supabase
        .from("presentation_packages")
        .insert({
          user_id: userId,
          title: data.property_label.slice(0, 120),
          property_id: data.property_id,
          property_label: data.property_label,
          client_name: clientName,
          status: "shared",
          settings: { proposal_meta: meta, include_budget: true } as never,
          last_activity: "Budget proposal shared",
          last_activity_at: now,
        })
        .select("id")
        .single();
      if (error || !row) throw new Error(SHARE_FAILED);
      packageId = String(row.id);
      await supabase.from("presentation_activity").insert({
        package_id: packageId,
        user_id: userId,
        kind: "created",
        detail: "Presentation created",
      });

      // A new presentation starts with the property's finished room designs.
      const { listPropertyRoomPhotos } = await import("@/lib/presentations.server");
      const designs = (await listPropertyRoomPhotos(supabase, data.property_id, userId)).filter(
        (room) => !!room.design_path,
      );
      if (designs.length) {
        const { error: childErr } = await supabase.rpc("replace_presentation_children", {
          _package_id: packageId,
          _sections: [{ section_key: "designs", title: "Design Concepts", hidden: false, sort_order: 0 }],
          _assets: designs.map((room, i) => ({
            section_key: "designs",
            kind: room.source_path ? "before_after" : "image",
            title: room.room_name,
            caption: null,
            url: room.design_path,
            compare_url: room.source_path,
            source_id: room.design_version_id,
            meta: {},
            sort_order: i,
          })),
        } as never);
        if (childErr) throw new Error(SHARE_FAILED);
      }
    }

    const { data: links, error: linkErr } = await supabase
      .from("presentation_links")
      .select("token, expires_at, access_code")
      .eq("package_id", packageId)
      .eq("revoked", false)
      .order("created_at", { ascending: false })
      .limit(20);
    if (linkErr) throw new Error(SHARE_FAILED);
    // A link that has expired or needs a code is not one the owner can just hand over.
    let token =
      (links ?? []).find(
        (l) => !l.access_code && (!l.expires_at || new Date(l.expires_at).getTime() > Date.now()),
      )?.token ?? null;
    if (!token) {
      // The database issues the token: 32 random hexadecimal characters.
      const { data: link, error } = await supabase
        .from("presentation_links")
        .insert({ package_id: packageId, user_id: userId })
        .select("token")
        .single();
      if (error || !link) throw new Error(SHARE_FAILED);
      token = link.token;
      await supabase.from("presentation_activity").insert({
        package_id: packageId,
        user_id: userId,
        kind: "shared",
        detail: "Share link created",
      });
    }

    return { package_id: packageId, token, share_path: `/pkg/${token}` };
  });
