'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, Search, Trash2 } from 'lucide-react'
import { PRICING_METHODS, PRODUCT_TIERS } from '@/lib/interior/constants'
import {
  adminAddProductImage,
  adminCreateProduct,
  adminDeleteProduct,
  adminListFinishes,
  adminListMaterials,
  adminListProducts,
  adminListRooms,
  adminUpdateProduct,
} from '@/lib/interior/client/api'
import { PRICING_METHOD_LABELS, slugifyText } from '@/lib/interior/client/formatters'
import { STUDIO_PRODUCT_CONCEPT_ASSETS } from '@/lib/interior/client/studio-assets'
import { StudioAssetPicker } from '@/components/admin/studio-asset-picker'
import type {
  AdminFinishDto,
  AdminMaterialDto,
  AdminProductDto,
  AdminRoomCategoryDto,
  PricingMethod,
  ProductTier,
} from '@/lib/interior/client/types'

export default function AdminInteriorProductsPage() {
  const [products, setProducts] = useState<AdminProductDto[]>([])
  const [rooms, setRooms] = useState<AdminRoomCategoryDto[]>([])
  const [materials, setMaterials] = useState<AdminMaterialDto[]>([])
  const [finishes, setFinishes] = useState<AdminFinishDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [filterRoom, setFilterRoom] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all')

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [roomCategoryId, setRoomCategoryId] = useState('')
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [sku, setSku] = useState('')
  const [tier, setTier] = useState<ProductTier | ''>('')
  const [description, setDescription] = useState('')
  const [pricingMethod, setPricingMethod] = useState<PricingMethod>('PER_SQFT')
  const [allowedMaterialIds, setAllowedMaterialIds] = useState<string[]>([])
  const [allowedFinishIds, setAllowedFinishIds] = useState<string[]>([])
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPublished, setIsPublished] = useState(false)
  const [sortOrder, setSortOrder] = useState(0)
  const [selectedConceptUrl, setSelectedConceptUrl] = useState('')
  const [selectedConceptId, setSelectedConceptId] = useState('')

  const loadAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, r, m, f] = await Promise.all([
        adminListProducts(),
        adminListRooms(),
        adminListMaterials(),
        adminListFinishes(),
      ])
      setProducts(p)
      setRooms(r)
      setMaterials(m)
      setFinishes(f)
      if (!roomCategoryId && r.length > 0) setRoomCategoryId(r[0].id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setSku('')
    setTier('')
    setDescription('')
    setPricingMethod('PER_SQFT')
    setAllowedMaterialIds([])
    setAllowedFinishIds([])
    setIsFeatured(false)
    setIsPublished(false)
    setSortOrder(products.length)
    setSelectedConceptUrl('')
    setSelectedConceptId('')
  }

  const startEdit = (p: AdminProductDto) => {
    setEditingId(p.id)
    setRoomCategoryId(p.roomCategoryId)
    setName(p.name)
    setSlug(p.slug)
    setSku(p.sku || '')
    setTier(p.tier || '')
    setDescription(p.description)
    setPricingMethod(p.pricingMethod)
    setAllowedMaterialIds(p.allowedMaterialIds || [])
    setAllowedFinishIds(p.allowedFinishIds || [])
    setIsFeatured(p.isFeatured)
    setIsPublished(p.isPublished)
    setSortOrder(p.sortOrder)
  }

  const toggleId = (id: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      roomCategoryId,
      name: name.trim(),
      slug: slug.trim() || slugifyText(name),
      sku: sku.trim() || null,
      tier: tier || null,
      description: description.trim(),
      pricingMethod,
      allowedMaterialIds,
      allowedFinishIds,
      defaultMaterialId: allowedMaterialIds[0] || null,
      defaultFinishId: allowedFinishIds[0] || null,
      isFeatured,
      isPublished,
      sortOrder: Number(sortOrder) || 0,
    }
    try {
      const saved = editingId
        ? await adminUpdateProduct(editingId, payload)
        : await adminCreateProduct(payload)
      if (selectedConceptUrl) {
        await adminAddProductImage(saved.id, {
          storageProvider: 'LOCAL_STATIC',
          cloudinaryPublicId: null,
          staticAssetId: selectedConceptId || null,
          secureUrl: selectedConceptUrl,
          altText: `${saved.name} conceptual design reference`,
          isPrimary: true,
          sortOrder: 0,
        })
      }
      resetForm()
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this product?')) return
    setError(null)
    try {
      await adminDeleteProduct(id)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete product.')
    }
  }

  const roomNameById = useMemo(() => new Map(rooms.map((r) => [r.id, r.name])), [rooms])

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filterRoom && p.roomCategoryId !== filterRoom) return false
      if (filterStatus === 'published' && !p.isPublished) return false
      if (filterStatus === 'draft' && p.isPublished) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        if (
          !p.name.toLowerCase().includes(q) &&
          !(p.sku || '').toLowerCase().includes(q) &&
          !p.slug.toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [filterRoom, filterStatus, products, search])

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">CATALOGUE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">Product Catalogue</h1>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 p-5 rounded-2xl border border-border bg-card space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-foreground">
              {editingId ? 'Edit Product' : 'Create Product'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-muted-foreground">
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Room Category *</label>
            <select
              required
              value={roomCategoryId}
              onChange={(e) => setRoomCategoryId(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="">Select room…</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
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
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Pricing Method *</label>
              <select
                value={pricingMethod}
                onChange={(e) => setPricingMethod(e.target.value as PricingMethod)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                {PRICING_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {PRICING_METHOD_LABELS[pm]}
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

          {materials.length > 0 && (
            <div>
              <span className="block text-xs text-muted-foreground mb-1.5">Allowed Materials</span>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {materials.map((m) => {
                  const selected = allowedMaterialIds.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleId(m.id, allowedMaterialIds, setAllowedMaterialIds)}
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
          )}

          {finishes.length > 0 && (
            <div>
              <span className="block text-xs text-muted-foreground mb-1.5">Allowed Finishes</span>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {finishes.map((f) => {
                  const selected = allowedFinishIds.includes(f.id)
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleId(f.id, allowedFinishIds, setAllowedFinishIds)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                        selected
                          ? 'bg-accent/20 border-accent text-accent'
                          : 'bg-background border-border text-muted-foreground'
                      }`}
                    >
                      {f.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <StudioAssetPicker
            label="Attach Primary Studio Design Concept (Local WebP)"
            assets={STUDIO_PRODUCT_CONCEPT_ASSETS}
            selectedUrl={selectedConceptUrl}
            onSelect={(asset) => {
              setSelectedConceptUrl(asset.src)
              setSelectedConceptId(asset.id)
            }}
            onClear={() => {
              setSelectedConceptUrl('')
              setSelectedConceptId('')
            }}
          />

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Published</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>Featured</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || !roomCategoryId}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving…' : editingId ? 'Update Product' : 'Create Product'}</span>
          </button>
        </form>

        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-grow min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, slug, SKU…"
                className="w-full rounded-xl border border-border bg-card pl-8 pr-3 py-2 text-xs text-foreground"
              />
            </div>
            <select
              value={filterRoom}
              onChange={(e) => setFilterRoom(e.target.value)}
              className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'published' | 'draft')}
              className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            {loading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading products…</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No products match your current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <strong className="block text-foreground">{p.name}</strong>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {p.sku || p.slug}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {roomNameById.get(p.roomCategoryId) || '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {PRICING_METHOD_LABELS[p.pricingMethod]}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                              p.isPublished
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {p.isPublished ? 'PUBLISHED' : 'DRAFT'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="p-1.5 rounded-lg hover:bg-muted text-foreground cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(p.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                            aria-label={`Delete ${p.name}`}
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
    </div>
  )
}
