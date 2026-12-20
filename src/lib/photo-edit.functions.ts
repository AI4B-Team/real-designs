import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Property photo AI edits.
 *
 * Two families, kept apart on purpose:
 *  - Property AI  → improves the real photograph (Enhanced / Digitally Altered)
 *  - Design AI    → materially changes or stages the property (Virtually Staged,
 *                   AI-Generated Concept, Proposed Design)
 *
 * The caller passes the operation key; the classification returned here is what
 * the client writes onto the saved version, so an altered image can never be
 * filed as an unmodified original.
 */

export const PROPERTY_OPS = {
  auto_enhance: "Auto Enhance",
  window_balance: "Window Balance",
  hdr_merge: "HDR Merge",
  sky: "Sky Enhancement",
  lawn: "Lawn Enhancement",
  dusk: "Day To Dusk",
  object_removal: "Object Removal",
  declutter: "Declutter",
  privacy_blur: "Privacy Blur",
  reflection: "Remove Camera Reflection",
  tv_off: "Turn Off TV",
  fireplace: "Add Fire To Fireplace",
  perspective: "Perspective Correction",
  white_balance: "White-Balance Correction",
  lens: "Lens Correction",
  noise: "Noise Reduction",
  sharpen: "Sharpening",
  enhance_quality: "Enhance Photo Quality",
  change_season: "Changing Seasons",
  rain_to_shine: "Rain To Shine",
  add_pool_water: "Add Water To Empty Pool",
  pool_enhance: "Pool Water Enhancement",
  lawn_replace: "Lawn Replacement",
  night_to_day: "Night To Day",
} as const;

export const DESIGN_OPS = {
  stage: "Virtual Stage",
  redesign: "Redesign",
  empty_room: "Empty Room",
  replace_furniture: "Replace Furniture",
  exterior: "Exterior Design",
  landscape: "Garden Design",
  renovation: "Renovation Visualization",
} as const;

const DESIGN_CLASS: Record<string, string> = {
  stage: "Virtually Staged",
  redesign: "Proposed Design",
  empty_room: "Digitally Altered",
  replace_furniture: "Virtually Staged",
  exterior: "Proposed Design",
  landscape: "Proposed Design",
  renovation: "Renovation Visualization",
};

const HEAVY_PROPERTY_OPS = new Set([
  "object_removal",
  "declutter",
  "dusk",
  "fireplace",
  "tv_off",
  "change_season",
  "rain_to_shine",
  "add_pool_water",
  "pool_enhance",
  "lawn_replace",
  "night_to_day",
]);

/**
 * Property operations that need their own brief. The generic property prompt
 * forbids touching landscaping, weather or light, which is exactly what these
 * are asked to change. Each one still keeps the camera and the home itself.
 */
const PROPERTY_OP_KEEP =
  "Keep the camera position, focal length, framing and the home's architecture exactly as shot. The result must read as photorealistic real estate photography.";

const PROPERTY_OP_PROMPTS: Record<string, string> = {
  enhance_quality:
    "Perform a true AI photo quality enhancement and upscale: remove noise, grain, blur and compression artifacts; sharpen fine architectural and interior details naturally; balance exposure, dynamic range, white balance and clarity for a crisp high-resolution result. Do not add or remove any object.",
  change_season:
    "Transform this exterior property photograph into the requested season. Spring: flowering blooms and fresh green budding foliage. Summer: lush green landscaping and bright warm sun. Autumn: rich amber, gold and crimson fall foliage with natural fallen leaves. Winter: realistic snow covering the ground, roof and tree branches with crisp winter light. Preserve the exact home architecture, siding, windows, doors and framing.",
  rain_to_shine:
    "Convert this rainy, wet, overcast or stormy exterior property photograph into bright, sunny, clear-sky midday daylight with dry driveways, roofs and pavement, a blue sky with soft clouds, and natural sunlight and shadows.",
  add_pool_water:
    "Fill the empty, drained or dry swimming pool with realistic, sparkling, crystal-clear turquoise-blue water up to the natural waterline, with subtle ripples, sunlight caustics and natural reflections. Preserve the pool shape, coping, deck and surroundings.",
  pool_enhance:
    "Transform green, murky, cloudy, algae-filled or dull swimming pool water into clean, crystal-clear resort-blue water with natural clarity and reflections. Preserve the pool shape, coping, deck and house.",
  lawn_replace:
    "Completely replace dead, brown, patchy, bare-dirt or weed-filled lawns and yards with lush, thick, healthy, evenly manicured green grass that matches the natural light, shadows and hardscape edges.",
  night_to_day:
    "Convert this dark nighttime, dusk or evening exterior photograph into bright, natural midday daylight with a clear blue sky, natural sunlight, realistic daytime shadows and naturally balanced exterior and window lighting. Preserve the exact architecture and landscaping.",
};

