import { createServerFn } from "@tanstack/react-start";

import { WebinarRegistration } from "./webinar";

/**
 * Public: saves one /webinar registration. The table has row-level security
 * with no policies, so only this server code (service role) can write it.
 * Nothing is read back to the caller and no email is sent.
 */
export const registerForWebinar = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => WebinarRegistration.parse(input))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("webinar_registrations").insert({
      first_name: data.first_name,
      email: data.email,
      role: data.role,
      session: data.session,
    });
    // 23505: this email is already registered. Same answer as a new seat, so
    // the form never reveals whether an address was registered before.
    if (error && error.code !== "23505") {
      console.error(`[webinar] registration not saved: ${error.message}`);
      return { ok: false };
    }
    return { ok: true };
  });
