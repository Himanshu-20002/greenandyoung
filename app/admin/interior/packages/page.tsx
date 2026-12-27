'use client'

import React, { useEffect, useState } from 'react'
import { Edit3, Plus, Trash2 } from 'lucide-react'
import {
  adminCreatePackage,
  adminDeletePackage,
  adminListPackages,
  adminUpdatePackage,
} from '@/lib/interior/client/api'
import { slugifyText } from '@/lib/interior/client/formatters'
import type { AdminPackageDto } from '@/lib/interior/client/types'

export default function AdminInteriorPackagesPage() {
  const [packages, setPackages] = useState<AdminPackageDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [sortOrder, setSortOrder] = useState(0)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setPackages(await adminListPackages())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load packages.')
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
    setIsActive(true)
    setSortOrder(packages.length)
  }

  const startEdit = (pkg: AdminPackageDto) => {
    setEditingId(pkg.id)
    setName(pkg.name)
    setSlug(pkg.slug)
    setDescription(pkg.description)
    setIsActive(pkg.isActive)
    setSortOrder(pkg.sortOrder)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugifyText(name),
      description: description.trim(),
      isActive,
      sortOrder: Number(sortOrder) || 0,
    }
    try {
      if (editingId) {
        await adminUpdatePackage(editingId, payload)
      } else {
        await adminCreatePackage(payload)
      }
      resetForm()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save package.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Soft-delete this interior package?')) return
    try {
      await adminDeletePackage(id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete package.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">CATALOGUE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">Interior Packages</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Curated package collections. Package discounts are not configured in the current pricing
          schema.
        </p>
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
              {editingId ? 'Edit Package' : 'Create Package'}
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
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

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
            <span>{saving ? 'Saving…' : editingId ? 'Update Package' : 'Create Package'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-border bg-card overflow-hidden">
          {loading ? (
            <div className="p-6 text-sm text-muted-foreground">Loading packages…</div>
          ) : packages.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No interior packages created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {packages.map((pkg) => (
                    <tr key={pkg.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <strong className="block text-foreground">{pkg.name}</strong>
                        <span className="text-[11px] text-muted-foreground line-clamp-1">
                          {pkg.description}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                            pkg.isActive
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {pkg.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => startEdit(pkg)}
                          className="p-1.5 rounded-lg hover:bg-muted text-foreground cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(pkg.id)}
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
