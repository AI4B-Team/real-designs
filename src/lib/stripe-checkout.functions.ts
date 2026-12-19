import { createServerFn } from "@tanstack/react-start";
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
    const { createStripeTestCheckoutSession } = await import("@/lib/stripe-checkout.server");
    const safeOrigin = data.origin || SITE_URL;
    return createStripeTestCheckoutSession(
      {
        sku: data.sku,
        billing: data.billing,
        includeOrderBump: data.includeOrderBump,
        ...(data.email ? { email: data.email } : {}),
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
