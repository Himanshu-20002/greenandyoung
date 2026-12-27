'use client'

import React, { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, RefreshCw, ShieldAlert } from 'lucide-react'
import { useInteriorProject } from '@/components/interior-studio/interior-project-provider'

export default function InteriorStudioStartPage() {
  const router = useRouter()
  const { project, rooms, selections, loading, accessDenied, error, resetLocalProject } =
    useInteriorProject()

  useEffect(() => {
    if (loading || accessDenied) return

    if (!project) {
      router.replace('/interior-studio/property')
      return
    }

    if (project.status === 'QUOTATION_SUBMITTED') {
      router.replace('/interior-studio/review')
      return
    }

    if (rooms.length > 0) {
      router.replace('/interior-studio/design')
      return
    }

    router.replace('/interior-studio/rooms')
  }, [accessDenied, loading, project, rooms, router])

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#C5A880] border-t-transparent animate-spin mx-auto mb-5" />
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-2">
          SMART INTERIOR STUDIO
        </p>
        <h1 className="font-serif text-2xl text-[#1C1917]">Checking your project session…</h1>
      </div>
    )
  }

  if (accessDenied || error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <div className="bg-white border border-[#E7E3DC] rounded-3xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#F1E9E2] text-[#8C6D3F] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C6D3F] mb-2">
            SESSION RECOVERY
          </p>
          <h1 className="font-serif text-2xl text-[#1C1917] mb-3">
            Previous project cannot be resumed in this browser
          </h1>
          <p className="text-sm text-[#78716C] leading-relaxed mb-7">
            For your privacy, guest projects are secured with a browser-only session cookie. If your
            cookies were cleared or you switched devices, start a fresh interior plan below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                resetLocalProject()
                router.push('/interior-studio/property')
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1C1917] hover:bg-[#2F2A27] text-[#FAF8F5] text-sm font-medium transition-colors cursor-pointer"
            >
              <span>Start a New Project</span>
              <ArrowRight className="w-4 h-4 text-[#C5A880]" />
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#E7E3DC] bg-[#FAF8F5] hover:border-[#C5A880] text-sm font-medium text-[#1C1917] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
