/**
 * One-day re-engagement (server-only, deliberately unscheduled).
 *
 * Nothing calls this module automatically. Sending requires an explicit
 * RD_REENGAGEMENT_ENABLED=on, a valid RD_REENGAGEMENT_START_AT cutoff, and
 * dryRun === false. The cutoff is also applied to the database read so
 * profiles created before it are never loaded as candidates.
 */
import type { SendEmailResult } from "./resend.server";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export type ReengagementEnvironment = Record<string, string | undefined>;

export type ReengagementProfile = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  marketing_opt_in: boolean | null;
  created_at: string;
};

export type ReengagementCandidate = ReengagementProfile & { email: string };

export type ReengagementReadWindow = {
  startAt: Date;
  now: Date;
};

export type ReengagementSendInput = {
  to: string;
  name?: string | undefined;
  idempotencyKey: string;
};

export type ReengagementDeps = {
  env?: ReengagementEnvironment;
  readProfiles?: (window: ReengagementReadWindow) => Promise<ReengagementProfile[]>;
  send?: (input: ReengagementSendInput) => Promise<SendEmailResult>;
  now?: () => Date;
};

export type ReengagementRunResult =
  | { ran: false; reason: "disabled"; sent: 0 }
  | {
      ran: true;
      dryRun: boolean;
      candidates: number;
      sent: number;
      skipped: number;
      failed: number;
    };

export function reengagementEnabled(env: ReengagementEnvironment = process.env): boolean {
  return env["RD_REENGAGEMENT_ENABLED"] === "on";
}

export function reengagementStartAt(env: ReengagementEnvironment = process.env): Date | null {
  const raw = env["RD_REENGAGEMENT_START_AT"]?.trim();
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

/** Pure eligibility filter; a missing cutoff always produces an empty list. */
export function selectReengagementCandidates(
  rows: ReengagementProfile[],
  now: Date,
  startAt: Date | null,
): ReengagementCandidate[] {
  if (!startAt) return [];
  const nowMs = now.getTime();
  const startMs = startAt.getTime();
  if (!Number.isFinite(nowMs) || !Number.isFinite(startMs)) return [];

  return rows.filter((row): row is ReengagementCandidate => {
    if (!row.user_id.trim() || row.marketing_opt_in !== true || !row.email?.trim()) return false;
    const createdMs = Date.parse(row.created_at);
    if (!Number.isFinite(createdMs) || createdMs < startMs) return false;
    const ageMs = nowMs - createdMs;
    return ageMs >= ONE_DAY_MS && ageMs <= 2 * ONE_DAY_MS;
  });
}

async function readProfilesFromDatabase(window: ReengagementReadWindow): Promise<ReengagementProfile[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const oldest = new Date(window.now.getTime() - 2 * ONE_DAY_MS).toISOString();
  const newest = new Date(window.now.getTime() - ONE_DAY_MS).toISOString();
  const { data, error } = await supabaseAdmin
    .from("signup_profiles")
    .select("user_id, email, full_name, marketing_opt_in, created_at")
    .gte("created_at", window.startAt.toISOString())
    .gte("created_at", oldest)
    .lte("created_at", newest)
    .eq("marketing_opt_in", true);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    user_id: row.user_id,
    email: row.email,
    full_name: row.full_name,
    marketing_opt_in: row.marketing_opt_in,
    created_at: row.created_at,
  }));
}

async function sendWithResend(input: ReengagementSendInput): Promise<SendEmailResult> {
  const { sendOneDayReengagementEmail } = await import("./resend.server");
  return sendOneDayReengagementEmail(input);
}

/**
 * Manual entry point only. It is safe by default: both the enable flag and a
 * start cutoff are required, and omitting dryRun keeps the run in dry-run mode.
 */
export async function runOneDayReengagement(
  input: { dryRun?: boolean },
  deps: ReengagementDeps = {},
): Promise<ReengagementRunResult> {
  const env = deps.env ?? process.env;
  const startAt = reengagementStartAt(env);
  if (!reengagementEnabled(env) || !startAt) {
    return { ran: false, reason: "disabled", sent: 0 };
  }

  const now = deps.now?.() ?? new Date();
  const readProfiles = deps.readProfiles ?? readProfilesFromDatabase;
  const rows = await readProfiles({ startAt, now });
  const candidates = selectReengagementCandidates(rows, now, startAt);
  const dryRun = input.dryRun !== false;
  if (dryRun) {
    return { ran: true, dryRun: true, candidates: candidates.length, sent: 0, skipped: 0, failed: 0 };
  }

  const send = deps.send ?? sendWithResend;
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  // Sequential sends stay well inside the server runtime's outbound limit.
  for (const candidate of candidates) {
    try {
      const result = await send({
        to: candidate.email.trim(),
        name: candidate.full_name ?? undefined,
        idempotencyKey: `reengagement-1d/${candidate.user_id}`,
      });
      if (result.ok) sent += 1;
      else if (result.skipped) skipped += 1;
      else failed += 1;
    } catch {
      failed += 1;
      console.error("[email] One-day re-engagement send failed");
    }
  }

  return { ran: true, dryRun: false, candidates: candidates.length, sent, skipped, failed };
}
