'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Layers, IndianRupee, FolderKanban, FileText, AlertTriangle } from 'lucide-react'
import { useSessionContext } from '@/components/session-provider'
import {
  adminListEnquiries,
  adminListPricingVersions,
  adminListProducts,
  adminListProjects,
  adminListRooms,
} from '@/lib/interior/client/api'
import { QUOTATION_STATUS_LABELS } from '@/lib/interior/client/formatters'
import type {
  AdminPricingVersionDto,
  AdminProductDto,
  QuotationRecordDto,
} from '@/lib/interior/client/types'

export default function AdminInteriorOverviewPage() {
  const { session } = useSessionContext()
  const role = session?.user?.role || ''
  const isSuperAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN'
  const canCatalogue = isSuperAdmin || role === 'CATALOGUE_MANAGER'
  const canSales = isSuperAdmin || role === 'SALES_MANAGER'

  const [loading, setLoading] = useState(true)
  const [roomsCount, setRoomsCount] = useState<number | null>(null)
  const [products, setProducts] = useState<AdminProductDto[]>([])
  const [versions, setVersions] = useState<AdminPricingVersionDto[]>([])
  const [projectsTotal, setProjectsTotal] = useState<number | null>(null)
  const [enquiries, setEnquiries] = useState<QuotationRecordDto[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    const tasks: Promise<void>[] = []

    if (canCatalogue) {
      tasks.push(
        adminListRooms().then((r) => {
          if (active) setRoomsCount(r.length)
        })
      )
      tasks.push(
        adminListProducts().then((p) => {
          if (active) setProducts(p)
        })
      )
      tasks.push(
        adminListPricingVersions().then((v) => {
          if (active) setVersions(v)
        })
      )
    }

    if (canSales) {
      tasks.push(
        adminListProjects({ limit: 1 }).then((res) => {
          if (active) setProjectsTotal(res.meta?.total ?? res.items.length)
        })
      )
      tasks.push(
        adminListEnquiries({ limit: 8 }).then((list) => {
          if (active) setEnquiries(list)
        })
      )
    }

    Promise.all(tasks)
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load overview data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [canCatalogue, canSales])

  const publishedProducts = products.filter((p) => p.isPublished).length
  const draftProducts = products.filter((p) => !p.isPublished).length
  const activeVersion = versions.find((v) => v.status === 'PUBLISHED') || null
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'NEW').length

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-1">
            SMART INTERIOR STUDIO
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
            Studio Overview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live status across catalogue, rate cards, guest projects, and quotation enquiries.
          </p>
        </div>
        <Link
          href="/interior-studio"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground"
        >
          <span>Open Customer Studio</span>
          <ArrowRight className="w-3.5 h-3.5 text-accent" />
        </Link>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm text-rose-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl border border-border bg-card animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {canCatalogue && (
            <>
              <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Published / Draft Products</span>
                  <Layers className="w-4 h-4 text-accent" />
                </div>
                <p className="text-2xl font-bold text-foreground">
                  {publishedProducts}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    / {draftProducts} draft
                  </span>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {roomsCount ?? 0} active room categories
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Active Pricing Version</span>
                  <IndianRupee className="w-4 h-4 text-accent" />
                </div>
                <p className="text-lg font-bold text-foreground truncate">
                  {activeVersion ? `v${activeVersion.versionNumber} · ${activeVersion.name}` : 'None Published'}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {activeVersion
                    ? 'Serving live estimates'
                    : 'Products show Quotation Required until published'}
                </p>
              </div>
            </>
          )}

          {canSales && (
            <>
              <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Guest Projects</span>
                  <FolderKanban className="w-4 h-4 text-accent" />
                </div>
                <p className="text-2xl font-bold text-foreground">{projectsTotal ?? 0}</p>
                <Link href="/admin/interior/projects" className="text-[11px] text-accent hover:underline">
                  View all projects →
                </Link>
              </div>

              <div className="p-5 rounded-2xl border border-border bg-card space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Recent Enquiries</span>
                  <FileText className="w-4 h-4 text-accent" />
                </div>
                <p className="text-2xl font-bold text-foreground">
                  {enquiries.length}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({newEnquiriesCount} new)
                  </span>
                </p>
                <Link href="/admin/interior/enquiries" className="text-[11px] text-accent hover:underline">
                  Manage pipeline →
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      {canCatalogue && !loading && !activeVersion && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3 text-sm">
          <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div>
            <strong className="text-foreground block">No published pricing version active</strong>
            <span className="text-muted-foreground text-xs">
              All customer estimates will safely display &ldquo;Quotation Required&rdquo; until a Super Admin
              publishes an approved rate card in Pricing Rules.
            </span>
          </div>
        </div>
      )}

      {canSales && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-foreground">
              Recent Quotation Enquiries
            </h2>
            <Link href="/admin/interior/enquiries" className="text-xs text-accent hover:underline">
              View All
            </Link>
          </div>
          {enquiries.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">No quotation enquiries received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-muted/30">
                      <td className="px-5 py-3 font-medium text-foreground">{enq.customerName}</td>
                      <td className="px-5 py-3 text-muted-foreground">{enq.phone}</td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent font-mono text-[10px]">
                          {QUOTATION_STATUS_LABELS[enq.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {new Date(enq.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
