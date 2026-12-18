import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_RESET_REDIRECT,
  RATE_LIMIT_MESSAGE,
  requestPasswordResetEmail,
  resolveResetRedirect,
  type PasswordResetDeps,
} from "./password-reset.server";

const LINK = "https://auth.example.test/verify?token=abc&type=recovery";
const REDIRECT = "https://realdesigns.ai/reset-password";

function makeDeps(over: Partial<PasswordResetDeps> = {}) {
  return {
    isEmailConfigured: vi.fn(() => false),
    resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    generateLink: vi.fn(async () => ({ actionLink: LINK, error: null })),
    sendBrandedEmail: vi.fn(async () => ({ ok: true as const, id: "em_1" })),
    ...over,
  } satisfies PasswordResetDeps;
}

describe("requestPasswordResetEmail", () => {
  it("key unset: sends the built-in reset email only", async () => {
    const deps = makeDeps();
    const out = await requestPasswordResetEmail({ email: "  Ada@Example.com ", redirectTo: REDIRECT }, deps);
    expect(out).toEqual({ ok: true });
    expect(deps.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    expect(deps.resetPasswordForEmail).toHaveBeenCalledWith("ada@example.com", { redirectTo: REDIRECT });
    expect(deps.generateLink).not.toHaveBeenCalled();
    expect(deps.sendBrandedEmail).not.toHaveBeenCalled();
  });

  it("key set: sends the branded email with the generated link", async () => {
    const deps = makeDeps({ isEmailConfigured: vi.fn(() => true) });
    const out = await requestPasswordResetEmail({ email: "ada@example.com", redirectTo: REDIRECT }, deps);
    expect(out).toEqual({ ok: true });
    expect(deps.generateLink).toHaveBeenCalledWith("ada@example.com", REDIRECT);
    expect(deps.sendBrandedEmail).toHaveBeenCalledWith({ to: "ada@example.com", resetUrl: LINK });
    expect(deps.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(JSON.stringify(out)).not.toContain("token=abc");
  });

  it("key set and the branded send fails: falls back to the built-in reset email", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const deps = makeDeps({
      isEmailConfigured: vi.fn(() => true),
      sendBrandedEmail: vi.fn(async () => ({ ok: false as const, error: "Domain not verified" })),
    });
    const out = await requestPasswordResetEmail({ email: "ada@example.com", redirectTo: REDIRECT }, deps);
    expect(out).toEqual({ ok: true });
    expect(deps.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    expect(deps.resetPasswordForEmail).toHaveBeenCalledWith("ada@example.com", { redirectTo: REDIRECT });
    expect(JSON.stringify(errSpy.mock.calls)).not.toContain("token=abc");
    errSpy.mockRestore();
  });

  it("unknown user: generic success and nothing sent", async () => {
    const deps = makeDeps({
      isEmailConfigured: vi.fn(() => true),
      generateLink: vi.fn(async () => ({ actionLink: null, error: { status: 404, message: "User not found" } })),
    });
    const out = await requestPasswordResetEmail({ email: "nobody@example.com", redirectTo: REDIRECT }, deps);
    expect(out).toEqual({ ok: true });
    expect(deps.sendBrandedEmail).not.toHaveBeenCalled();
    expect(deps.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("disallowed redirectTo is replaced with the live reset page", async () => {
    const deps = makeDeps();
    await requestPasswordResetEmail({ email: "ada@example.com", redirectTo: "https://evil.example/steal" }, deps);
    expect(deps.resetPasswordForEmail).toHaveBeenCalledWith("ada@example.com", {
      redirectTo: "https://realdesigns.ai/reset-password",
    });
  });

  it("invalid email: generic success and no provider call", async () => {
    const deps = makeDeps({ isEmailConfigured: vi.fn(() => true) });
    for (const email of ["", "   ", "not-an-email", "a@b"]) {
      expect(await requestPasswordResetEmail({ email, redirectTo: REDIRECT }, deps)).toEqual({ ok: true });
    }
    expect(deps.generateLink).not.toHaveBeenCalled();
    expect(deps.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("provider rate limit returns a generic try-again message", async () => {
    const deps = makeDeps({
      resetPasswordForEmail: vi.fn(async () => ({ error: { status: 429, code: "over_email_send_rate_limit" } })),
    });
    const out = await requestPasswordResetEmail({ email: "ada@example.com", redirectTo: REDIRECT }, deps);
    expect(out).toEqual({ ok: false, error: RATE_LIMIT_MESSAGE });
  });

  it("a thrown provider error still answers generically", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const deps = makeDeps({
      resetPasswordForEmail: vi.fn(async () => {
        throw new Error("network down");
      }),
    });
    expect(await requestPasswordResetEmail({ email: "ada@example.com" }, deps)).toEqual({ ok: true });
    errSpy.mockRestore();
  });
});

describe("resolveResetRedirect", () => {
  it("allows our sites, Lovable previews and localhost", () => {
    expect(resolveResetRedirect("https://realdesigns.ai/reset-password")).toBe("https://realdesigns.ai/reset-password");
    expect(resolveResetRedirect("https://www.realdesigns.ai/reset-password")).toBe(
      "https://www.realdesigns.ai/reset-password",
    );
    expect(resolveResetRedirect("https://id-preview--abc.lovable.app/reset-password")).toBe(
      "https://id-preview--abc.lovable.app/reset-password",
    );
    expect(resolveResetRedirect("http://localhost:8080/reset-password")).toBe("http://localhost:8080/reset-password");
  });

  it("rejects other origins, lookalikes and bad input", () => {
    for (const bad of [
      "https://evil.example/reset-password",
      "https://realdesigns.ai.evil.example/reset-password",
      "https://evil-lovable.app/reset-password",
      "http://realdesigns.ai/reset-password",
      "javascript:alert(1)",
      "",
      undefined,
    ]) {
      expect(resolveResetRedirect(bad)).toBe(DEFAULT_RESET_REDIRECT);
    }
  });

  it("pins the path on an allowed origin", () => {
    expect(resolveResetRedirect("https://realdesigns.ai/somewhere/else?x=1")).toBe(
      "https://realdesigns.ai/reset-password",
    );
  });
});
