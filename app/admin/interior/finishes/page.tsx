'use client'

import React, { useEffect, useState } from 'react'
import { Edit3, Plus, Trash2, X } from 'lucide-react'
import {
  adminCreateFinish,
  adminDeleteFinish,
  adminListFinishes,
  adminListMaterials,
  adminUpdateFinish,
} from '@/lib/interior/client/api'
import { slugifyText } from '@/lib/interior/client/formatters'
import { STUDIO_FINISH_SWATCH_ASSETS } from '@/lib/interior/client/studio-assets'
import { StudioAssetPicker } from '@/components/admin/studio-asset-picker'
import type {
  AdminFinishDto,
  AdminMaterialDto,
  ColourSwatch,
} from '@/lib/interior/client/types'

export default function AdminInteriorFinishesPage() {
  const [finishes, setFinishes] = useState<AdminFinishDto[]>([])
  const [materials, setMaterials] = useState<AdminMaterialDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [compatibleMaterialIds, setCompatibleMaterialIds] = useState<string[]>([])
  const [colourPalette, setColourPalette] = useState<ColourSwatch[]>([])
  const [newSwatchName, setNewSwatchName] = useState('')
  const [newSwatchHex, setNewSwatchHex] = useState('#C5A880')
  const [isActive, setIsActive] = useState(true)
  const [finishSwatchUrl, setFinishSwatchUrl] = useState('')
  const [finishSwatchAssetId, setFinishSwatchAssetId] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [f, m] = await Promise.all([adminListFinishes(), adminListMaterials()])
      setFinishes(f)
      setMaterials(m)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load finishes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setDescription('')
    setCompatibleMaterialIds([])
    setColourPalette([])
    setIsActive(true)
    setFinishSwatchUrl('')
    setFinishSwatchAssetId('')
  }

  const startEdit = (f: AdminFinishDto) => {
    setEditingId(f.id)
    setName(f.name)
    setSlug(f.slug)
    setDescription(f.description)
    setCompatibleMaterialIds(f.compatibleMaterialIds || [])
    setColourPalette(f.colourPalette || [])
    setIsActive(f.isActive)
    setFinishSwatchUrl(f.image?.secureUrl || '')
    setFinishSwatchAssetId(f.image?.staticAssetId || '')
  }

  const addSwatch = () => {
    if (!newSwatchName.trim() || !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(newSwatchHex)) {
      setError('Enter a colour name and valid hex code (e.g. #C5A880).')
      return
    }
    setError(null)
    setColourPalette((prev) => [
      ...prev,
      { name: newSwatchName.trim(), hex: newSwatchHex.toUpperCase(), swatchUrl: null },
    ])
    setNewSwatchName('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugifyText(name),
      description: description.trim(),
      compatibleMaterialIds,
      colourPalette,
      image: finishSwatchUrl
        ? {
            storageProvider: 'LOCAL_STATIC',
            cloudinaryPublicId: null,
            staticAssetId: finishSwatchAssetId || null,
            secureUrl: finishSwatchUrl,
            altText: name.trim(),
          }
        : null,
      isActive,
      sortOrder: 0,
    }
    try {
      if (editingId) {
        await adminUpdateFinish(editingId, payload)
      } else {
        await adminCreateFinish(payload)
      }
      resetForm()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save finish.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this finish?')) return
    try {
      await adminDeleteFinish(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete finish.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">CATALOGUE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">Finishes &amp; Colour Palettes</h1>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-5 rounded-2xl border border-border bg-card space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-foreground">
              {editingId ? 'Edit Finish' : 'Add Finish'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-muted-foreground">
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Name *</label>
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!editingId) setSlug(slugifyText(e.target.value))
              }}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Slug *</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono text-foreground"
            />
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Description *</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <span className="block text-xs text-muted-foreground mb-1.5">
              Compatible Materials (Single Source of Truth)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {materials.map((m) => {
                const selected = compatibleMaterialIds.includes(m.id)
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setCompatibleMaterialIds((prev) =>
                        prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                      selected
                        ? 'bg-accent/20 border-accent text-accent'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    {m.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-muted-foreground">Colour Palette</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={newSwatchHex}
                onChange={(e) => setNewSwatchHex(e.target.value)}
                aria-label="Swatch colour picker"
                className="w-9 h-9 rounded-lg border border-border bg-background cursor-pointer"
              />
              <input
                value={newSwatchName}
                onChange={(e) => setNewSwatchName(e.target.value)}
                placeholder="Colour name (e.g. Warm Ivory)"
                className="flex-grow rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              />
              <button
                type="button"
                onClick={addSwatch}
                className="px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs cursor-pointer"
              >
                Add
              </button>
            </div>
            {colourPalette.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {colourPalette.map((sw, idx) => (
                  <span
                    key={`${sw.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background text-[11px]"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-border"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span>{sw.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setColourPalette((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${sw.name}`}
                      className="text-muted-foreground hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <StudioAssetPicker
            label="Finish Preview Swatch (Local WebP — HEX codes remain manually configured above)"
            assets={STUDIO_FINISH_SWATCH_ASSETS}
            selectedUrl={finishSwatchUrl}
            aspect="1/1"
            onSelect={(asset) => {
              setFinishSwatchUrl(asset.src)
              setFinishSwatchAssetId(asset.id)
            }}
            onClear={() => {
              setFinishSwatchUrl('')
              setFinishSwatchAssetId('')
            }}
          />

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <span>Active</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving…' : editingId ? 'Update Finish' : 'Create Finish'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading finishes…</div>
          ) : finishes.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No finishes configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Finish</th>
                    <th className="px-4 py-3">Swatches</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {finishes.map((f) => (
                    <tr key={f.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <strong className="block text-foreground">{f.name}</strong>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {f.compatibleMaterialIds.length} compatible materials
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {f.colourPalette.slice(0, 6).map((c, i) => (
                            <span
                              key={i}
                              title={c.name}
                              className="w-4 h-4 rounded-full border border-border"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                            f.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {f.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(f)}
                          className="p-1.5 rounded-lg hover:bg-muted text-foreground cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(f.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
