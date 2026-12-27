'use client'

import React, { useEffect, useState } from 'react'
import { QUOTATION_STATUSES } from '@/lib/interior/constants'
import {
  adminListEnquiries,
  adminUpdateEnquiryStatus,
} from '@/lib/interior/client/api'
import {
  formatPaiseToInr,
  QUOTATION_STATUS_LABELS,
} from '@/lib/interior/client/formatters'
import type {
  ProjectEstimateResult,
  QuotationRecordDto,
  QuotationStatus,
} from '@/lib/interior/client/types'

const ALLOWED_NEXT_STATUS: Record<QuotationStatus, readonly QuotationStatus[]> = {
  NEW: ['CONTACTED', 'SITE_VISIT_SCHEDULED', 'QUOTED', 'LOST'],
  CONTACTED: ['SITE_VISIT_SCHEDULED', 'QUOTED', 'WON', 'LOST'],
  SITE_VISIT_SCHEDULED: ['QUOTED', 'WON', 'LOST'],
  QUOTED: ['WON', 'LOST'],
  WON: [],
  LOST: ['CONTACTED'],
}

export default function AdminInteriorEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<QuotationRecordDto[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<QuotationRecordDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await adminListEnquiries({ status: statusFilter || undefined, limit: 100 })
      setEnquiries(list)
      if (selected) {
        const refreshed = list.find((e) => e.id === selected.id) || null
        setSelected(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quotation enquiries.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter])

  const handleStatusChange = async (id: string, nextStatus: QuotationStatus) => {
    setUpdating(true)
    setError(null)
    try {
      const updated = await adminUpdateEnquiryStatus(id, nextStatus)
      setSelected(updated)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update enquiry status.')
    } finally {
      setUpdating(false)
    }
  }

  const snapshot = selected?.frozenEstimateSnapshot as
    | {
        quotationReference?: string
        projectCode?: string
        frozenAt?: string
        estimate?: ProjectEstimateResult
      }
    | null
    | undefined

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">SALES PIPELINE</p>
          <h1 className="font-serif text-2xl font-bold text-foreground">Quotation Enquiries</h1>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
        >
          <option value="">All Statuses</option>
          {QUOTATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {QUOTATION_STATUS_LABELS[s]}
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
            <div className="p-6 text-sm text-muted-foreground">Loading enquiries…</div>
          ) : enquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No quotation enquiries match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enquiries.map((enq) => (
                    <tr
                      key={enq.id}
                      onClick={() => setSelected(enq)}
                      className={`cursor-pointer hover:bg-muted/40 ${
                        selected?.id === enq.id ? 'bg-accent/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-foreground">{enq.customerName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{enq.phone}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-accent/15 text-accent">
                          {QUOTATION_STATUS_LABELS[enq.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(enq.createdAt).toLocaleDateString('en-IN')}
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
            Enquiry &amp; Immutable Snapshot
          </h2>
          {!selected ? (
            <p className="text-xs text-muted-foreground">
              Click an enquiry row to inspect its frozen estimate snapshot and update status.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-background border border-border space-y-1.5">
                <strong className="text-sm text-foreground block">{selected.customerName}</strong>
                <p className="text-muted-foreground">
                  {selected.phone} · {selected.email || 'No email'} · Prefers{' '}
                  {selected.preferredContactMethod}
                </p>
                {selected.notes && (
                  <p className="italic text-muted-foreground pt-1">&ldquo;{selected.notes}&rdquo;</p>
                )}
              </div>

              <div className="space-y-2">
                <span className="block font-mono text-[10px] uppercase text-muted-foreground">
                  Allowed Status Transitions (Current: {QUOTATION_STATUS_LABELS[selected.status]})
                </span>
                {ALLOWED_NEXT_STATUS[selected.status].length === 0 ? (
                  <p className="text-muted-foreground">This enquiry is in a terminal state.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {ALLOWED_NEXT_STATUS[selected.status].map((next) => (
                      <button
                        key={next}
                        type="button"
                        disabled={updating}
                        onClick={() => void handleStatusChange(selected.id, next)}
                        className="px-3 py-1.5 rounded-xl border border-border bg-background hover:border-accent text-foreground cursor-pointer disabled:opacity-50"
                      >
                        Move to {QUOTATION_STATUS_LABELS[next]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {snapshot?.estimate && (
                <div className="p-4 rounded-xl bg-background border border-border space-y-2">
                  <div className="flex justify-between">
                    <span className="font-mono text-[10px] uppercase text-accent">
                      FROZEN ESTIMATE SNAPSHOT
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {snapshot.quotationReference || snapshot.projectCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <strong>{snapshot.estimate.status}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Frozen Total</span>
                    <strong>{formatPaiseToInr(snapshot.estimate.estimatedTotalPaise)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Line Items</span>
                    <span>{snapshot.estimate.lineItems.length}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
