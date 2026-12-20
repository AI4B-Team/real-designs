import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { SITE_URL } from "@/lib/site";

const CheckoutInput = z.object({
  sku: z.enum(["starter", "pro", "studio", "bundle_250", "bundle_750", "bundle_2000"]),
  billing: z.enum(["mo", "yr"]).default("yr"),
  includeOrderBump: z.boolean().default(false),
  email: z.string().email().optional().or(z.literal("")),
  origin: z.string().url().optional(),
});

const UpsellInput = z.object({
  parentSessionId: z.string().min(1),
  sku: z.enum(["starter", "pro", "studio", "bundle_250", "bundle_750", "bundle_2000"]),
  billing: z.enum(["mo", "yr"]).default("yr"),
  includeOrderBump: z.boolean().default(false),
  email: z.string().email().optional().or(z.literal("")),
  origin: z.string().url().optional(),
});

export const createCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => CheckoutInput.parse(input))
  .handler(async ({ data }) => {
    const { createStripeTestCheckoutSession, userIdFromAuthHeader } = await import(
      "@/lib/stripe-checkout.server"
    );
    const safeOrigin = data.origin || SITE_URL;
    /* A signed-in buyer is named on the session, so the purchase lands on
       their account. The id comes from their verified sign-in, never from the
       request body. Guests can still check out. */
    const userId = await userIdFromAuthHeader(getRequest()?.headers.get("authorization") ?? null);
    return createStripeTestCheckoutSession(
      {
        sku: data.sku,
        billing: data.billing,
        includeOrderBump: data.includeOrderBump,
        ...(data.email ? { email: data.email } : {}),
        ...(userId ? { userId } : {}),
      },
      safeOrigin,
    );
  });

export const createUpsellCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => UpsellInput.parse(input))
  .handler(async ({ data }) => {
    const { createStripeTestUpsellSession } = await import("@/lib/stripe-checkout.server");
    const safeOrigin = data.origin || SITE_URL;
    return createStripeTestUpsellSession(
      {
        parentSessionId: data.parentSessionId,
        sku: data.sku,
        billing: data.billing,
        includeOrderBump: data.includeOrderBump,
        ...(data.email ? { email: data.email } : {}),
      },
      safeOrigin,
    );
  });

const VerifyInput = z.object({ sessionId: z.string().max(200) });

/**
 * Gate for the order confirmation pages. Never throws for a visitor who simply
 * has no right to see them: it answers { valid: false } and the page redirects.
 */
export const verifyCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => VerifyInput.parse(input))
  .handler(async ({ data }): Promise<{ valid: boolean }> => {
    const { userIdFromAuthHeader, verifyPaidCheckoutSession } = await import(
      "@/lib/stripe-checkout.server"
    );
    const userId = await userIdFromAuthHeader(getRequest()?.headers.get("authorization") ?? null);
    return { valid: await verifyPaidCheckoutSession(data.sessionId, userId) };
  });
