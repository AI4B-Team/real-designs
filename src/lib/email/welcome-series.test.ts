import { afterEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "./resend.server";
import {
  receiptEmailTemplate,
  welcomeShopRoomEmailTemplate,
  welcomeVideoOfferEmailTemplate,
} from "./templates";
import {
  buildUnsubscribeUrl,
  unsubscribeToken,
  verifyUnsubscribeToken,
} from "./unsubscribe.server";
import { scheduleWelcomeSeries, welcomeSeriesSchedule } from "./welcome-series.server";
import {
  buildReceiptFields,
  receiptPlanName,
  sendCheckoutReceipt,
  stripeFulfillmentNote,
} from "../stripe-receipt.server";
import type { StripeCheckoutCompletedEvent } from "../stripe-checkout.server";

const EM_DASH = /\u2014|&mdash;|&#8212;/;
const USER = "3f0c1c4e-6f0a-4b7e-9a51-0d6f2f1f9a11";
const UNSUB = "https://realdesigns.ai/email/unsubscribe?u=abc&t=def";
const XSS = `<script>alert("x")</script>`;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function okFetch() {
  return vi.fn(async () => new Response(JSON.stringify({ id: "em_1" }), { status: 200 }));
}

function bodyOf(call: unknown): Record<string, unknown> {
  const [, init] = call as [string, RequestInit];
  return JSON.parse(String(init.body)) as Record<string, unknown>;
}

function headersOf(call: unknown): Record<string, string> {
  const [, init] = call as [string, RequestInit];
  return init.headers as Record<string, string>;
}

describe("welcome series templates", () => {
  it("email 2 explains the Shop This Room link and the client showcase", () => {
    const out = welcomeShopRoomEmailTemplate({ name: XSS, unsubscribeUrl: UNSUB });
    expect(out.subject).toBe("Send Clients A Room They Can Shop");
    for (const part of ["Create A Shop This Room Link", "Build A Before And After Showcase"]) {
      expect(out.html).toContain(part);
      expect(out.text).toContain(part);
    }
    expect(out.html).toContain("Open The Studio");
    expect(out.html).toContain('href="https://realdesigns.ai/app"');
    expect(out.html).not.toContain("<script>");
  });

  it("email 3 covers the video and links to Founding Member pricing and credit packs", () => {
    const out = welcomeVideoOfferEmailTemplate({ appUrl: "https://example.test/", unsubscribeUrl: UNSUB });
    expect(out.subject).toBe("Turn One Room Photo Into A 4K Marketing Video");
    expect(out.html).toContain('href="https://example.test/founders"');
    expect(out.html).toContain('href="https://example.test/pricing"');
    expect(out.text).toContain("https://example.test/founders");
    expect(out.text).toContain("https://example.test/pricing");
    expect(out.html).toContain("See Founding Member Pricing");
  });

  it("both emails carry the unsubscribe link and no em dash or legal entity name", () => {
    for (const out of [
      welcomeShopRoomEmailTemplate({ unsubscribeUrl: UNSUB }),
      welcomeVideoOfferEmailTemplate({ unsubscribeUrl: UNSUB }),
    ]) {
      expect(out.html).toContain(`href="${UNSUB.replace("&", "&amp;")}"`);
      expect(out.html).toContain(">Unsubscribe</a>");
      expect(out.text).toContain(UNSUB);
      for (const part of [out.subject, out.html, out.text]) {
        expect(part).not.toMatch(EM_DASH);
        expect(part).not.toContain("REAL ENTERPRISE");
      }
    }
  });

  it("receipt email uses a colon subject and has no em dash", () => {
    const out = receiptEmailTemplate({
      planName: "Pro Plan (Annual)",
      amountFormatted: "$120",
      receiptDate: "December 19, 2026",
      receiptId: "cs_test_1",
    });
    expect(out.subject).toBe("Your REAL DESIGNS Receipt: Pro Plan (Annual)");
    expect(out.html).toContain("Pro Plan (Annual), $120");
    expect(out.text.endsWith("- REAL DESIGNS")).toBe(true);
    for (const part of [out.subject, out.html, out.text]) expect(part).not.toMatch(EM_DASH);
  });
});

describe("unsubscribe token", () => {
  it("is a stable HMAC that only verifies for its own user and secret", () => {
    const token = unsubscribeToken(USER, "secret-a");
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(unsubscribeToken(USER, "secret-a")).toBe(token);
    expect(verifyUnsubscribeToken(USER, token, "secret-a")).toBe(true);
    expect(verifyUnsubscribeToken(USER, token, "secret-b")).toBe(false);
    expect(verifyUnsubscribeToken("another-user", token, "secret-a")).toBe(false);
    expect(verifyUnsubscribeToken(USER, `${token.slice(0, 63)}0`, "secret-a")).toBe(
      token.endsWith("0"),
    );
    expect(verifyUnsubscribeToken(USER, "short", "secret-a")).toBe(false);
    expect(verifyUnsubscribeToken(USER, "", "secret-a")).toBe(false);
    expect(verifyUnsubscribeToken(USER, token, "")).toBe(false);
  });

  it("builds a link only when a server secret exists", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "");
    expect(buildUnsubscribeUrl(USER)).toBeNull();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-secret");
    const url = new URL(buildUnsubscribeUrl(USER) as string);
    expect(url.origin + url.pathname).toBe("https://realdesigns.ai/email/unsubscribe");
    expect(url.searchParams.get("u")).toBe(USER);
    expect(verifyUnsubscribeToken(USER, url.searchParams.get("t") ?? "", "service-secret")).toBe(true);
  });
});

