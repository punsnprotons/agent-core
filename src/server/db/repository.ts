import { getRuntimePool } from "./postgres";
import type { AgentRunResult, Channel } from "../agents/types";

export type ApprovalRecord = {
  id: string;
  type: string;
  status: "pending" | "approved" | "rejected";
  title: string;
  payload: unknown;
  created_at: string;
};

export async function recordMessage(params: {
  conversationId: string;
  channel: Channel;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await getRuntimePool().query(
    `insert into messages (conversation_id, channel, role, content, metadata)
     values ($1, $2, $3, $4, $5)`,
    [params.conversationId, params.channel, params.role, params.content, params.metadata ?? {}]
  );
}

export async function recordAgentResult(conversationId: string, result: AgentRunResult, channel: Channel = "web"): Promise<void> {
  await recordMessage({
    conversationId,
    channel,
    role: "assistant",
    content: result.reply,
    metadata: { trace: result.trace, safety: result.safety }
  });

  for (const action of result.actions.filter((item) => item.requiresApproval)) {
    await createApproval({
      type: action.type,
      title: action.title,
      payload: action
    });
  }

  if (result.memory.saved) {
    await getRuntimePool().query(
      `insert into memories (kind, content, source, status) values ('explicit', $1, 'agent', 'active')`,
      [result.memory.saved]
    );
  }

  if (result.memory.proposal) {
    await createApproval({
      type: "memory_proposal",
      title: "Proposed memory",
      payload: { content: result.memory.proposal }
    });
    await getRuntimePool().query(
      `insert into memory_proposals (content, reason, status) values ($1, $2, 'pending')`,
      [result.memory.proposal, "Inferred from conversation"]
    );
  }
}

export async function createApproval(params: { type: string; title: string; payload: unknown }): Promise<string> {
  const result = await getRuntimePool().query<{ id: string }>(
    `insert into approvals (type, title, payload, status) values ($1, $2, $3, 'pending') returning id`,
    [params.type, params.title, params.payload]
  );
  return result.rows[0].id;
}

export async function listApprovals(): Promise<ApprovalRecord[]> {
  const result = await getRuntimePool().query<ApprovalRecord>(
    `select id, type, status, title, payload, created_at
     from approvals
     where status = 'pending'
     order by created_at asc`
  );
  return result.rows;
}

export async function setApprovalStatus(id: string, status: "approved" | "rejected"): Promise<void> {
  await getRuntimePool().query(`update approvals set status = $2, updated_at = now() where id = $1`, [id, status]);
}

export async function listMemories(): Promise<Array<{ id: string; kind: string; content: string; created_at: string }>> {
  const result = await getRuntimePool().query(
    `select id, kind, content, created_at from memories where status = 'active' order by created_at desc`
  );
  return result.rows;
}

export async function exportMemories(): Promise<Array<{ id: string; kind: string; content: string; created_at: string; metadata: unknown }>> {
  const result = await getRuntimePool().query(
    `select id, kind, content, created_at, metadata from memories where status = 'active' order by created_at desc`
  );
  return result.rows;
}

export async function deleteMemory(id: string): Promise<void> {
  await getRuntimePool().query(`update memories set status = 'deleted', updated_at = now() where id = $1`, [id]);
}

export async function listTasks(): Promise<Array<{ id: string; title: string; status: string; due_at: string | null }>> {
  const result = await getRuntimePool().query(
    `select id, title, status, due_at from tasks order by created_at desc limit 100`
  );
  return result.rows;
}

export async function listSchedules(): Promise<Array<{ id: string; title: string; cadence: string; timezone: string; status: string }>> {
  const result = await getRuntimePool().query(
    `select id, title, cadence, timezone, status from schedules order by created_at desc limit 100`
  );
  return result.rows;
}

export async function listAuditEvents(): Promise<Array<{ id: string; event: string; metadata: unknown; created_at: string }>> {
  const result = await getRuntimePool().query(
    `select id, event, metadata, created_at from audit_events order by created_at desc limit 100`
  );
  return result.rows;
}

export async function consumeRateLimit(params: {
  subject: string;
  bucket: string;
  limit: number;
  windowSeconds: number;
}): Promise<boolean> {
  const result = await getRuntimePool().query<{ count: number }>(
    `insert into rate_limits (subject, bucket, count, reset_at)
     values ($1, $2, 1, now() + ($3 || ' seconds')::interval)
     on conflict (subject, bucket) do update
       set count = case
         when rate_limits.reset_at < now() then 1
         else rate_limits.count + 1
       end,
       reset_at = case
         when rate_limits.reset_at < now() then now() + ($3 || ' seconds')::interval
         else rate_limits.reset_at
       end
     returning count`,
    [params.subject, params.bucket, params.windowSeconds]
  );
  return result.rows[0].count <= params.limit;
}

export async function markWebhookUpdate(updateId: number): Promise<boolean> {
  const result = await getRuntimePool().query(
    `insert into processed_webhook_updates (source, external_id)
     values ('telegram', $1)
     on conflict (source, external_id) do nothing
     returning id`,
    [String(updateId)]
  );
  return result.rowCount === 1;
}

export async function audit(event: string, metadata: Record<string, unknown> = {}): Promise<void> {
  await getRuntimePool().query(`insert into audit_events (event, metadata) values ($1, $2)`, [
    event,
    redact(metadata)
  ]);
}

function redact(value: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(value, (key, inner) => {
      if (/token|secret|password|key/i.test(key)) return "[redacted]";
      return inner;
    })
  ) as Record<string, unknown>;
}
