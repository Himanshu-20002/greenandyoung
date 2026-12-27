'use client'

import React, { useEffect, useState } from 'react'

/**
 * Pads Studio pages by the real height of the fixed site header.
 * The header's top contact bar stacks into two rows on phones, so a fixed
 * padding value hides content. We measure only the bars marked with
 * `data-site-header-bar` (not the mobile menu drawer) and keep the tallest
 * value per viewport width so the page doesn't jump when the top bar
 * collapses on scroll.
 */
export function HeaderOffset({ children }: { children: React.ReactNode }) {
  const [offset, setOffset] = useState<number | null>(null)

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('header')
    if (!header) return

    let maxForWidth = 0
    let lastWidth = window.innerWidth
    let rafId: number | null = null

    const measure = () => {
      rafId = null
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth
        maxForWidth = 0
      }
      const bars = header.querySelectorAll<HTMLElement>('[data-site-header-bar]')
      let total = 0
      bars.forEach((bar) => {
        total += bar.getBoundingClientRect().height
      })
      const next = Math.ceil(total)
      if (next > maxForWidth) {
        maxForWidth = next
        setOffset((prev) => (prev === next ? prev : next))
      }
    }

    const scheduleMeasure = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(measure)
    }

    measure()
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(header)
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [])

  return (
    <div
      className={`flex-grow flex flex-col ${offset === null ? 'pt-[132px] sm:pt-[112px]' : ''}`}
      style={offset !== null ? { paddingTop: offset } : undefined}
    >
      {children}
    </div>
  )
}
