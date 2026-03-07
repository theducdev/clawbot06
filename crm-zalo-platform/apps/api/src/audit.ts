import { db } from './db.js';
import type { AuthedRequest } from './auth.js';

export interface AuditEvent {
  id: string;
  actorUserId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  payload?: unknown;
  createdAt: string;
}

export const auditEvents: AuditEvent[] = [];

export async function writeAudit(event: AuditEvent): Promise<void> {
  if (!db) {
    auditEvents.push(event);
    if (auditEvents.length > 1000) auditEvents.shift();
    return;
  }

  await db.query(
    'INSERT INTO audit_logs(id, actor_user_id, action, entity_type, entity_id, payload_json, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [event.id, event.actorUserId ?? null, event.action, event.entityType, event.entityId ?? null, JSON.stringify(event.payload ?? null), event.createdAt],
  );
}

export async function listAudits(limit = 100): Promise<AuditEvent[]> {
  if (!db) return auditEvents.slice(-limit).reverse();
  const rs = await db.query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1', [limit]);
  return rs.rows.map((r) => ({ id: r.id, actorUserId: r.actor_user_id || undefined, action: r.action, entityType: r.entity_type, entityId: r.entity_id || undefined, payload: r.payload_json, createdAt: r.created_at.toISOString() }));
}

export async function auditFromRequest(req: AuthedRequest, action: string, entityType: string, entityId?: string, payload?: unknown) {
  await writeAudit({
    id: `au-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actorUserId: req.user?.sub,
    action,
    entityType,
    entityId,
    payload,
    createdAt: new Date().toISOString(),
  });
}
