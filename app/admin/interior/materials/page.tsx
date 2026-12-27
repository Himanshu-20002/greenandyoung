'use client'

import React, { useEffect, useState } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import { MATERIAL_CATEGORIES, PRODUCT_TIERS } from '@/lib/interior/constants'
import {
  adminCreateMaterial,
  adminDeleteMaterial,
  adminListMaterials,
  adminUpdateMaterial,
} from '@/lib/interior/client/api'
import { slugifyText } from '@/lib/interior/client/formatters'
import { STUDIO_MATERIAL_SWATCH_ASSETS } from '@/lib/interior/client/studio-assets'
import { StudioAssetPicker } from '@/components/admin/studio-asset-picker'
import type {
  AdminMaterialDto,
  MaterialCategory,
  ProductTier,
} from '@/lib/interior/client/types'

export default function AdminInteriorMaterialsPage() {
  const [materials, setMaterials] = useState<AdminMaterialDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState<MaterialCategory>('CORE')
  const [tier, setTier] = useState<ProductTier | ''>('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [sortOrder, setSortOrder] = useState(0)
  const [swatchUrl, setSwatchUrl] = useState('')
  const [swatchAssetId, setSwatchAssetId] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setMaterials(await adminListMaterials())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load materials.')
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
    setCategory('CORE')
    setTier('')
    setDescription('')
    setIsActive(true)
    setSortOrder(materials.length)
    setSwatchUrl('')
    setSwatchAssetId('')
  }

  const startEdit = (m: AdminMaterialDto) => {
    setEditingId(m.id)
    setName(m.name)
    setSlug(m.slug)
    setCategory(m.category)
    setTier(m.tier || '')
    setDescription(m.description)
    setIsActive(m.isActive)
    setSortOrder(m.sortOrder)
    setSwatchUrl(m.image?.secureUrl || '')
    setSwatchAssetId(m.image?.staticAssetId || '')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugifyText(name),
      category,
      tier: tier || null,
      description: description.trim(),
      image: swatchUrl
        ? {
            storageProvider: 'LOCAL_STATIC',
            cloudinaryPublicId: null,
            staticAssetId: swatchAssetId || null,
            secureUrl: swatchUrl,
            altText: name.trim(),
          }
        : null,
      isActive,
      sortOrder: Number(sortOrder) || 0,
    }
    try {
      if (editingId) {
        await adminUpdateMaterial(editingId, payload)
      } else {
        await adminCreateMaterial(payload)
      }
      resetForm()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save material.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this material?')) return
    try {
      await adminDeleteMaterial(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete material.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">CATALOGUE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">Materials</h1>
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
              {editingId ? 'Edit Material' : 'Add Material'}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                {MATERIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as ProductTier | '')}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">None</option>
                {PRODUCT_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <StudioAssetPicker
            label="Material Swatch (Local WebP)"
            assets={STUDIO_MATERIAL_SWATCH_ASSETS}
            selectedUrl={swatchUrl}
            aspect="1/1"
            onSelect={(asset) => {
              setSwatchUrl(asset.src)
              setSwatchAssetId(asset.id)
            }}
            onClear={() => {
              setSwatchUrl('')
              setSwatchAssetId('')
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
            <span>{saving ? 'Saving…' : editingId ? 'Update Material' : 'Create Material'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading materials…</div>
          ) : materials.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No materials configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Material</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {materials.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <strong className="block text-foreground">{m.name}</strong>
                        <span className="font-mono text-[10px] text-muted-foreground">{m.slug}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.category}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                            m.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {m.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          className="p-1.5 rounded-lg hover:bg-muted text-foreground cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(m.id)}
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
