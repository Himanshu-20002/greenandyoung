'use client'

import React, { useEffect, useState } from 'react'
import { AUDIT_ENTITY_TYPES } from '@/lib/interior/constants'
import { adminListAuditLogs } from '@/lib/interior/client/api'
import type { AdminAuditLogDto } from '@/lib/interior/client/types'

export default function AdminInteriorAuditLogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogDto[]>([])
  const [entityType, setEntityType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    adminListAuditLogs({ entityType: entityType || undefined, limit: 100 })
      .then((res) => setLogs(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load audit logs.'))
      .finally(() => setLoading(false))
  }, [entityType])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">GOVERNANCE</p>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Append-Only Audit Logs
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Super Admin read-only history of administrative mutations.
          </p>
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
        >
          <option value="">All Entity Types</option>
          {AUDIT_ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading audit logs…</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No audit log entries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Actor Role</th>
                  <th className="px-4 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-foreground">{log.action}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {log.entityType}{' '}
                      <span className="font-mono text-[10px]">({log.entityId.slice(-6)})</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[10px] text-accent">{log.actorRole}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                      {JSON.stringify(log.metadata)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
