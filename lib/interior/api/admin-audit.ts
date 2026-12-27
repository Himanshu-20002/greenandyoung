import type { AuthenticatedAdmin } from '@/lib/admin-auth'
import type { AuditEntityType } from '@/lib/interior/constants'
import { appendAuditLog } from '@/lib/interior/repositories/audit-logs'

const OBJECT_ID_RE = /^[a-f\d]{24}$/i

/**
 * Records an append-only audit log entry for administrative mutations.
 * Secrets, tokens, cookies, and passwords are automatically stripped by `appendAuditLog`.
 */
export async function recordAdminAudit(
  admin: AuthenticatedAdmin,
  params: {
    action: string
    entityType: AuditEntityType
    entityId: string
    metadata?: Record<string, unknown>
  }
): Promise<void> {
  if (!OBJECT_ID_RE.test(admin.userId)) {
    console.warn('[interior-audit] Skipping audit write: non-ObjectId actorUserId.')
    return
  }

  try {
    await appendAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata ?? {},
    })
  } catch (error) {
    console.error('[interior-audit] Failed to persist audit log:', error)
  }
}
