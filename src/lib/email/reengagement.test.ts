import { describe, expect, it, vi } from "vitest";
import {
  reengagementEnabled,
  reengagementStartAt,
  runOneDayReengagement,
  selectReengagementCandidates,
  type ReengagementDeps,
  type ReengagementProfile,
} from "./reengagement.server";

const NOW = new Date("2026-12-18T12:00:00.000Z");
const START = new Date("2026-12-16T00:00:00.000Z");
const ENABLED_ENV = {
  RD_REENGAGEMENT_ENABLED: "on",
  RD_REENGAGEMENT_START_AT: START.toISOString(),
};

function profile(id: string, createdAt: string, over: Partial<ReengagementProfile> = {}): ReengagementProfile {
  return {
    user_id: id,
    email: `${id}@example.com`,
    full_name: id,
    marketing_opt_in: true,
    created_at: createdAt,
    ...over,
  };
}

function makeDeps(over: Partial<ReengagementDeps> = {}) {
  return {
    env: ENABLED_ENV,
    readProfiles: vi.fn(async () => [profile("eligible", "2026-12-17T12:00:00.000Z")]),
    send: vi.fn(async () => ({ ok: true as const, id: "email_1" })),
    now: () => NOW,
    ...over,
  } satisfies ReengagementDeps;
}

describe("one-day re-engagement safeguards", () => {
  it("is disabled by default and does not read the database or send", async () => {
    const deps = makeDeps({ env: {} });
    const result = await runOneDayReengagement({ dryRun: false }, deps);
    expect(result).toEqual({ ran: false, reason: "disabled", sent: 0 });
    expect(deps.readProfiles).not.toHaveBeenCalled();
    expect(deps.send).not.toHaveBeenCalled();
    expect(reengagementEnabled({})).toBe(false);
    expect(reengagementEnabled({ RD_REENGAGEMENT_ENABLED: "ON" })).toBe(false);
  });

  it("stays disabled when the start cutoff is missing or invalid", async () => {
    for (const startAt of [undefined, "not-a-date"]) {
      const deps = makeDeps({
        env: { RD_REENGAGEMENT_ENABLED: "on", RD_REENGAGEMENT_START_AT: startAt },
      });
      expect(await runOneDayReengagement({ dryRun: false }, deps)).toEqual({
        ran: false,
        reason: "disabled",
        sent: 0,
      });
      expect(deps.readProfiles).not.toHaveBeenCalled();
      expect(deps.send).not.toHaveBeenCalled();
    }
    expect(reengagementStartAt({ RD_REENGAGEMENT_START_AT: "not-a-date" })).toBeNull();
  });

  it("never selects profiles created before the hard start cutoff", () => {
    const rows = [
      profile("existing-dec-15", "2026-12-15T12:00:00.000Z"),
      profile("existing-sep-02", "2026-09-02T12:00:00.000Z"),
      profile("new-dec-17", "2026-12-17T12:00:00.000Z"),
    ];
    expect(selectReengagementCandidates(rows, NOW, START).map((row) => row.user_id)).toEqual(["new-dec-17"]);
    expect(selectReengagementCandidates(rows, NOW, null)).toEqual([]);
  });

  it("selects only opted-in profiles 24-48 hours old with a non-empty email", () => {
    const rows = [
      profile("24-hours", "2026-12-17T12:00:00.000Z"),
      profile("48-hours", "2026-12-16T12:00:00.000Z"),
      profile("too-new", "2026-12-17T12:00:00.001Z"),
      profile("too-old", "2026-12-16T11:59:59.999Z"),
      profile("opted-out", "2026-12-17T10:00:00.000Z", { marketing_opt_in: false }),
      profile("null-opt-in", "2026-12-17T10:00:00.000Z", { marketing_opt_in: null }),
      profile("no-email", "2026-12-17T10:00:00.000Z", { email: null }),
      profile("blank-email", "2026-12-17T10:00:00.000Z", { email: "   " }),
      profile("bad-date", "invalid", {}),
    ];
    expect(selectReengagementCandidates(rows, NOW, new Date("2026-12-15T00:00:00.000Z")).map((row) => row.user_id))
      .toEqual(["24-hours", "48-hours"]);
  });

  it("dry run returns candidates without calling the sender", async () => {
    const deps = makeDeps();
    const result = await runOneDayReengagement({}, deps);
    expect(result).toEqual({ ran: true, dryRun: true, candidates: 1, sent: 0, skipped: 0, failed: 0 });
    expect(deps.readProfiles).toHaveBeenCalledWith({ startAt: START, now: NOW });
    expect(deps.send).not.toHaveBeenCalled();
  });

  it("sends only when dryRun is false and uses a stable per-user idempotency key", async () => {
    const deps = makeDeps();
    const result = await runOneDayReengagement({ dryRun: false }, deps);
    expect(result).toEqual({ ran: true, dryRun: false, candidates: 1, sent: 1, skipped: 0, failed: 0 });
    expect(deps.send).toHaveBeenCalledWith({
      to: "eligible@example.com",
      name: "eligible",
      idempotencyKey: "reengagement-1d/eligible",
    });
  });

  it("counts an unconfigured email provider as skipped", async () => {
    const deps = makeDeps({
      send: vi.fn(async () => ({ ok: false as const, skipped: true, error: "RESEND_API_KEY is not configured" })),
    });
    const result = await runOneDayReengagement({ dryRun: false }, deps);
    expect(result).toMatchObject({ ran: true, candidates: 1, sent: 0, skipped: 1, failed: 0 });
  });
});
