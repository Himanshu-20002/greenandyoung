'use client'

import React, { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { PROJECT_STATUSES } from '@/lib/interior/constants'
import { adminGetProjectDetail, adminListProjects } from '@/lib/interior/client/api'
import {
  BHK_CONFIG_LABELS,
  formatPaiseToInr,
  PROPERTY_TYPE_LABELS,
} from '@/lib/interior/client/formatters'
import type {
  ClientCustomerProject,
  ProjectBundleResponse,
  QuotationRecordDto,
} from '@/lib/interior/client/types'

export default function AdminInteriorProjectsPage() {
  const [projects, setProjects] = useState<ClientCustomerProject[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<
    (ProjectBundleResponse & { quotation: QuotationRecordDto | null }) | null
  >(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(null)
    adminListProjects({ status: statusFilter || undefined, limit: 50 })
      .then((res) => setProjects(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load projects.'))
      .finally(() => setLoading(false))
  }, [statusFilter])

  const openDetail = async (id: string) => {
    setLoadingDetail(true)
    setError(null)
    try {
      setSelectedDetail(await adminGetProjectDetail(id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project details.')
    } finally {
      setLoadingDetail(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">SALES</p>
          <h1 className="font-serif text-2xl font-bold text-foreground">Customer Projects</h1>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading customer projects…</div>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No customer projects found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Active</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {projects.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono font-bold text-foreground">
                        {p.projectCode}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {BHK_CONFIG_LABELS[p.propertyDetails.bhkConfig]} ·{' '}
                        {PROPERTY_TYPE_LABELS[p.propertyDetails.propertyType]} ({p.propertyDetails.city})
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-accent/15 text-accent">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(p.lastActivityAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(p.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border hover:bg-muted text-foreground cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="xl:col-span-5 p-5 rounded-2xl border border-border bg-card space-y-4">
          <h2 className="font-serif text-base font-bold text-foreground">
            Read-Only Project Detail
          </h2>
          {loadingDetail ? (
            <p className="text-xs text-muted-foreground">Loading project snapshot…</p>
          ) : !selectedDetail ? (
            <p className="text-xs text-muted-foreground">
              Select a project on the left to inspect its rooms, selections, and indicative
              estimate.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-background border border-border space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Project Code</span>
                  <strong className="font-mono">{selectedDetail.project.projectCode}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Carpet Area</span>
                  <span>{selectedDetail.project.propertyDetails.carpetAreaSqft} sq.ft</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rooms / Selections</span>
                  <span>
                    {selectedDetail.rooms.length} rooms · {selectedDetail.selections.length} items
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border">
                  <span className="text-muted-foreground">Live Estimate ({selectedDetail.estimate.status})</span>
                  <strong>{formatPaiseToInr(selectedDetail.estimate.estimatedTotalPaise)}</strong>
                </div>
              </div>

              {selectedDetail.quotation && (
                <div className="p-3.5 rounded-xl bg-accent/10 border border-accent/20 space-y-1">
                  <strong className="block text-foreground">Linked Quotation Request</strong>
                  <p className="text-muted-foreground">
                    {selectedDetail.quotation.customerName} · {selectedDetail.quotation.phone} ·{' '}
                    {selectedDetail.quotation.status}
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
