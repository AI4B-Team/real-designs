/**
 * AI job persistence and stuck-job sweeping. Server-only.
 */

import { redactText } from "./redact";
import { canTransition, expectedMsFor, isStuck, type JobState } from "./jobs";

export interface JobRow {
  id: string;
  workspace_id: string;
  kind: string;
  state: JobState;
  correlation_id: string;
  started_at: string;
  expected_ms: number;
  provider: string | null;
  code: string | null;
}

export async function startJob(input: {
  workspaceId: string;
  kind: string;
  correlationId: string;
  provider?: string;
  idempotencyKey?: string;
}): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("ops_jobs")
    .insert({
      workspace_id: input.workspaceId,
      kind: input.kind,
      state: "queued",
      correlation_id: input.correlationId,
      expected_ms: expectedMsFor(input.kind),
      provider: input.provider ?? null,
      idempotency_key: input.idempotencyKey ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Could not record job: ${error.code ?? "insert_failed"}`);
  return String(data.id);
}

export async function setJobState(
  jobId: string,
  next: JobState,
  opts: { code?: string; note?: string } = {},
): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("ops_jobs")
    .select("state")
    .eq("id", jobId)
    .maybeSingle();
  const current = (data?.state as JobState | undefined) ?? "queued";
  if (!canTransition(current, next)) return false;
  /* Guarded on the state just read, so two callers racing for the same
     transition cannot both win it. */
  const { data: moved } = await supabaseAdmin
    .from("ops_jobs")
    .update({
      state: next,
      code: opts.code ?? null,
      note: opts.note ? redactText(opts.note).slice(0, 300) : null,
      ...(next === "running" ? { started_at: new Date().toISOString() } : {}),
      ...(next !== "running" ? { finished_at: new Date().toISOString() } : {}),
    })
    .eq("id", jobId)
    .eq("state", current)
    .select("id")
    .maybeSingle();
  return Boolean(moved);
}

/**
 * Settle jobs that ran past twice their expected duration. Safe to run
 * repeatedly: transitions are guarded, and a refund is only issued by the
 * sweep that wins the transition, against a record still marked "charged".
 *
 *  - Work that actually finished (idempotency record "done") is reconciled to
 *    "completed" and never refunded.
 *  - Anything else is timed out, refunded and its key released for a retry.
 */
export async function sweepStuckJobs(now = Date.now()): Promise<JobRow[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("ops_jobs")
    .select(
      "id, workspace_id, kind, state, correlation_id, started_at, expected_ms, provider, code",
    )
    .in("state", ["queued", "running"])
    .limit(200);
  const rows = (data ?? []) as unknown as JobRow[];
  const stuck = rows.filter((r) =>
    isStuck(
      {
        kind: r.kind,
        state: r.state,
        startedAt: new Date(r.started_at).getTime(),
        expectedMs: r.expected_ms,
      },
      now,
    ),
  );
  for (const row of stuck) {
    const { data: idemData } = await supabaseAdmin
      .from("ops_idempotency")
      .select("key, state, credit_state, charged, user_id")
      .eq("job_id", row.id)
      .maybeSingle();
    const idem = idemData as {
      key: string;
      state: string;
      credit_state: string | null;
      charged: number | null;
      user_id: string | null;
    } | null;

    if (idem?.state === "done") {
      /* The work finished but the job row never caught up. "queued" cannot go
         straight to "completed", so step through "running" first. */
      if (row.state === "queued") await setJobState(row.id, "running");
      await setJobState(row.id, "completed", { note: "Reconciled completed job" });
      continue;
    }

    const timedOut = await setJobState(row.id, "timed_out", {
      code: "timeout",
      note: "Timed out by stuck-job sweeper",
    });
    /* Another sweep (or the job itself) settled it first: nothing to refund. */
    if (!timedOut || !idem) continue;

    const userId = idem.user_id || row.workspace_id;
    if (idem.credit_state === "charged" && userId) {
      const charged = idem.charged ?? 0;
      const next = charged > 0 ? "refunded" : "released";
      const { claimRefund, release } = await import("./idempotency.server");
      const { reportError } = await import("@/lib/errors/report");

      /* Take the refund atomically before issuing it. If the render itself
         failed at the same moment and already took it, do nothing here. */
      let won = false;
      try {
        won = await claimRefund(idem.key, next, row.id);
      } catch (claimErr) {
        reportError(claimErr, {
          operation: "jobs.sweepRefundClaim",
          category: "credits",
          severity: "critical",
          code: "credit_refund_failed",
          context: { jobId: row.id, key: idem.key, userId, charged },
        });
        continue;
      }
      if (!won) continue;

      let creditState: string = next;
      try {
        const { refund } = await import("@/lib/credits.server");
        await refund(userId, charged, `${row.kind} timed out [${row.id}]`);
      } catch (refundErr) {
        creditState = "disputed";
        reportError(refundErr, {
          operation: "jobs.sweepRefund",
          category: "credits",
          severity: "critical",
          code: "credit_refund_failed",
          context: { jobId: row.id, key: idem.key, userId, charged },
        });
      }
      await supabaseAdmin
        .from("ops_idempotency")
        .update({ state: "failed", credit_state: creditState })
        .eq("key", idem.key);
      /* A disputed refund keeps its record so a human can find and settle it. */
      if (creditState !== "disputed") await release(idem.key);
    }
  }
  return stuck;
}
