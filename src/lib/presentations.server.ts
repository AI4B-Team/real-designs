/** Turn a stored room-photo path into a short-lived signed URL. */
export async function signRoomPhoto(path: string | null) {
  if (!path || /^(https?:|\/|data:)/.test(path)) return path;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from("room-photos").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

export interface PropertyRoomPhoto {
  room_id: string;
  room_name: string;
  /** The newest finished design for the room, when it has one. */
  design_path: string | null;
  design_version_id: string | null;
  /** The room's original photo. */
  source_path: string | null;
}

/**
 * Every room on one property with its newest finished design and its original
 * photo, as stored paths. The owner filter is part of the query, so it stays
 * safe with a client that bypasses the database's access rules.
 */
export async function listPropertyRoomPhotos(
  client: any,
  propertyId: string,
  ownerId: string,
): Promise<PropertyRoomPhoto[]> {
  const { data, error } = await client
    .from("rooms")
    .select(
      `id, name, source_path, created_at,
       projects!inner ( property_id, properties!inner ( owner_id ) ),
       versions ( id, version_no, status, after_path, created_at )`,
    )
    .eq("projects.property_id", propertyId)
    .eq("projects.properties.owner_id", ownerId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(200);
  if (error) throw new Error("Could not load the rooms for that property.");
  return ((data ?? []) as any[]).map((room) => {
    const latest = ((room.versions ?? []) as any[])
      .filter((v) => !!v.after_path && !["processing", "failed"].includes(String(v.status)))
      .sort(
        (a, b) =>
          String(b.created_at).localeCompare(String(a.created_at)) ||
          Number(b.version_no ?? 0) - Number(a.version_no ?? 0),
      )[0];
    return {
      room_id: String(room.id),
      room_name: String(room.name ?? "").trim() || "Room",
      design_path: (latest?.after_path ?? null) as string | null,
      design_version_id: latest ? String(latest.id) : null,
      source_path: (room.source_path ?? null) as string | null,
    };
  });
}

/** Signed thumbnails keyed by room name: the newest design, else the original photo. */
export async function signPropertyRoomThumbnails(
  client: any,
  propertyId: string,
  ownerId: string,
): Promise<Record<string, string>> {
  const rooms = await listPropertyRoomPhotos(client, propertyId, ownerId);
  const out: Record<string, string> = {};
  await Promise.all(
    rooms.map(async (room) => {
      const path = room.design_path ?? room.source_path;
      if (!path) return;
      const url = await signRoomPhoto(path);
      if (url) out[room.room_name] ??= url;
    }),
  );
  return out;
}