function propertyOpPrompt(d: { op: string; room: string; instruction?: string | null | undefined }): string | null {
  const brief = PROPERTY_OP_PROMPTS[d.op];
  if (!brief) return null;
  const head = `You are editing a real estate photograph of a ${d.room}. ${PROPERTY_OP_KEEP} Output one image at the same aspect ratio.`;
  if (d.op === "change_season") {
    const season = d.instruction
      ? ` Requested season: ${d.instruction}`
      : " No season was specified, so use Summer.";
    return `${head} ${brief}${season}`;
  }
  const extra = d.instruction ? ` Additional instruction from the user: ${d.instruction}.` : "";
  return `${head} ${brief}${extra}`;
}

const Input = z.object({
  family: z.enum(["property", "design"]),
  op: z.string().min(2).max(40),
  image: z.string().min(16),
  room: z.string().max(60).default("Living Room"),
  direction: z.string().max(60).default("Warm Minimal"),
  instruction: z.string().max(600).nullable().optional(),
  /* Stable identity of one user click; reused by retries of that click. */
  request_id: z.string().max(80).nullable().optional(),
});

function prompt(d: z.infer<typeof Input>, label: string): string {
  const base = `You are editing a real estate photograph of a ${d.room}. Keep the camera position, focal length and framing exactly as shot. Output one photorealistic image at the same aspect ratio.`;
  const extra = d.instruction ? ` Additional instruction from the user: ${d.instruction}.` : "";
  if (d.family === "property") {
    const dedicated = propertyOpPrompt(d);
    if (dedicated) return dedicated;
    return `${base} Apply this correction only: ${label}. Do not add, remove, restyle or replace furniture, fixtures, finishes, structure or landscaping. Do not change what the property actually is — this must remain a truthful photograph of the space.${extra}`;
  }
  return `${base} Produce a ${label} visualization in a ${d.direction} direction. Preserve the room architecture, window and door positions, ceiling height and permanent structure. It is acceptable to change furnishings, décor, finishes or landscaping as required by the requested visualization.${extra}`;
}

export const runPhotoEdit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured.");

    const label =
      data.family === "property"
        ? (PROPERTY_OPS as Record<string, string>)[data.op]
        : (DESIGN_OPS as Record<string, string>)[data.op];
    if (!label) throw new Error("That edit is not available.");

    const { callImageModel } = await import("@/lib/room-tools.server");
    const { runGeneration } = await import("@/lib/generation-run.server");
    const { imageIdentity } = await import("@/lib/generation-identity");

    return runGeneration(
      {
        userId: context.userId,
        action: "design",
        kind: "photo.edit",
        note: label,
        requestId: data.request_id ?? null,
        parts: [imageIdentity(data.image), data.family, data.op, prompt(data, label)],
      },
      async (job) => {
        const image = await callImageModel(prompt(data, label), data.image, apiKey);
        const modification_class =
          data.family === "design"
            ? (DESIGN_CLASS[data.op] ?? "Proposed Design")
            : HEAVY_PROPERTY_OPS.has(data.op)
              ? "Digitally Altered"
              : "Enhanced";
        return {
          image,
          label,
          family: data.family,
          modification_class,
          balance: job.balance,
          remainingToday: job.remainingToday,
        };
      },
    );
  });

/**
 * Natural-language editor. Interprets a free-text request into the concrete
 * operations we support so the user can review them before anything is charged.
 * No image is generated here and no credit is spent.
 */
