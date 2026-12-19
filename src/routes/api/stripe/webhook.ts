import { createFileRoute } from "@tanstack/react-router";

import {
  fulfillStripeWebhookEvent,
  verifyStripeWebhookSignature,
  type StripeCheckoutCompletedEvent,
} from "@/lib/stripe-checkout.server";
import { sendCheckoutReceipt, wasStripeSessionFulfilled } from "@/lib/stripe-receipt.server";

/**
 * Automated Stripe Test-mode webhook receiver.
 *
 * Verifies Stripe-Signature (HMAC-SHA256) when STRIPE_WEBHOOK_SECRET is set,
 * then automatically credits user accounts on checkout.session.completed so
 * fulfillment runs with zero human service work.
 */
export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const sigHeader = request.headers.get("stripe-signature");
        const webhookSecret = (process.env["STRIPE_WEBHOOK_SECRET"] ?? "").trim();

        if (!webhookSecret) {
          return Response.json(
            { ok: false, error: "STRIPE_WEBHOOK_SECRET is not configured." },
            { status: 503 },
          );
        }

        const valid = verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
        if (!valid) {
          return Response.json(
            { ok: false, error: "Invalid Stripe webhook signature." },
            { status: 400 },
          );
        }

        let event: StripeCheckoutCompletedEvent;
        try {
          event = JSON.parse(rawBody) as StripeCheckoutCompletedEvent;
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
        }

        try {
          // Looked up before fulfillment writes its ledger row, so a webhook
          // retry for an already fulfilled session does not email again.
          const alreadyFulfilled = await wasStripeSessionFulfilled(event);
          const result = await fulfillStripeWebhookEvent(event);
          // Best-effort: never throws, so email can never fail the webhook.
          if (result.handled) await sendCheckoutReceipt(event, { alreadyFulfilled });
          return Response.json({ ok: true, ...result }, { status: 200 });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Fulfillment error";
          return Response.json({ ok: false, error: message }, { status: 500 });
        }
      },
    },
  },
});
