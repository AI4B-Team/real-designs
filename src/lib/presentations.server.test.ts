import { describe, expect, it } from "vitest";
import { listPropertyRoomPhotos, signPropertyRoomThumbnails } from "./presentations.server";

interface VersionRow {
  id: string;
  version_no: number;
  status: string;
  after_path: string | null;
  created_at: string;
}

interface RoomRow {
  id: string;
  name: string;
  room_type: string | null;
  source_path: string | null;
  created_at: string;
  versions: VersionRow[];
}

interface QueryBuilder {
  select(columns: string): QueryBuilder;
  eq(column: string, value: string): QueryBuilder;
  order(column: string, options: { ascending: boolean }): QueryBuilder;
  limit(count: number): Promise<{ data: RoomRow[]; error: null }>;
}

function makeRoom(overrides: Partial<RoomRow> = {}): RoomRow {
  return {
    id: "room-1",
    name: "Facade",
    room_type: "Front Exterior",
    source_path: "https://cdn.test/facade.jpg",
    created_at: "2026-01-01T00:00:00.000Z",
    versions: [],
    ...overrides,
  };
}

function roomsClient(rows: RoomRow[]) {
  let selectedColumns = "";
  const builder: QueryBuilder = {
    select(columns) {
      selectedColumns = columns;
      return builder;
    },
    eq() {
      return builder;
    },
    order() {
      return builder;
    },
    async limit() {
      return { data: rows, error: null };
    },
  };
  return {
    client: {
      from(table: string) {
        if (table !== "rooms") throw new Error("Unexpected table.");
        return builder;
      },
    },
    selectedColumns: () => selectedColumns,
  };
}

describe("property room thumbnails", () => {
  it("keys a custom room name and its room type to the same thumbnail", async () => {
    const { client, selectedColumns } = roomsClient([makeRoom()]);

    await expect(signPropertyRoomThumbnails(client, "property-1", "owner-1")).resolves.toEqual({
      Facade: "https://cdn.test/facade.jpg",
      "Front Exterior": "https://cdn.test/facade.jpg",
    });
    expect(selectedColumns()).toContain("room_type");
  });

  it("keeps an exact room name match when another room has that room type", async () => {
    const { client } = roomsClient([
      makeRoom(),
      makeRoom({
        id: "room-2",
        name: "Front Exterior",
        room_type: "Exterior",
        source_path: "https://cdn.test/front.jpg",
      }),
    ]);

    const photos = await listPropertyRoomPhotos(client, "property-1", "owner-1");
    expect(photos).toMatchObject([
      { room_name: "Facade", source_path: "https://cdn.test/facade.jpg", design_path: null },
      { room_name: "Front Exterior", source_path: "https://cdn.test/front.jpg", design_path: null },
    ]);
    await expect(signPropertyRoomThumbnails(client, "property-1", "owner-1")).resolves.toEqual({
      Facade: "https://cdn.test/facade.jpg",
      "Front Exterior": "https://cdn.test/front.jpg",
      Exterior: "https://cdn.test/front.jpg",
    });
  });

  it("adds no room type key for null or blank values", async () => {
    const { client } = roomsClient([
      makeRoom({ id: "room-1", name: "Living Room", room_type: null }),
      makeRoom({
        id: "room-2",
        name: "Kitchen",
        room_type: "   ",
        source_path: "https://cdn.test/kitchen.jpg",
      }),
    ]);

    await expect(signPropertyRoomThumbnails(client, "property-1", "owner-1")).resolves.toEqual({
      "Living Room": "https://cdn.test/facade.jpg",
      Kitchen: "https://cdn.test/kitchen.jpg",
    });
  });

  it("prefers the newest finished design over the original photo", async () => {
    const { client } = roomsClient([
      makeRoom({
        versions: [
          {
            id: "processing",
            version_no: 3,
            status: "processing",
            after_path: "https://cdn.test/processing.jpg",
            created_at: "2026-03-01T00:00:00.000Z",
          },
          {
            id: "old",
            version_no: 1,
            status: "complete",
            after_path: "https://cdn.test/old.jpg",
            created_at: "2026-01-01T00:00:00.000Z",
          },
          {
            id: "new",
            version_no: 2,
            status: "complete",
            after_path: "https://cdn.test/new.jpg",
            created_at: "2026-02-01T00:00:00.000Z",
          },
        ],
      }),
    ]);

    await expect(listPropertyRoomPhotos(client, "property-1", "owner-1")).resolves.toEqual([
      expect.objectContaining({
        room_name: "Facade",
        room_type: "Front Exterior",
        design_path: "https://cdn.test/new.jpg",
        design_version_id: "new",
      }),
    ]);
    await expect(signPropertyRoomThumbnails(client, "property-1", "owner-1")).resolves.toEqual({
      Facade: "https://cdn.test/new.jpg",
      "Front Exterior": "https://cdn.test/new.jpg",
    });
  });
});
