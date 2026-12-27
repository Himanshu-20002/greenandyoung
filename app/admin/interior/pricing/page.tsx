'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useSessionContext } from '@/components/session-provider'
import {
  adminCreatePricingRule,
  adminCreatePricingVersion,
  adminDeletePricingRule,
  adminListPricingRules,
  adminListPricingVersions,
  adminListProducts,
  adminPublishPricingVersion,
  adminUpdatePricingRule,
} from '@/lib/interior/client/api'
import {
  formatPaiseToInr,
  parseRupeesToPaise,
  PRICING_METHOD_LABELS,
} from '@/lib/interior/client/formatters'
import type {
  AdminPricingRuleDto,
  AdminPricingVersionDto,
  AdminProductDto,
} from '@/lib/interior/client/types'

export default function AdminInteriorPricingPage() {
  const { session } = useSessionContext()
  const isSuperAdmin =
    session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'ADMIN'

  const [versions, setVersions] = useState<AdminPricingVersionDto[]>([])
  const [products, setProducts] = useState<AdminProductDto[]>([])
  const [selectedVersionId, setSelectedVersionId] = useState<string>('')
  const [rules, setRules] = useState<AdminPricingRuleDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // New version form
  const [vName, setVName] = useState('')
  const [vNumber, setVNumber] = useState(1)
  const [vFrom, setVFrom] = useState(() => new Date().toISOString().slice(0, 10))
  const [vNotes, setVNotes] = useState('')

  // New rule form (human enters INR; stored strictly as integer paise)
  const [ruleProductId, setRuleProductId] = useState('')
  const [rateInr, setRateInr] = useState('')
  const [minChargeInr, setMinChargeInr] = useState('')

  const loadBase = async () => {
    setLoading(true)
    setError(null)
    try {
      const [vList, pList] = await Promise.all([
        adminListPricingVersions(),
        adminListProducts(),
      ])
      setVersions(vList)
      setProducts(pList)
      if (vList.length > 0) {
        const nextV = selectedVersionId || vList[0].id
        setSelectedVersionId(nextV)
        setVNumber((vList[0].versionNumber || 0) + 1)
      }
      if (!ruleProductId && pList.length > 0) setRuleProductId(pList[0].id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pricing data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadBase()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedVersionId) {
      setRules([])
      return
    }
    adminListPricingRules(selectedVersionId)
      .then(setRules)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load rules.'))
  }, [selectedVersionId])

  const selectedVersion = versions.find((v) => v.id === selectedVersionId) || null
  const isImmutable =
    selectedVersion?.status === 'PUBLISHED' || selectedVersion?.status === 'SUPERSEDED'
  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const created = await adminCreatePricingVersion({
        name: vName.trim(),
        versionNumber: Number(vNumber),
        effectiveFrom: new Date(vFrom).toISOString(),
        notes: vNotes.trim() || null,
      })
      setVName('')
      setVNotes('')
      await loadBase()
      setSelectedVersionId(created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create draft pricing version.')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVersionId || !ruleProductId) return
    const prod = productById.get(ruleProductId)
    if (!prod) return

    const ratePaise =
      prod.pricingMethod === 'CUSTOM_QUOTE' ? null : parseRupeesToPaise(rateInr)
    if (prod.pricingMethod !== 'CUSTOM_QUOTE' && (ratePaise === null || ratePaise <= 0)) {
      setError('Enter a positive INR rate (converted to integer paise).')
      return
    }
    const minChargePaise = minChargeInr.trim() ? parseRupeesToPaise(minChargeInr) : null

    setSaving(true)
    setError(null)
    try {
      await adminCreatePricingRule({
        pricingVersionId: selectedVersionId,
        productId: prod.id,
        pricingMethod: prod.pricingMethod,
        ratePaise,
        minChargePaise,
        currency: 'INR',
        status: 'DRAFT',
      })
      setRateInr('')
      setMinChargeInr('')
      setRules(await adminListPricingRules(selectedVersionId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create pricing rule.')
    } finally {
      setSaving(false)
    }
  }

  const handleApproveRule = async (ruleId: string) => {
    setError(null)
    try {
      await adminUpdatePricingRule(ruleId, { status: 'APPROVED' })
      setRules(await adminListPricingRules(selectedVersionId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to approve pricing rule.')
    }
  }

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('Remove this draft pricing rule?')) return
    setError(null)
    try {
      await adminDeletePricingRule(ruleId)
      setRules(await adminListPricingRules(selectedVersionId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete rule.')
    }
  }

  const handlePublishVersion = async () => {
    if (!selectedVersion) return
    if (
      !confirm(
        `Publish rate card v${selectedVersion.versionNumber} (${selectedVersion.name})? Published versions become immutable.`
      )
    ) {
      return
    }
    setSaving(true)
    setError(null)
    try {
      await adminPublishPricingVersion(selectedVersion.id)
      await loadBase()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish pricing version.')
    } finally {
      setSaving(false)
    }
  }

  const pricedProductIds = new Set(rules.map((r) => r.productId))
  const unpricedPublishedCount = products.filter(
    (p) => p.isPublished && !pricedProductIds.has(p.id)
  ).length

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">PRICING GOVERNANCE</p>
        <h1 className="font-serif text-2xl font-bold text-foreground">
          Pricing Versions &amp; Rate Cards
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Rates are entered in INR and persisted strictly as integer paise. Only Super Admin may
          approve rules and publish versions.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Versions List & Create Draft */}
        <div className="xl:col-span-4 space-y-5">
          <div className="p-5 rounded-2xl border border-border bg-card space-y-3">
            <h2 className="font-serif text-base font-bold text-foreground">Rate Card Versions</h2>
            {loading ? (
              <p className="text-xs text-muted-foreground">Loading versions…</p>
            ) : versions.length === 0 ? (
              <p className="text-xs text-muted-foreground">No pricing versions created yet.</p>
            ) : (
              <div className="space-y-2">
                {versions.map((v) => {
                  const active = v.id === selectedVersionId
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVersionId(v.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-accent bg-accent/10'
                          : 'border-border bg-background hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs text-foreground">
                          v{v.versionNumber} · {v.name}
                        </strong>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-muted text-foreground">
                          {v.status}
                        </span>
                      </div>
                      <span className="block text-[10px] text-muted-foreground mt-1">
                        Effective from {new Date(v.effectiveFrom).toLocaleDateString('en-IN')}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={handleCreateVersion}
            className="p-5 rounded-2xl border border-border bg-card space-y-3"
          >
            <h3 className="font-serif text-sm font-bold text-foreground">Create Draft Version</h3>
            <input
              required
              value={vName}
              onChange={(e) => setVName(e.target.value)}
              placeholder="e.g. Q1 2026 Standard Rate Card"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                value={vNumber}
                onChange={(e) => setVNumber(Number(e.target.value) || 1)}
                placeholder="Version #"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              />
              <input
                type="date"
                required
                value={vFrom}
                onChange={(e) => setVFrom(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              />
            </div>
            <input
              value={vNotes}
              onChange={(e) => setVNotes(e.target.value)}
              placeholder="Optional governance notes"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Draft</span>
            </button>
          </form>
        </div>

        {/* Right: Selected Version Rules */}
        <div className="xl:col-span-8 space-y-5">
          {!selectedVersion ? (
            <div className="p-8 rounded-2xl border border-border bg-card text-center text-sm text-muted-foreground">
              Select or create a draft pricing version to manage product rules.
            </div>
          ) : (
            <>
              <div className="p-5 rounded-2xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-lg font-bold text-foreground">
                      v{selectedVersion.versionNumber} · {selectedVersion.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-accent/15 text-accent">
                      {selectedVersion.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {rules.length} rules configured · {unpricedPublishedCount} published products
                    currently unpriced in this version
                  </p>
                </div>

                {isImmutable ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-xs text-muted-foreground">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Immutable Version</span>
                  </span>
                ) : isSuperAdmin ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handlePublishVersion()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Publish Version</span>
                  </button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Super Admin required to publish
                  </span>
                )}
              </div>

              {!isImmutable && (
                <form
                  onSubmit={handleCreateRule}
                  className="p-5 rounded-2xl border border-border bg-card grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-muted-foreground mb-1">Product *</label>
                    <select
                      required
                      value={ruleProductId}
                      onChange={(e) => setRuleProductId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({PRICING_METHOD_LABELS[p.pricingMethod]})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Rate (INR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={rateInr}
                      onChange={(e) => setRateInr(e.target.value)}
                      placeholder="e.g. 1850"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">
                      Min Charge (INR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={minChargeInr}
                      onChange={(e) => setMinChargeInr(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                    />
                  </div>
                  <div className="sm:col-span-4 flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-muted-foreground">
                      Paise preview:{' '}
                      {rateInr.trim() ? `${parseRupeesToPaise(rateInr) ?? 'Invalid'} paise` : '—'}
                    </span>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-foreground text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Draft Rule</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                {rules.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    No pricing rules in this version yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-3">Product</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Rate (INR / Paise)</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {rules.map((r) => (
                          <tr key={r.id} className="hover:bg-muted/30">
                            <td className="px-4 py-3 font-medium text-foreground">
                              {productById.get(r.productId)?.name || r.productId}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {PRICING_METHOD_LABELS[r.pricingMethod]}
                            </td>
                            <td className="px-4 py-3">
                              <strong className="block text-foreground">
                                {formatPaiseToInr(r.ratePaise)}
                              </strong>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {r.ratePaise !== null ? `${r.ratePaise} paise` : 'CUSTOM_QUOTE'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                                  r.status === 'APPROVED'
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-amber-500/15 text-amber-500'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2">
                              {!isImmutable && isSuperAdmin && r.status !== 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => void handleApproveRule(r.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/15 text-emerald-500 hover:bg-emerald-600/25 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              )}
                              {!isImmutable && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteRule(r.id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                  aria-label="Delete rule"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
