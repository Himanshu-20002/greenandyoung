'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createGuestProjectApi,
  fetchGuestProjectApi,
  InteriorClientError,
  patchGuestProjectApi,
  submitQuotationApi,
} from '@/lib/interior/client/api'
import type {
  ClientCustomerProject,
  ClientProjectRoom,
  ClientProjectSelection,
  ProjectBundleResponse,
  ProjectEstimateResult,
  QuotationSubmissionResponse,
} from '@/lib/interior/client/types'

/**
 * Only non-sensitive project reference metadata is stored in localStorage.
 * The guest authentication token (`gy_studio_token`) is HttpOnly and NEVER accessed by JS.
 */
const STORAGE_PROJECT_REF_KEY = 'gy_studio_project_ref'
const STORAGE_CONFIRMATION_KEY = 'gy_studio_last_confirmation'

export interface StoredProjectRef {
  projectId: string
  projectCode: string
}

export interface StoredConfirmationMeta {
  projectId: string
  projectCode: string
  quotationReference: string
  submittedAt: string
}

export function readStoredProjectRef(): StoredProjectRef | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_PROJECT_REF_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredProjectRef>
    if (typeof parsed.projectId === 'string' && typeof parsed.projectCode === 'string') {
      return { projectId: parsed.projectId, projectCode: parsed.projectCode }
    }
    return null
  } catch {
    return null
  }
}

export function writeStoredProjectRef(ref: StoredProjectRef): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_PROJECT_REF_KEY, JSON.stringify(ref))
  } catch {
    // Ignore quota/storage errors
  }
}

export function clearStoredProjectRef(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_PROJECT_REF_KEY)
    window.localStorage.removeItem(STORAGE_CONFIRMATION_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function readStoredConfirmation(): StoredConfirmationMeta | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_CONFIRMATION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredConfirmationMeta>
    if (
      typeof parsed.projectId === 'string' &&
      typeof parsed.quotationReference === 'string'
    ) {
      return {
        projectId: parsed.projectId,
        projectCode: parsed.projectCode || '',
        quotationReference: parsed.quotationReference,
        submittedAt: parsed.submittedAt || '',
      }
    }
    return null
  } catch {
    return null
  }
}

export function writeStoredConfirmation(meta: StoredConfirmationMeta): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_CONFIRMATION_KEY, JSON.stringify(meta))
  } catch {
    // Ignore storage errors
  }
}

interface InteriorProjectContextValue {
  project: ClientCustomerProject | null
  rooms: ClientProjectRoom[]
  selections: ClientProjectSelection[]
  estimate: ProjectEstimateResult | null
  confirmation: StoredConfirmationMeta | null
  loading: boolean
  saving: boolean
  accessDenied: boolean
  error: string | null
  isLocked: boolean
  refreshProject: (explicitProjectId?: string) => Promise<ProjectBundleResponse | null>
  createProject: (payload: Parameters<typeof createGuestProjectApi>[0]) => Promise<ProjectBundleResponse>
  patchProject: (payload: Record<string, unknown>) => Promise<ProjectBundleResponse>
  submitQuotation: (payload: {
    customerName: string
    phone: string
    email?: string | null
    preferredContactMethod: string
    notes?: string | null
  }) => Promise<QuotationSubmissionResponse>
  resetLocalProject: () => void
}

const InteriorProjectContext = createContext<InteriorProjectContextValue | null>(null)