describe("welcome series scheduling", () => {
  it("schedules email 2 two days out and email 3 five days out", () => {
    expect(welcomeSeriesSchedule(new Date("2026-12-19T12:00:00.000Z"))).toEqual({
      email2At: "2026-12-21T12:00:00.000Z",
      email3At: "2026-12-24T12:00:00.000Z",
    });
  });

  it("sendEmail passes scheduled_at and headers to Resend only when given", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    await sendEmail({ to: "a@example.com", subject: "s", html: "h", text: "t" });
    await sendEmail({
      to: "a@example.com",
      subject: "s",
      html: "h",
      text: "t",
      scheduledAt: "2026-12-21T12:00:00.000Z",
      headers: { "List-Unsubscribe": "<https://x.test/u>" },
    });
    const plain = bodyOf(fetchMock.mock.calls[0]);
    expect("scheduled_at" in plain).toBe(false);
    expect("headers" in plain).toBe(false);
    expect(bodyOf(fetchMock.mock.calls[1])).toMatchObject({
      scheduled_at: "2026-12-21T12:00:00.000Z",
      headers: { "List-Unsubscribe": "<https://x.test/u>" },
    });
  });

  it("hands both emails to Resend as scheduled sends with per-user idempotency keys", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-secret");
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    const out = await scheduleWelcomeSeries({
      userId: USER,
      email: "new@example.com",
      name: "Ada",
      now: new Date("2026-12-19T12:00:00.000Z"),
    });
    expect(out.scheduled).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [first, second] = fetchMock.mock.calls;
    expect(headersOf(first)["Idempotency-Key"]).toBe(`welcome-2/${USER}`);
    expect(headersOf(second)["Idempotency-Key"]).toBe(`welcome-3/${USER}`);
    expect(bodyOf(first)).toMatchObject({
      to: ["new@example.com"],
      scheduled_at: "2026-12-21T12:00:00.000Z",
      subject: "Send Clients A Room They Can Shop",
    });
    expect(bodyOf(second)).toMatchObject({
      to: ["new@example.com"],
      scheduled_at: "2026-12-24T12:00:00.000Z",
      subject: "Turn One Room Photo Into A 4K Marketing Video",
    });
    const listHeader = (bodyOf(first)["headers"] as Record<string, string>)["List-Unsubscribe"] ?? "";
    expect(listHeader).toContain(`/email/unsubscribe?u=${USER}&t=`);
  });

  it("schedules nothing when no unsubscribe link can be signed", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    const out = await scheduleWelcomeSeries({ userId: USER, email: "new@example.com" });
    expect(out.scheduled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

function checkoutEvent(
  object: NonNullable<NonNullable<StripeCheckoutCompletedEvent["data"]>["object"]>,
  extra: Partial<StripeCheckoutCompletedEvent> = {},
): StripeCheckoutCompletedEvent {
  return { id: "evt_1", type: "checkout.session.completed", data: { object }, ...extra };
}

describe("checkout receipt", () => {
  const paid = checkoutEvent({
    id: "cs_test_abc",
    customer_email: "buyer@example.com",
    amount_total: 13900,
    payment_status: "paid",
    metadata: { sku: "pro", billing: "yr", order_bump: "1", credits_to_grant: "2100" },
  });
  const now = new Date("2026-12-19T12:00:00.000Z");

  it("names the purchase from the catalog and falls back to the sku", () => {
    expect(receiptPlanName({ sku: "pro", billing: "mo" })).toBe("Pro Plan (Monthly)");
    expect(receiptPlanName({ sku: "mystery_sku" })).toBe("mystery_sku");
    expect(receiptPlanName({ sku: "pro", billing: "yr", order_bump: "1" })).toContain(
      "Pro Plan (Annual) + ",
    );
  });

  it("builds receipt fields from the session", () => {
    expect(buildReceiptFields(paid, now)).toMatchObject({
      amountFormatted: "$139",
      creditsAdded: 2100,
      receiptDate: "December 19, 2026",
      receiptId: "cs_test_abc",
    });
    expect(stripeFulfillmentNote(paid)).toBe("stripe_test:pro:cs_test_abc");
  });

  it("builds nothing for live, unpaid or other events", () => {
    expect(buildReceiptFields({ ...paid, livemode: true }, now)).toBeNull();
    expect(buildReceiptFields({ ...paid, type: "invoice.paid" }, now)).toBeNull();
    expect(
      buildReceiptFields(
        checkoutEvent({ id: "cs_test_x", amount_total: 900, payment_status: "unpaid" }),
        now,
      ),
    ).toBeNull();
    expect(
      buildReceiptFields(checkoutEvent({ id: "cs_test_y", amount_total: 900 }), now),
    ).not.toBeNull();
  });

  it("sends once with the session idempotency key", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    const out = await sendCheckoutReceipt(paid, { alreadyFulfilled: false, now });
    expect(out.sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(headersOf(fetchMock.mock.calls[0])["Idempotency-Key"]).toBe("receipt/cs_test_abc");
    expect(bodyOf(fetchMock.mock.calls[0])).toMatchObject({ to: ["buyer@example.com"] });
  });

  it("does not send on a retry of a fulfilled session, or when the ledger is unknown", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    expect((await sendCheckoutReceipt(paid, { alreadyFulfilled: true, now })).sent).toBe(false);
    expect((await sendCheckoutReceipt(paid, { alreadyFulfilled: null, now })).sent).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when the provider fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    await expect(sendCheckoutReceipt(paid, { alreadyFulfilled: false, now })).resolves.toMatchObject({
      sent: false,
    });
  });
});
