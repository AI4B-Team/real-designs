import { describe, expect, it } from "vitest";

import {
  bonusRefFromUserId,
  buildBonusRoomLink,
  buildBonusTextMessage,
  buildOutreachMessages,
  FIRST_CLIENT_PRICING,
  LEAD_FINDER_STEPS,
  authNextTarget,
  sanitizeAuthNext,
  SKETCH_TOOL_PATH,
  WEBINAR_BONUS_PATH,
} from "./webinar-bonus";

describe("sign-in return-to", () => {
  it("accepts only the webinar bonus page and Studio on the Sketch tool", () => {
    expect(sanitizeAuthNext("/claim/webinar-bonus")).toBe(WEBINAR_BONUS_PATH);
    expect(sanitizeAuthNext("/app?tool=sketch")).toBe(SKETCH_TOOL_PATH);
    expect(authNextTarget(SKETCH_TOOL_PATH)).toEqual({ to: "/app", search: { tool: "sketch" } });
    expect(authNextTarget(WEBINAR_BONUS_PATH)).toEqual({ to: "/claim/webinar-bonus" });
  });

  it("rejects every other value, so it cannot be an open redirect", () => {
    for (const value of [
      "/app",
      "/app?tool=redesign",
      "/app?tool=sketch&next=https://evil.example",
      "//evil.example/app?tool=sketch",
      "https://evil.example/app?tool=sketch",
      "/claim/webinar-bonus/",
      "/claim/webinar-bonus?x=1",
      "//evil.example/claim/webinar-bonus",
      "https://evil.example/claim/webinar-bonus",
      "javascript:alert(1)",
      " /claim/webinar-bonus",
      "",
      null,
      undefined,
      42,
      ["/claim/webinar-bonus"],
    ]) {
      expect(sanitizeAuthNext(value)).toBeUndefined();
    }
  });
});

describe("launch bundle", () => {
  const userId = "3F9a1c2e-7b4d-4c1a-9e2f-0123456789ab";

  it("uses the first 8 characters of the member id as the share handle", () => {
    expect(bonusRefFromUserId(userId)).toBe("3f9a1c2e");
    expect(buildBonusRoomLink(userId)).toBe(
      "https://realdesigns.ai/room/modern-organic-living?ref=3f9a1c2e",
    );
  });

  it("falls back to the plain demo link without a member id", () => {
    expect(buildBonusRoomLink(undefined)).toBe("https://realdesigns.ai/room/modern-organic-living");
  });

  it("lists the three first-client prices", () => {
    expect(FIRST_CLIENT_PRICING.map((t) => [t.name, t.price])).toEqual([
      ["Starter Refresh", "$297"],
      ["Full Listing Showcase", "$497"],
      ["Agency Monthly Retainer", "$997"],
    ]);
  });

  it("puts the member link in every message and uses no em dash", () => {
    const link = buildBonusRoomLink(userId);
    const messages = buildOutreachMessages(link);
    expect(messages.map((m) => m.channel)).toEqual(["Email", "DM", "Text"]);
    const all = [
      buildBonusTextMessage(link),
      ...messages.map((m) => m.title + m.body),
      ...LEAD_FINDER_STEPS.flatMap((s) => [s.title, s.minutes, ...s.points]),
      ...FIRST_CLIENT_PRICING.flatMap((t) => [t.bestFor, ...t.deliverables]),
    ];
    for (const message of [buildBonusTextMessage(link), ...messages.map((m) => m.body)]) {
      expect(message).toContain(link);
    }
    expect(all.join("\n")).not.toContain("\u2014");
  });
});
