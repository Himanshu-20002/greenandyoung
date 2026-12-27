'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AlertCircle, Check, Inbox, RefreshCw } from 'lucide-react'
import { useInteriorProject } from './interior-project-provider'
import { formatPaiseToInr } from '@/lib/interior/client/formatters'
import type { ProjectEstimateResult } from '@/lib/interior/client/types'

const STEPS = [
  { key: 'home', label: 'Your Home', href: '/interior-studio/property' },
  { key: 'rooms', label: 'Rooms', href: '/interior-studio/rooms' },
  { key: 'design', label: 'Design', href: '/interior-studio/design' },
  { key: 'review', label: 'Review', href: '/interior-studio/review' },
] as const

function getActiveStepIndex(pathname: string): number {
  if (pathname.startsWith('/interior-studio/property')) return 0
  if (pathname === '/interior-studio/rooms') return 1
  if (
    pathname.startsWith('/interior-studio/design') ||
    pathname.startsWith('/interior-studio/rooms/')
  ) {
    return 2
  }
  if (
    pathname.startsWith('/interior-studio/review') ||
    pathname.startsWith('/interior-studio/my-project') ||
    pathname.startsWith('/interior-studio/quotation')
  ) {
    return 3
  }
  return -1
}

export function ProjectProgressIndicator() {
  const pathname = usePathname()
  const { project, rooms, selections, estimate } = useInteriorProject()
  const activeIdx = getActiveStepIndex(pathname)

  // Hide progress rail on the editorial landing page and start/resume router
  if (activeIdx < 0) return null

  const completedMask = [
    Boolean(project),
    rooms.length > 0,
    selections.length > 0,
    project?.status === 'QUOTATION_SUBMITTED',
  ]
  const reachable = [true, Boolean(project), true, selections.length > 0]

  return (
    <div className="border-b border-[#E7E3DC] bg-white/[0.97]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2.5 sm:py-3.5 flex items-center justify-between gap-3">
        <nav aria-label="Interior Studio progress" className="min-w-0 overflow-x-auto no-scrollbar">
          <ol className="flex items-center gap-1 sm:gap-3 min-w-max">
            {STEPS.map((step, idx) => {
              const isCurrent = idx === activeIdx
              const isCompleted = completedMask[idx] && !isCurrent
              const targetHref = step.href
              const canNavigate = idx <= activeIdx || completedMask[idx] || reachable[idx]

              return (
                <li key={step.key} className="flex items-center gap-1 sm:gap-2.5">
                  {canNavigate ? (
                    <Link
                      href={targetHref}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                        isCurrent
                          ? 'bg-[#1C1917] text-[#FAF8F5]'
                          : isCompleted
                          ? 'bg-[#F1E9E2] text-[#1C1917] hover:bg-[#E7DDD2]'
                          : 'text-[#78716C] hover:text-[#1C1917]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono ${
                          isCurrent
                            ? 'bg-[#C5A880] text-[#1C1917]'
                            : isCompleted
                            ? 'bg-[#8C6D3F] text-white'
                            : 'bg-[#E7E3DC] text-[#78716C]'
                        }`}
                      >
                        {isCompleted ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                      </span>
                      <span className={isCurrent ? '' : 'hidden sm:inline'}>{step.label}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs text-[#A8A29E]">
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono bg-[#F4F0EA] text-[#A8A29E]">
                        {idx + 1}
                      </span>
                      <span className="hidden sm:inline">{step.label}</span>
                    </span>
                  )}
                  {idx < STEPS.length - 1 && (
                    <span className="w-2 sm:w-5 h-px bg-[#E7E3DC]" aria-hidden="true" />
                  )}
                </li>
              )
            })}
          </ol>
        </nav>

        {project && (
          <div className="flex items-center justify-end gap-4 text-xs flex-shrink-0">
            <span className="font-mono uppercase tracking-wider text-[10px] sm:text-[11px] text-[#78716C]">
              <span className="hidden sm:inline">Ref: </span>
              <strong className="text-[#1C1917]">{project.projectCode}</strong>
            </span>
            {estimate && selections.length > 0 && (
              <Link
                href="/interior-studio/review"
                className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E7E3DC] hover:border-[#C5A880] transition-colors"
              >
                <span className="text-[#78716C]">{selections.length} items</span>
                <span className="font-semibold text-[#1C1917]">
                  {estimate.status === 'QUOTATION_REQUIRED'
                    ? 'Review plan'
                    : formatPaiseToInr(estimate.estimatedTotalPaise)}
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function EstimateStatusBadge({
  status,
}: {
  status: ProjectEstimateResult['status'] | 'PRICED' | 'QUOTATION_REQUIRED'
}) {
  if (status === 'COMPLETE' || status === 'PRICED') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
        Indicative Estimate
      </span>
    )
  }
  if (status === 'PARTIAL') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200">
        Partial Estimate
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase tracking-wider bg-[#F1E9E2] text-[#8C6D3F] border border-[#C5A880]/40">
      Quotation Required
    </span>
  )
}

export function InteriorEmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
}) {
  return (
    <div className="bg-white border border-[#E7E3DC] rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-full bg-[#F1E9E2] text-[#8C6D3F] flex items-center justify-center mx-auto mb-4">
        <Inbox className="w-5 h-5" />
      </div>
      <h2 className="font-serif text-xl font-semibold text-[#1C1917] mb-2">{title}</h2>
      <p className="text-sm text-[#78716C] leading-relaxed mb-6">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#1C1917] text-[#FAF8F5] text-sm font-medium hover:bg-[#2F2A27] transition-colors"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#1C1917] text-[#FAF8F5] text-sm font-medium hover:bg-[#2F2A27] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export function InteriorErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="bg-white border border-rose-200 rounded-2xl p-6 sm:p-8 max-w-xl mx-auto text-center"
    >
      <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto mb-3">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h2 className="font-serif text-lg font-semibold text-[#1C1917] mb-1.5">{title}</h2>
      <p className="text-sm text-[#78716C] mb-5">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E7E3DC] bg-[#FAF8F5] hover:border-[#C5A880] text-sm font-medium text-[#1C1917] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  )
}

export function StudioSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-[#E7E3DC] rounded-2xl overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-[#F1E9E2]" />
          <div className="p-5 space-y-3">
            <div className="h-4 bg-[#F1E9E2] rounded w-2/3" />
            <div className="h-3 bg-[#F4F0EA] rounded w-full" />
            <div className="h-3 bg-[#F4F0EA] rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}
