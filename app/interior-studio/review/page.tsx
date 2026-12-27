'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react'
import { CONTACT_METHODS } from '@/lib/interior/constants'
import { fetchPublicRooms } from '@/lib/interior/client/api'
import {
  BHK_CONFIG_LABELS,
  formatPaiseToInr,
  PROPERTY_TYPE_LABELS,
} from '@/lib/interior/client/formatters'
import type { PublicRoomCategory } from '@/lib/interior/client/types'
import { siteConfig } from '@/lib/site-config'
import { useInteriorProject } from '@/components/interior-studio/interior-project-provider'
import {
  EstimateStatusBadge,
  InteriorEmptyState,
  InteriorErrorState,
} from '@/components/interior-studio/studio-ui'

const quotationFormSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name').max(100),
  phone: z
    .string()
    .trim()
    .min(8, 'Please enter a valid phone number')
    .max(20)
    .regex(/^[+\d][\d\s\-()]{7,19}$/, 'Invalid phone number format'),
  email: z.union([z.string().trim().email('Invalid email address').max(160), z.literal('')]).optional(),
  preferredContactMethod: z.enum(CONTACT_METHODS),
  notes: z.string().trim().max(1000).optional(),
})

type QuotationFormValues = z.infer<typeof quotationFormSchema>

const CONTACT_LABELS: Record<(typeof CONTACT_METHODS)[number], string> = {
  WHATSAPP: 'WhatsApp',
  CALL: 'Phone call',
  EMAIL: 'Email',
}

const inputClass =
  'w-full rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] px-4 py-3 text-sm text-[#1C1917] focus:border-[#C5A880] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#C5A880]/15'

