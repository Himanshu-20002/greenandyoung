'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  MapPin,
  Ruler,
} from 'lucide-react'
import { BHK_CONFIGS, PROPERTY_TYPES } from '@/lib/interior/constants'
import { BHK_CONFIG_LABELS, PROPERTY_TYPE_LABELS } from '@/lib/interior/client/formatters'
import { PROPERTY_ICONS } from '@/lib/interior/client/studio-presets'
import type { BhkConfig, PropertyType } from '@/lib/interior/client/types'
import { useInteriorProject } from '@/components/interior-studio/interior-project-provider'

const PROPERTY_HINTS: Record<PropertyType, string> = {
  APARTMENT: 'Flat in a residential society',
  VILLA: 'Independent house with its own plot',
  PENTHOUSE: 'Top-floor premium residence',
  INDEPENDENT_FLOOR: 'Builder floor in a low-rise',
  OFFICE: 'Commercial or workspace interior',
}

const AREA_PRESETS = [900, 1100, 1450, 1650, 2200, 2800]

const QUESTIONS = ['What kind of home is it?', 'How many bedrooms?', 'Size and location'] as const

export default function PropertySetupPage() {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const { project, saving, isLocked, createProject, patchProject } = useInteriorProject()

  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [propertyType, setPropertyType] = useState<PropertyType | null>(null)
  const [bhkConfig, setBhkConfig] = useState<BhkConfig | null>(null)
  const [carpetArea, setCarpetArea] = useState('1450')
  const [city, setCity] = useState('Noida')
  const [societyName, setSocietyName] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Pre-fill when resuming an editable project
  useEffect(() => {
    if (project?.propertyDetails && !isLocked) {
      setPropertyType(project.propertyDetails.propertyType)
      setBhkConfig(project.propertyDetails.bhkConfig)
      setCarpetArea(String(project.propertyDetails.carpetAreaSqft))
      setCity(project.propertyDetails.city)
      setSocietyName(project.propertyDetails.societyName || '')
    }
  }, [project, isLocked])

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1)
    setFieldError(null)
    setStep(next)
  }

  const pickPropertyType = (type: PropertyType) => {
    setPropertyType(type)
    setTimeout(() => goTo(1), reduceMotion ? 0 : 220)
  }

  const pickBhk = (bhk: BhkConfig) => {
    setBhkConfig(bhk)
    setTimeout(() => goTo(2), reduceMotion ? 0 : 220)
  }

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const area = Number(carpetArea)
    if (!propertyType || !bhkConfig) {
      goTo(!propertyType ? 0 : 1)
      return
    }
    if (!Number.isFinite(area) || area < 100 || area > 100_000) {
      setFieldError('Please enter a carpet area between 100 and 100,000 sq.ft.')
      return
    }
    if (city.trim().length < 2) {
      setFieldError('Please enter your city.')
      return
    }

    const propertyDetails = {
      propertyType,
      bhkConfig,
      carpetAreaSqft: area,
      city: city.trim(),
      societyName: societyName.trim() || null,
    }

    try {
      if (project && !isLocked) {
        await patchProject({ propertyDetails })
      } else {
        await createProject({ propertyDetails })
      }
      router.push('/interior-studio/rooms')
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save your details. Please try again.')
    }
  }

  const slide = {
    initial: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: dir * 40 }),
    animate: { opacity: 1, x: 0 },
    exit: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: dir * -40 }),
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      {isLocked && (
        <div className="mb-8 p-4 rounded-2xl bg-[#F1E9E2] border border-[#C5A880]/40 text-sm text-[#1C1917]">
          Your previous project was already submitted. Finishing these questions starts a new plan.
        </div>
      )}

      {/* Progress */}
      <div className="flex items-center justify-between mb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8C6D3F]">
          Step 01 · Your Home
        </p>
        <span className="font-mono text-[11px] text-[#A8A29E]">
          {step + 1} / {QUESTIONS.length}
        </span>
      </div>
      <div className="flex gap-1.5 mb-10" aria-hidden="true">
        {QUESTIONS.map((_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-[#8C6D3F]' : 'bg-[#E7E3DC]'}`}
          />
        ))}
      </div>

      <div className="relative min-h-[460px]">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={slide}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <h1 className="font-serif text-3xl sm:text-4xl text-[#1C1917] mb-2">{QUESTIONS[step]}</h1>

            {step === 0 && (
              <>
                <p className="text-sm text-[#78716C] mb-8">Tap one to continue.</p>
                <div role="radiogroup" aria-label="Property type" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROPERTY_TYPES.map((type) => {
                    const Icon = PROPERTY_ICONS[type]
                    const active = propertyType === type
                    return (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickPropertyType(type)}
                        className={`group flex items-center gap-4 rounded-2xl border p-4 text-left transition-[transform,border-color,background-color,color] transform-gpu cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-white'
                            : 'border-[#E7E3DC] bg-white hover:border-[#C5A880] hover:-translate-y-0.5'
                        }`}
                      >
                        <span
                          className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                            active ? 'bg-white/10 text-[#E8D4B8]' : 'bg-[#F1E9E2] text-[#8C6D3F]'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{PROPERTY_TYPE_LABELS[type]}</span>
                          <span className={`block text-xs ${active ? 'text-white/60' : 'text-[#A8A29E]'}`}>
                            {PROPERTY_HINTS[type]}
                          </span>
                        </span>
                        {active && <Check className="w-4 h-4 text-[#E8D4B8]" />}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <p className="text-sm text-[#78716C] mb-8">
                  {propertyType ? `${PROPERTY_TYPE_LABELS[propertyType]} · ` : ''}Choose the configuration.
                </p>
                <div role="radiogroup" aria-label="Configuration" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {BHK_CONFIGS.map((bhk) => {
                    const active = bhkConfig === bhk
                    return (
                      <button
                        key={bhk}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickBhk(bhk)}
                        className={`rounded-2xl border py-6 text-center transition-[transform,border-color,background-color,color] transform-gpu cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-white'
                            : 'border-[#E7E3DC] bg-white text-[#1C1917] hover:border-[#C5A880] hover:-translate-y-0.5'
                        }`}
                      >
                        <span className="block font-serif text-2xl">{BHK_CONFIG_LABELS[bhk]}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {step === 2 && (
              <form onSubmit={handleFinish} noValidate>
                <p className="text-sm text-[#78716C] mb-8">
                  {propertyType && bhkConfig
                    ? `${BHK_CONFIG_LABELS[bhkConfig]} ${PROPERTY_TYPE_LABELS[propertyType]} · `
                    : ''}
                  An approximate carpet area is fine.
                </p>

                <div className="space-y-6">
                  <div>
                    <label htmlFor="area" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D3F] mb-2">
                      Carpet area
                    </label>
                    <div className="relative">
                      <Ruler className="w-4 h-4 text-[#A8A29E] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="area"
                        type="number"
                        inputMode="numeric"
                        min={100}
                        max={100000}
                        value={carpetArea}
                        onChange={(e) => setCarpetArea(e.target.value)}
                        className="w-full rounded-2xl border border-[#E7E3DC] bg-white pl-11 pr-16 py-4 text-lg text-[#1C1917] focus:border-[#C5A880] focus:outline-none focus:ring-4 focus:ring-[#C5A880]/15"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs text-[#A8A29E]">sq.ft</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {AREA_PRESETS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setCarpetArea(String(a))}
                          className={`px-3 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                            Number(carpetArea) === a
                              ? 'border-[#8C6D3F] bg-[#F1E9E2] text-[#1C1917]'
                              : 'border-[#E7E3DC] bg-white text-[#57534E] hover:border-[#C5A880]'
                          }`}
                        >
                          {a.toLocaleString('en-IN')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="city" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D3F] mb-2">
                        City
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#A8A29E] absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                          id="city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full rounded-2xl border border-[#E7E3DC] bg-white pl-11 pr-4 py-3.5 text-sm text-[#1C1917] focus:border-[#C5A880] focus:outline-none focus:ring-4 focus:ring-[#C5A880]/15"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="society" className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C6D3F] mb-2">
                        Society <span className="normal-case tracking-normal text-[#A8A29E]">(optional)</span>
                      </label>
                      <input
                        id="society"
                        type="text"
                        value={societyName}
                        onChange={(e) => setSocietyName(e.target.value)}
                        placeholder="e.g. ATS Knightsbridge"
                        className="w-full rounded-2xl border border-[#E7E3DC] bg-white px-4 py-3.5 text-sm text-[#1C1917] focus:border-[#C5A880] focus:outline-none focus:ring-4 focus:ring-[#C5A880]/15"
                      />
                    </div>
                  </div>

                  {(fieldError || submitError) && (
                    <p role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 p-3 rounded-xl">
                      {fieldError || submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="group w-full sm:w-auto inline-flex items-center justify-between gap-6 pl-7 pr-2 py-2 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] disabled:opacity-60 text-[#FAF8F5] text-sm font-medium transition-colors cursor-pointer"
                  >
                    <span>{saving ? 'Saving…' : 'Continue to rooms'}</span>
                    <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#C5A880] to-[#E8D4B8] text-[#1C1917] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {step > 0 && (
        <button
          type="button"
          onClick={() => goTo(step - 1)}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-[#78716C] hover:text-[#1C1917] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}
    </div>
  )
}