export function InteriorProjectProvider({ children }: { children: React.ReactNode }) {
  const [project, setProject] = useState<ClientCustomerProject | null>(null)
  const [rooms, setRooms] = useState<ClientProjectRoom[]>([])
  const [selections, setSelections] = useState<ClientProjectSelection[]>([])
  const [estimate, setEstimate] = useState<ProjectEstimateResult | null>(null)
  const [confirmation, setConfirmation] = useState<StoredConfirmationMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const applyBundle = useCallback((bundle: ProjectBundleResponse) => {
    setProject(bundle.project)
    setRooms(bundle.rooms)
    setSelections(bundle.selections)
    setEstimate(bundle.estimate)
    setAccessDenied(false)
    setError(null)
    writeStoredProjectRef({
      projectId: bundle.project.id,
      projectCode: bundle.project.projectCode,
    })
  }, [])

  const refreshProject = useCallback(
    async (explicitProjectId?: string): Promise<ProjectBundleResponse | null> => {
      const targetId = explicitProjectId || readStoredProjectRef()?.projectId
      if (!targetId) {
        setLoading(false)
        return null
      }

      setLoading(true)
      setError(null)
      try {
        const bundle = await fetchGuestProjectApi(targetId)
        applyBundle(bundle)
        const storedConf = readStoredConfirmation()
        if (storedConf && storedConf.projectId === bundle.project.id) {
          setConfirmation(storedConf)
        }
        return bundle
      } catch (err) {
        if (err instanceof InteriorClientError && (err.status === 401 || err.status === 403)) {
          setAccessDenied(true)
          setProject(null)
          setRooms([])
          setSelections([])
          setEstimate(null)
          setError('Your previous project session could not be verified in this browser.')
          return null
        }
        setError(
          err instanceof Error ? err.message : 'Unable to load your interior project right now.'
        )
        return null
      } finally {
        setLoading(false)
      }
    },
    [applyBundle]
  )

  useEffect(() => {
    void refreshProject()
  }, [refreshProject])

  const createProject = useCallback(
    async (payload: Parameters<typeof createGuestProjectApi>[0]) => {
      setSaving(true)
      setError(null)
      try {
        const bundle = await createGuestProjectApi(payload)
        setConfirmation(null)
        applyBundle(bundle)
        return bundle
      } finally {
        setSaving(false)
      }
    },
    [applyBundle]
  )

  const patchProject = useCallback(
    async (payload: Record<string, unknown>) => {
      const targetId = project?.id || readStoredProjectRef()?.projectId
      if (!targetId) {
        throw new InteriorClientError(
          400,
          'NO_ACTIVE_PROJECT',
          'Please set up your property details first.'
        )
      }
      setSaving(true)
      setError(null)
      try {
        const bundle = await patchGuestProjectApi(targetId, payload)
        applyBundle(bundle)
        return bundle
      } catch (err) {
        if (err instanceof InteriorClientError && err.code === 'PROJECT_LOCKED') {
          await refreshProject(targetId)
        }
        throw err
      } finally {
        setSaving(false)
      }
    },
    [applyBundle, project?.id, refreshProject]
  )

  const submitQuotation = useCallback(
    async (payload: {
      customerName: string
      phone: string
      email?: string | null
      preferredContactMethod: string
      notes?: string | null
    }) => {
      const targetId = project?.id || readStoredProjectRef()?.projectId
      if (!targetId) {
        throw new InteriorClientError(
          400,
          'NO_ACTIVE_PROJECT',
          'No active project found to submit.'
        )
      }
      setSaving(true)
      setError(null)
      try {
        const res = await submitQuotationApi({
          projectId: targetId,
          ...payload,
        })
        const meta: StoredConfirmationMeta = {
          projectId: targetId,
          projectCode: project?.projectCode || readStoredProjectRef()?.projectCode || '',
          quotationReference: res.quotationReference,
          submittedAt: res.quotation.createdAt || new Date().toISOString(),
        }
        writeStoredConfirmation(meta)
        setConfirmation(meta)
        await refreshProject(targetId)
        return res
      } finally {
        setSaving(false)
      }
    },
    [project?.id, project?.projectCode, refreshProject]
  )

  const resetLocalProject = useCallback(() => {
    clearStoredProjectRef()
    setProject(null)
    setRooms([])
    setSelections([])
    setEstimate(null)
    setConfirmation(null)
    setAccessDenied(false)
    setError(null)
  }, [])

  const isLocked =
    project?.status === 'QUOTATION_SUBMITTED' || project?.status === 'ARCHIVED'

  const contextValue = useMemo<InteriorProjectContextValue>(
    () => ({
      project,
      rooms,
      selections,
      estimate,
      confirmation,
      loading,
      saving,
      accessDenied,
      error,
      isLocked,
      refreshProject,
      createProject,
      patchProject,
      submitQuotation,
      resetLocalProject,
    }),
    [
      project,
      rooms,
      selections,
      estimate,
      confirmation,
      loading,
      saving,
      accessDenied,
      error,
      isLocked,
      refreshProject,
      createProject,
      patchProject,
      submitQuotation,
      resetLocalProject,
    ]
  )

  return (
    <InteriorProjectContext.Provider value={contextValue}>
      {children}
    </InteriorProjectContext.Provider>
  )
}

export function useInteriorProject() {
  const ctx = useContext(InteriorProjectContext)
  if (!ctx) {
    throw new Error('useInteriorProject must be used within InteriorProjectProvider')
  }
  return ctx
}
