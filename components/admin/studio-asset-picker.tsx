'use client'

import React from 'react'
import Image from 'next/image'
import { Check, X } from 'lucide-react'
import type { StudioVisualAsset } from '@/lib/interior/client/studio-assets'

interface StudioAssetPickerProps {
  label: string
  assets: readonly StudioVisualAsset[]
  selectedUrl: string
  onSelect: (asset: StudioVisualAsset) => void
  onClear?: () => void
  aspect?: '4/3' | '1/1'
}

/**
 * Allows admins to pick verified local static WebP assets from `lib/interior/client/studio-assets.ts`
 * without inventing fake Cloudinary public IDs.
 */
export function StudioAssetPicker({
  label,
  assets,
  selectedUrl,
  onSelect,
  onClear,
  aspect = '4/3',
}: StudioAssetPickerProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs text-muted-foreground">{label}</span>
        {selectedUrl && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto p-2 rounded-xl border border-border bg-background">
        {assets.map((asset) => {
          const active = selectedUrl === asset.src
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => onSelect(asset)}
              title={`${asset.id} — ${asset.slug}`}
              className={`group relative rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                active ? 'border-accent ring-2 ring-accent/40' : 'border-border hover:border-accent/60'
              }`}
            >
              <div className={`relative w-full ${aspect === '1/1' ? 'aspect-square' : 'aspect-[4/3]'} bg-muted`}>
                <Image
                  src={asset.src}
                  alt={asset.alt}
                  fill
                  sizes="120px"
                  quality={75}
                  className="object-cover"
                />
                {active && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <span className="block px-1.5 py-1 text-[9px] font-mono truncate text-muted-foreground">
                {asset.id}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