export default function ReviewPage() {
  const router = useRouter()
  const {
    project,
    rooms,
    selections,
    estimate,
    confirmation,
    loading,
    saving,
    error,
    isLocked,
    patchProject,
    submitQuotation,
    refreshProject,
    resetLocalProject,
  } = useInteriorProject()
  const [categories, setCategories] = useState<PublicRoomCategory[]>([])
  const [actionError, setActionError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)

  useEffect(() => {
    fetchPublicRooms(false)
      .then(setCategories)
      .catch(() => {
        // Thumbnails are optional
      })
  }, [])

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const lineBySelectionId = useMemo(
    () =>
      new Map(
        (estimate?.lineItems ?? [])
          .filter((l) => l.selectionId)
          .map((l) => [l.selectionId as string, l])
      ),
    [estimate]
  )

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationFormSchema) as never,
    defaultValues: { customerName: '', phone: '', email: '', preferredContactMethod: 'WHATSAPP', notes: '' },
  })
  const selectedContact = watch('preferredContactMethod')

  const handleRemove = async (selectionId: string) => {
    setActionError(null)
    try {
      await patchProject({ removeSelectionIds: [selectionId] })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove this design.')
    }
  }

  const onSubmit = async (values: QuotationFormValues) => {
    setSubmitError(null)
    try {
      const res = await submitQuotation({
        customerName: values.customerName.trim(),
        phone: values.phone.trim(),
        email: values.email?.trim() ? values.email.trim() : null,
        preferredContactMethod: values.preferredContactMethod,
        notes: values.notes?.trim() ? values.notes.trim() : null,
      })
      setSubmittedRef(res.quotationReference)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit your request. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
        <div className="h-80 rounded-3xl bg-white border border-[#E7E3DC] animate-pulse" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <InteriorErrorState message={error} onRetry={() => void refreshProject()} />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <InteriorEmptyState
          title="Start your interior plan first"
          description="Tell us about your home, pick your rooms, and choose designs before requesting a quotation."
          actionLabel="Start My Project"
          actionHref="/interior-studio/property"
        />
      </div>
    )
  }

  // Submitted / locked confirmation
  if (isLocked || submittedRef) {
    const reference =
      submittedRef || confirmation?.quotationReference || `QT-${project.projectCode.replace(/^GY-/, '')}`
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="rounded-[28px] border border-[#E7E3DC] bg-white p-8 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F]">Request received</p>
            <h1 className="font-serif text-3xl text-[#1C1917]">Thank you — your plan is with our designers</h1>
            <p className="text-sm text-[#78716C] leading-relaxed">
              Your rooms, designs, and estimate snapshot are saved for the team to review.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-left rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] p-4 text-xs">
            <div>
              <span className="block font-mono uppercase text-[#78716C] mb-0.5">Reference</span>
              <strong className="text-sm text-[#1C1917] font-mono">{reference}</strong>
            </div>
            <div>
              <span className="block font-mono uppercase text-[#78716C] mb-0.5">Project</span>
              <strong className="text-sm text-[#1C1917] font-mono">{project.projectCode}</strong>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={`tel:${siteConfig.phone.primaryRaw}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#E7E3DC] bg-white hover:border-[#C5A880] text-sm font-medium text-[#1C1917]"
            >
              <Phone className="w-4 h-4 text-[#8C6D3F]" />
              {siteConfig.phone.primary}
            </a>
            <a
              href={siteConfig.whatsapp.directLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] text-[#FAF8F5] text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A880]" />
              WhatsApp the studio
            </a>
          </div>
          <button
            type="button"
            onClick={() => {
              resetLocalProject()
              router.push('/interior-studio/property')
            }}
            className="text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
          >
            Start a new project
          </button>
        </div>
      </div>
    )
  }

  if (selections.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <InteriorEmptyState
          title="Add at least one design to review"
          description="Choose a concept for one of your rooms, then come back here to request your quotation."
          actionLabel="Open Design Workspace"
          actionHref="/interior-studio/design"
        />
      </div>
    )
  }

  const isPriced = estimate && estimate.status !== 'QUOTATION_REQUIRED'

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12">
      <div className="mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8C6D3F] mb-3">
          Step 04 · Review & Request
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.1] text-[#1C1917] mb-2">
          Your interior plan
        </h1>
        <p className="text-sm sm:text-base text-[#78716C]">
          {BHK_CONFIG_LABELS[project.propertyDetails.bhkConfig]} {PROPERTY_TYPE_LABELS[project.propertyDetails.propertyType]} ·{' '}
          {project.propertyDetails.carpetAreaSqft.toLocaleString('en-IN')} sq.ft · {project.propertyDetails.city}
          <span className="ml-2 font-mono text-[11px] text-[#A8A29E]">Ref {project.projectCode}</span>
        </p>
      </div>

      {actionError && (
        <p role="alert" className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {actionError}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
        {/* Room-by-room summary */}
        <div className="lg:col-span-7 space-y-5">
          {rooms.map((room) => {
            const roomSelections = selections.filter((s) => s.projectRoomId === room.id)
            const cat = categoryById.get(room.roomCategoryId)
            return (
              <section key={room.id} className="rounded-[24px] border border-[#E7E3DC] bg-white overflow-hidden">
                <header className="flex items-center gap-4 px-5 py-4 border-b border-[#F4F0EA]">
                  <span className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#F1E9E2] flex-shrink-0">
                    {cat?.image?.secureUrl && (
                      <Image src={cat.image.secureUrl} alt="" fill sizes="48px" quality={60} className="object-cover" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-lg text-[#1C1917] truncate">{room.customName || cat?.name || 'Room'}</h2>
                    <p className="text-[11px] text-[#A8A29E]">
                      {roomSelections.length === 0
                        ? 'No design chosen yet'
                        : `${roomSelections.length} design${roomSelections.length > 1 ? 's' : ''}`}
                    </p>
                  </div>
                  <Link
                    href={`/interior-studio/design?room=${room.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#1C1917]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {roomSelections.length === 0 ? 'Choose' : 'Edit'}
                  </Link>
                </header>

                {roomSelections.length > 0 && (
                  <ul className="divide-y divide-[#F4F0EA]">
                    {roomSelections.map((sel) => {
                      const line = lineBySelectionId.get(sel.id)
                      const details = [
                        sel.dimensions?.runningFt ? `${sel.dimensions.runningFt} rft` : null,
                        sel.dimensions?.lengthFt && sel.dimensions?.heightFt
                          ? `${sel.dimensions.lengthFt} × ${sel.dimensions.heightFt} ft`
                          : null,
                        sel.quantity > 1 ? `Qty ${sel.quantity}` : null,
                        sel.selectedColour?.name ?? null,
                      ].filter(Boolean)
                      return (
                        <li key={sel.id} className="flex items-center gap-4 px-5 py-3.5">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#1C1917] truncate">
                              {line?.productName ?? 'Design'}
                            </p>
                            {details.length > 0 && (
                              <p className="text-[11px] text-[#78716C] mt-0.5">{details.join(' · ')}</p>
                            )}
                          </div>
                          <span className="text-sm font-medium text-[#1C1917] whitespace-nowrap">
                            {line && line.status === 'PRICED'
                              ? formatPaiseToInr((line.componentCostPaise ?? 0) + line.installationChargePaise)
                              : <span className="text-xs font-normal text-[#A8A29E]">By designer</span>}
                          </span>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleRemove(sel.id)}
                            aria-label="Remove this design"
                            className="p-1.5 rounded-lg text-[#A8A29E] hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
        </div>

        {/* Estimate + request form */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
          <div className="rounded-[24px] border border-[#E7E3DC] bg-white p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-serif text-xl text-[#1C1917]">Estimate</h2>
              {estimate && <EstimateStatusBadge status={estimate.status} />}
            </div>
            {isPriced ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-[#57534E]">
                    {estimate.isPartial ? 'Partial indicative total' : 'Indicative total'}
                  </span>
                  <span className="font-serif text-3xl text-[#1C1917]">
                    {formatPaiseToInr(estimate.estimatedTotalPaise)}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[#A8A29E]">Excludes taxes. {estimate.disclaimer}</p>
              </>
            ) : (
              <p className="text-sm text-[#57534E] leading-relaxed">
                Your designer will review your selections and prepare a detailed estimate for you.
              </p>
            )}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-[24px] border border-[#E7E3DC] bg-white p-6 space-y-4"
          >
            <div>
              <h2 className="font-serif text-xl text-[#1C1917]">Request your quotation</h2>
              <p className="text-xs text-[#78716C] mt-1">Submitting locks this plan for our design team.</p>
            </div>

            <div>
              <label htmlFor="rName" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Full name
              </label>
              <input id="rName" type="text" {...register('customerName')} className={inputClass} placeholder="Your name" />
              {errors.customerName && <p className="text-xs text-rose-600 mt-1">{errors.customerName.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rPhone" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Phone / WhatsApp
                </label>
                <input id="rPhone" type="tel" {...register('phone')} className={inputClass} placeholder="+91 98765 43210" />
                {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>}
              </div>
              <div>
                <label htmlFor="rEmail" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Email <span className="text-[#A8A29E]">(optional)</span>
                </label>
                <input id="rEmail" type="email" {...register('email')} className={inputClass} placeholder="you@example.com" />
                {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
              </div>
            </div>

            <fieldset>
              <legend className="block text-xs font-medium text-[#57534E] mb-1.5">Best way to reach you</legend>
              <div className="grid grid-cols-3 gap-2">
                {CONTACT_METHODS.map((m) => {
                  const active = selectedContact === m
                  return (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setValue('preferredContactMethod', m)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        active ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E7E3DC] bg-white text-[#57534E] hover:border-[#C5A880]'
                      }`}
                    >
                      {CONTACT_LABELS[m]}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="rNotes" className="block text-xs font-medium text-[#57534E] mb-1.5">
                Notes <span className="text-[#A8A29E]">(optional)</span>
              </label>
              <textarea
                id="rNotes"
                rows={3}
                {...register('notes')}
                className={inputClass}
                placeholder="Timeline, site readiness, or anything else we should know…"
              />
            </div>

            {submitError && (
              <p role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 p-3 rounded-xl">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="group w-full inline-flex items-center justify-between gap-2 pl-6 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:opacity-60 text-[#FAF8F5] text-sm font-medium transition-colors cursor-pointer"
            >
              <span>{saving ? 'Sending your request…' : 'Request Quotation'}</span>
              <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              </span>
            </button>
            <p className="text-[11px] text-[#A8A29E] text-center">
              Floorplans can be shared with your design consultant after submission.
            </p>
          </form>
        </aside>
      </div>
    </div>
  )
}
