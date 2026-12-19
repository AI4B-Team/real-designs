import { z } from "zod";

export const presentationTokenSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{16,64}$/i),
});

export const presentationRespondSchema = presentationTokenSchema.extend({
  decision: z.enum(["approved", "changes"]),
  note: z.string().trim().max(1000).optional(),
  excluded: z.array(z.string().uuid()).max(200).optional(),
  line_notes: z.record(z.string().uuid(), z.string().trim().max(400)).optional(),
});

export const presentationCreateSchema = z.object({
  version_id: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  client_name: z.string().trim().max(120).optional(),
  client_email: z.string().trim().email().max(160).optional().or(z.literal("")),
  brand_name: z.string().trim().max(80).optional(),
  brand_accent: z
    .string()
    .trim()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  brand_preset_id: z.string().uuid().nullable().optional(),
});

export const presentationIdSchema = z.object({ id: z.string().uuid() });
