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
  room_type: string | null;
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
      `id, name, room_type, source_path, created_at,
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
      room_type: (room.room_type ?? null) as string | null,
      design_path: (latest?.after_path ?? null) as string | null,
      design_version_id: latest ? String(latest.id) : null,
      source_path: (room.source_path ?? null) as string | null,
    };
  });
}

/** Signed thumbnails keyed by room name, with room type as a fallback. */
export async function signPropertyRoomThumbnails(
  client: any,
  propertyId: string,
  ownerId: string,
): Promise<Record<string, string>> {
  const rooms = await listPropertyRoomPhotos(client, propertyId, ownerId);
  const urls = await Promise.all(
    rooms.map(async (room) => {
      const path = room.design_path ?? room.source_path;
      return path ? signRoomPhoto(path) : null;
    }),
  );
  const out: Record<string, string> = {};
  rooms.forEach((room, index) => {
    const url = urls[index];
    if (url) out[room.room_name] ??= url;
  });
  rooms.forEach((room, index) => {
    const url = urls[index];
    const roomType = room.room_type?.trim();
    if (url && roomType) out[roomType] ??= url;
  });
  return out;
}
