import { afterEach, describe, expect, it, vi } from "vitest";
import {
  escapeHtml,
  oneDayReengagementEmailTemplate,
  passwordResetEmailTemplate,
  receiptEmailTemplate,
  welcomeEmailTemplate,
} from "./templates";
import { defaultFromAddress, isEmailConfigured, sendEmail, sendWelcomeEmail } from "./resend.server";
import { shouldSendWelcomeEmail } from "../signup-survey.functions";

const XSS = `<script>alert("x")</script>`;

function expectEscaped(html: string) {
  expect(html).not.toContain("<script>");
  expect(html).toContain("&lt;script&gt;");
}

describe("email templates", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">Tom & 'Jo'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jo&#39;&lt;/a&gt;",
    );
  });

  it("welcome email highlights the free daily designs and the Studio link", () => {
    const out = welcomeEmailTemplate({ name: XSS, appUrl: "https://example.test/" });
    expect(out.subject).toBe("Welcome To REAL DESIGNS");
    expect(out.html).toContain("5 free designs every day");
    expect(out.html).toContain('href="https://example.test/app"');
    expect(out.text).toContain("5 free designs every day");
    expect(out.text).toContain("https://example.test/app");
    expectEscaped(out.html);
  });

  it("welcome email falls back to a generic greeting and the live site", () => {
    const out = welcomeEmailTemplate();
    expect(out.text).toContain("Hi there,");
    expect(out.html).toContain("https://realdesigns.ai/app");
  });

  it("receipt email lists plan, amount, credits, date and receipt number", () => {
    const out = receiptEmailTemplate({
      name: XSS,
      planName: `Pro ${XSS}`,
      amountFormatted: "$10.00",
      creditsAdded: 120,
      receiptDate: "December 18, 2026",
      receiptId: "RD-0001",
    });
    expect(out.subject).toContain("Receipt");
    for (const part of ["$10.00", "120", "December 18, 2026", "RD-0001", "Credits Added"]) {
      expect(out.html).toContain(part);
      expect(out.text).toContain(part);
    }
    expectEscaped(out.html);
    const noCredits = receiptEmailTemplate({
      planName: "Starter",
      amountFormatted: "$7.00",
      receiptDate: "December 18, 2026",
      receiptId: "RD-0002",
    });
    expect(noCredits.html).not.toContain("Credits Added");
  });

  it("password reset email has a button, a fallback link and a security note", () => {
    const resetUrl = "https://realdesigns.ai/reset-password?token=a&b=1";
    const out = passwordResetEmailTemplate({ name: XSS, resetUrl });
    expect(out.subject).toContain("Reset");
    expect(out.html).toContain("Reset Password");
    expect(out.html).toContain("https://realdesigns.ai/reset-password?token=a&amp;b=1");
    expect(out.text).toContain(resetUrl);
    expect(out.text).toContain("If you did not ask for this");
    expect(out.html).toContain("If you did not ask for this");
    expectEscaped(out.html);
  });

  it("password reset email refuses a non-web link", () => {
    const out = passwordResetEmailTemplate({ resetUrl: "javascript:alert(1)" });
    expect(out.html).not.toContain("javascript:");
    expect(out.text).not.toContain("javascript:");
  });

  it("re-engagement email invites the user back and carries a preferences link", () => {
    const out = oneDayReengagementEmailTemplate({
      name: XSS,
      preferencesUrl: "https://realdesigns.ai/app?prefs=1",
    });
    expect(out.html).toContain("Redesign A Room");
    expect(out.html).toContain("Share A Presentation");
    expect(out.html).toContain("https://realdesigns.ai/app?prefs=1");
    expect(out.text).toContain("Update your email preferences: https://realdesigns.ai/app?prefs=1");
    expectEscaped(out.html);
  });
});

describe("resend sender", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("skips without calling fetch when RESEND_API_KEY is unset", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(isEmailConfigured()).toBe(false);
    const out = await sendEmail({ to: "a@example.com", subject: "s", html: "<p>h</p>", text: "t" });
    expect(out).toEqual({ ok: false, skipped: true, error: "RESEND_API_KEY is not configured" });
    const welcome = await sendWelcomeEmail({ to: "a@example.com", name: "Ada" });
    expect(welcome).toMatchObject({ ok: false, skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts to Resend with the key and idempotency header when configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("RESEND_FROM_EMAIL", "");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "em_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await sendEmail({
      to: "a@example.com",
      subject: "s",
      html: "<p>h</p>",
      text: "t",
      idempotencyKey: "welcome/u1",
    });
    expect(out).toEqual({ ok: true, id: "em_1" });
    expect(defaultFromAddress()).toBe("REAL DESIGNS <hello@realdesigns.ai>");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const headers = init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer re_test_key");
    expect(headers["Idempotency-Key"]).toBe("welcome/u1");
    expect(JSON.parse(String(init.body))).toMatchObject({
      from: "REAL DESIGNS <hello@realdesigns.ai>",
      to: ["a@example.com"],
    });
  });

  it("returns the provider error without throwing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ message: "Domain not verified" }), { status: 403 })),
    );
    const out = await sendEmail({ to: "a@example.com", subject: "s", html: "h", text: "t" });
    expect(out.ok).toBe(false);
    expect(out).toMatchObject({ error: expect.stringContaining("Domain not verified") });
    expect(JSON.stringify(errSpy.mock.calls)).not.toContain("re_test_key");
    errSpy.mockRestore();
  });
});

describe("welcome email trigger", () => {
  const base = { completing: true, email: "a@example.com", lookupFailed: false };

  it("sends on first-time completion", () => {
    expect(shouldSendWelcomeEmail({ ...base, previous: null })).toBe(true);
    expect(shouldSendWelcomeEmail({ ...base, previous: { completed: false, skipped: false } })).toBe(true);
  });

  it("never sends to accounts that already completed or skipped onboarding", () => {
    expect(shouldSendWelcomeEmail({ ...base, previous: { completed: true, skipped: false } })).toBe(false);
    expect(shouldSendWelcomeEmail({ ...base, previous: { completed: false, skipped: true } })).toBe(false);
  });

  it("does not send on partial saves, without an email, or when the prior state is unknown", () => {
    expect(shouldSendWelcomeEmail({ ...base, completing: false, previous: null })).toBe(false);
    expect(shouldSendWelcomeEmail({ ...base, email: null, previous: null })).toBe(false);
    expect(shouldSendWelcomeEmail({ ...base, lookupFailed: true, previous: null })).toBe(false);
  });
});
