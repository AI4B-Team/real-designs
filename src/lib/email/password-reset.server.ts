/**
 * Forgot Password delivery (server-only).
 *
 * With Resend configured, the reset link is generated here and sent in the
 * branded template; otherwise (or when the branded send fails) the built-in
 * reset email is sent exactly as before. The caller always gets the same
 * generic answer so the response never reveals whether an account exists.
 * The reset link and API keys are never returned or logged.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isEmailConfigured, sendPasswordResetEmail, type SendEmailResult } from "./resend.server";

export const DEFAULT_RESET_REDIRECT = "https://realdesigns.ai/reset-password";
export const RATE_LIMIT_MESSAGE = "Too many requests. Please try again in a few minutes.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCTION_ORIGINS = new Set(["https://realdesigns.ai", "https://www.realdesigns.ai"]);

type ProviderError = { status?: number | undefined; code?: string | undefined; message?: string } | null;

export type PasswordResetDeps = {
  isEmailConfigured: () => boolean;
  /** Sends the built-in reset email. */
  resetPasswordForEmail: (email: string, options: { redirectTo: string }) => Promise<{ error: ProviderError }>;
  /** Creates a recovery link without sending anything. */
  generateLink: (email: string, redirectTo: string) => Promise<{ actionLink: string | null; error: ProviderError }>;
  sendBrandedEmail: (input: { to: string; resetUrl: string }) => Promise<SendEmailResult>;
};

export type PasswordResetResult = { ok: true } | { ok: false; error: string };

const defaultDeps: PasswordResetDeps = {
  isEmailConfigured,
  resetPasswordForEmail: async (email, options) => {
    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(email, options);
    return { error };
  },
  generateLink: async (email, redirectTo) => {
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });
    return { actionLink: data?.properties?.action_link ?? null, error };
  },
  sendBrandedEmail: (input) => sendPasswordResetEmail(input),
};

/** Only our own sites, Lovable previews and localhost may receive a reset link. */
export function resolveResetRedirect(redirectTo: string | null | undefined): string {
  let url: URL;
  try {
    url = new URL(String(redirectTo ?? ""));
  } catch {
    return DEFAULT_RESET_REDIRECT;
  }
  const host = url.hostname.toLowerCase();
  const isLocal = host === "localhost" || host === "127.0.0.1";
  const isLovable =
    url.protocol === "https:" &&
    (host.endsWith(".lovable.app") || host.endsWith(".lovableproject.com") || host.endsWith(".lovable.dev"));
  const allowed =
    PRODUCTION_ORIGINS.has(url.origin) ||
    isLovable ||
    (isLocal && (url.protocol === "http:" || url.protocol === "https:"));
  // The path is pinned so an allowed origin can never be used as an open redirect.
  return allowed ? `${url.origin}/reset-password` : DEFAULT_RESET_REDIRECT;
}

function isRateLimited(error: ProviderError): boolean {
  if (!error) return false;
  return error.status === 429 || /rate_limit/i.test(error.code ?? "");
}

export async function requestPasswordResetEmail(
  input: { email: string; redirectTo?: string | null | undefined },
  deps: PasswordResetDeps = defaultDeps,
): Promise<PasswordResetResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!email || email.length > 320 || !EMAIL_RE.test(email)) return { ok: true };
  const redirectTo = resolveResetRedirect(input.redirectTo);

  const sendBuiltIn = async (): Promise<PasswordResetResult> => {
    const { error } = await deps.resetPasswordForEmail(email, { redirectTo });
    if (isRateLimited(error)) return { ok: false, error: RATE_LIMIT_MESSAGE };
    if (error) console.error(`[password-reset] built-in reset email failed [${error.status ?? "?"}]`);
    return { ok: true };
  };

  try {
    if (!deps.isEmailConfigured()) return await sendBuiltIn();

    const link = await deps.generateLink(email, redirectTo);
    if (isRateLimited(link.error)) return { ok: false, error: RATE_LIMIT_MESSAGE };
    // No link (unknown account, for example): send nothing, answer the same.
    if (link.error || !link.actionLink) return { ok: true };

    const sent = await deps.sendBrandedEmail({ to: email, resetUrl: link.actionLink });
    if (sent.ok) return { ok: true };
    console.error("[password-reset] branded email not sent; using the built-in reset email");
    return await sendBuiltIn();
  } catch {
    console.error("[password-reset] request failed");
    return { ok: true };
  }
}
