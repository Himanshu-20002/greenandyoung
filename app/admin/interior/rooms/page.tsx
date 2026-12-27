'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Upload, Edit3 } from 'lucide-react'
import { DIMENSION_UNITS } from '@/lib/interior/constants'
import {
  adminCreateRoom,
  adminDeleteRoom,
  adminListRooms,
  adminUpdateRoom,
  adminUploadCatalogueImage,
} from '@/lib/interior/client/api'
import { slugifyText } from '@/lib/interior/client/formatters'
import { STUDIO_ROOM_COVER_ASSETS } from '@/lib/interior/client/studio-assets'
import { StudioAssetPicker } from '@/components/admin/studio-asset-picker'
import type { AdminRoomCategoryDto, DimensionUnit } from '@/lib/interior/client/types'

export default function AdminInteriorRoomsPage() {
  const [rooms, setRooms] = useState<AdminRoomCategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [defaultDimensionUnit, setDefaultDimensionUnit] = useState<DimensionUnit>('SQFT')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [imageUrl, setImageUrl] = useState('')
  const [imagePublicId, setImagePublicId] = useState('')
  const [imageStaticAssetId, setImageStaticAssetId] = useState('')
  const [imageProvider, setImageProvider] = useState<'CLOUDINARY' | 'LOCAL_STATIC'>('CLOUDINARY')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setRooms(await adminListRooms())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rooms.')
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
    setDefaultDimensionUnit('SQFT')
    setSortOrder(rooms.length)
    setIsActive(true)
    setImageUrl('')
    setImagePublicId('')
    setImageStaticAssetId('')
    setImageProvider('CLOUDINARY')
  }

  const startEdit = (room: AdminRoomCategoryDto) => {
    setEditingId(room.id)
    setName(room.name)
    setSlug(room.slug)
    setDescription(room.description)
    setDefaultDimensionUnit(room.defaultDimensionUnit)
    setSortOrder(room.sortOrder)
    setIsActive(room.isActive)
    setImageUrl(room.image?.secureUrl || '')
    setImagePublicId(room.image?.cloudinaryPublicId || '')
    setImageStaticAssetId(room.image?.staticAssetId || '')
    setImageProvider(room.image?.storageProvider === 'LOCAL_STATIC' ? 'LOCAL_STATIC' : 'CLOUDINARY')
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await adminUploadCatalogueImage(file, 'catalog')
      setImageUrl(uploaded.url)
      setImagePublicId(uploaded.publicId)
      setImageStaticAssetId('')
      setImageProvider('CLOUDINARY')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugifyText(name),
      description: description.trim(),
      defaultDimensionUnit,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      image: imageUrl
        ? imageProvider === 'LOCAL_STATIC'
          ? {
              storageProvider: 'LOCAL_STATIC',
              cloudinaryPublicId: null,
              staticAssetId: imageStaticAssetId || null,
              secureUrl: imageUrl,
              altText: name.trim(),
            }
          : {
              storageProvider: 'CLOUDINARY',
              cloudinaryPublicId: imagePublicId || imageUrl,
              staticAssetId: null,
              secureUrl: imageUrl,
              altText: name.trim(),
            }
        : null,
    }

    try {
      if (editingId) {
        await adminUpdateRoom(editingId, payload)
      } else {
        await adminCreateRoom(payload)
      }
      resetForm()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save room category.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this room category?')) return
    setError(null)
    try {
      await adminDeleteRoom(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete room.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">CATALOGUE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">Room Categories</h1>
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
              {editingId ? 'Edit Room Category' : 'Add Room Category'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-muted-foreground hover:text-foreground">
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
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Default Unit</label>
              <select
                value={defaultDimensionUnit}
                onChange={(e) => setDefaultDimensionUnit(e.target.value as DimensionUnit)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                {DIMENSION_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Sort Order</label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <StudioAssetPicker
            label="Select Studio Room Cover (Local WebP)"
            assets={STUDIO_ROOM_COVER_ASSETS}
            selectedUrl={imageUrl}
            onSelect={(asset) => {
              setImageUrl(asset.src)
              setImageStaticAssetId(asset.id)
              setImagePublicId('')
              setImageProvider('LOCAL_STATIC')
            }}
            onClear={() => {
              setImageUrl('')
              setImageStaticAssetId('')
              setImagePublicId('')
            }}
          />

          <div>
            <label className="block text-xs text-muted-foreground mb-1">Or Upload Custom Cover (Cloudinary)</label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-accent" />
              <span>{uploading ? 'Uploading…' : 'Upload Image'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageUpload} />
            </label>
            {imageUrl && (
              <p className="text-[11px] text-muted-foreground mt-1 truncate">{imageUrl}</p>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <span>Active (visible in customer Studio)</span>
          </label>

          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving…' : editingId ? 'Update Room' : 'Create Room'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading room categories…</div>
          ) : rooms.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No room categories configured yet. Create your first room on the left.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rooms.map((r) => (
                    <tr key={r.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <strong className="block text-foreground">{r.name}</strong>
                        <span className="font-mono text-[10px] text-muted-foreground">{r.slug}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{r.defaultDimensionUnit}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.sortOrder}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                            r.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {r.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(r)}
                          className="p-1.5 rounded-lg hover:bg-muted text-foreground cursor-pointer"
                          aria-label={`Edit ${r.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(r.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                          aria-label={`Delete ${r.name}`}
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