export const interpretPhotoRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ request: z.string().min(3).max(600) }).parse(input),
  )
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured.");

    const catalog = [
      ...Object.entries(PROPERTY_OPS).map(([k, v]) => `property:${k} = ${v}`),
      ...Object.entries(DESIGN_OPS).map(([k, v]) => `design:${k} = ${v}`),
    ].join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `Map a real estate photo editing request onto this catalog:\n${catalog}\nReturn JSON only: {"steps":[{"family":"property|design","op":"key","label":"short human label"}],"summary":"one sentence","material":true|false}. "material" is true when any step would materially change, stage or redesign the property. Never invent operations outside the catalog. Return at most 3 steps.`,
          },
          { role: "user", content: data.request },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (res.status === 429) throw new Error("Rate limit reached, try again in a moment.");
    if (!res.ok) throw new Error(`Could not read that request (${res.status}).`);
    const payload = (await res.json()) as any;
    let parsed: any = {};
    try {
      parsed = JSON.parse(payload?.choices?.[0]?.message?.content ?? "{}");
    } catch {
      parsed = {};
    }
    const steps = (Array.isArray(parsed.steps) ? parsed.steps : [])
      .filter(
        (s: any) =>
          (s?.family === "property" && (PROPERTY_OPS as Record<string, string>)[s?.op]) ||
          (s?.family === "design" && (DESIGN_OPS as Record<string, string>)[s?.op]),
      )
      .slice(0, 3)
      .map((s: any) => ({
        family: s.family as "property" | "design",
        op: String(s.op),
        label:
          s.family === "property"
            ? (PROPERTY_OPS as Record<string, string>)[s.op]!
            : (DESIGN_OPS as Record<string, string>)[s.op]!,
      }));
    return {
      steps,
      summary: typeof parsed.summary === "string" ? parsed.summary.slice(0, 240) : "",
      material: steps.some((s: any) => s.family === "design"),
    };
  });

/**
 * Vision analysis of a single photo. Free — no credit is charged. The model
 * looks at the actual pixels and reports what is wrong with the shot plus the
 * catalog operations that would fix it, so the user can approve the fixes
 * before anything is spent.
 */
export const analyzePhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        image: z.string().min(16),
        room: z.string().max(60).default("Room"),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured.");

    const catalog = [
      ...Object.entries(PROPERTY_OPS).map(([k, v]) => `property:${k} = ${v}`),
      ...Object.entries(DESIGN_OPS).map(([k, v]) => `design:${k} = ${v}`),
    ].join("\n");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a real estate photo editor reviewing one photograph before it goes on a listing. Judge only what you can actually see. Available fixes:\n${catalog}\nReturn JSON only:\n{"summary":"one sentence verdict","quality":0-100,"issues":[{"title":"short label","detail":"one sentence, plain language","severity":"high|medium|low"}],"suggestions":[{"family":"property|design","op":"catalog key","why":"one short sentence"}],"staging_worthwhile":true|false}\nAt most 5 issues and 5 suggestions, ordered by impact. Only use operation keys from the catalog. If the photo is already good, return an empty issues array and say so in the summary.`,
          },
          {
            role: "user",
            content: [
              { type: "text", text: `This is a photo of a ${data.room}. Review it.` },
              { type: "image_url", image_url: { url: data.image } },
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (res.status === 429) throw new Error("Rate limit reached, try again in a moment.");
    if (res.status === 402) throw new Error("AI credits are exhausted for this workspace.");
    if (!res.ok) throw new Error(`Could not analyze that photo (${res.status}).`);

    const payload = (await res.json()) as any;
    let parsed: any = {};
    try {
      parsed = JSON.parse(payload?.choices?.[0]?.message?.content ?? "{}");
    } catch {
      parsed = {};
    }

    const issues = (Array.isArray(parsed.issues) ? parsed.issues : [])
      .slice(0, 5)
      .map((i: any) => ({
        title: String(i?.title ?? "Issue").slice(0, 60),
        detail: String(i?.detail ?? "").slice(0, 200),
        severity: ["high", "medium", "low"].includes(i?.severity) ? i.severity : "medium",
      }));

    const suggestions = (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
      .filter(
        (s: any) =>
          (s?.family === "property" && (PROPERTY_OPS as Record<string, string>)[s?.op]) ||
          (s?.family === "design" && (DESIGN_OPS as Record<string, string>)[s?.op]),
      )
      .slice(0, 5)
      .map((s: any) => ({
        family: s.family as "property" | "design",
        op: String(s.op),
        label:
          s.family === "property"
            ? (PROPERTY_OPS as Record<string, string>)[s.op]!
            : (DESIGN_OPS as Record<string, string>)[s.op]!,
        why: String(s?.why ?? "").slice(0, 160),
      }));

    const quality = Number.isFinite(Number(parsed.quality))
      ? Math.max(0, Math.min(100, Math.round(Number(parsed.quality))))
      : Math.max(20, 100 - issues.length * 15);

    return {
      summary: typeof parsed.summary === "string" ? parsed.summary.slice(0, 240) : "",
      quality,
      issues,
      suggestions,
      staging: parsed.staging_worthwhile === true,
    };
  });
