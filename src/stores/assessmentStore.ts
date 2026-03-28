import { create } from 'zustand'
import { db } from '../lib/db'
import type { Assessment, AssessmentItem, AssessmentVersion, TimeUnit } from '../types'

function createItem(parentId?: string, order = 0): AssessmentItem {
  return {
    id: crypto.randomUUID(),
    parentId,
    title: '',
    description: '',
    value: undefined,
    unit: 'hours' as TimeUnit,
    order,
  }
}

interface AssessmentState {
  assessments: Assessment[]
  current: Assessment | null
  isDirty: boolean        // локальный: не сохранено в IndexedDB
  isCloudDirty: boolean   // облачный: не синхронизировано с Drive
  saving: boolean
  preRestoreSnapshot: Assessment | null

  loadAssessments: (projectId: string) => Promise<void>
  loadAssessment: (id: string) => Promise<void>
  createAssessment: (projectId: string, name: string, folderId?: string) => Promise<Assessment>
  saveCurrentToDb: () => Promise<void>
  deleteAssessment: (id: string) => Promise<void>
  importFromCloud: (assessments: Assessment[]) => Promise<void>
  exportAllFromDb: () => Promise<Assessment[]>

  // Item operations
  addItem: (parentId?: string) => void
  addSubItem: (parentId: string) => void
  updateItem: (id: string, updates: Partial<AssessmentItem>) => void
  deleteItem: (id: string) => void
  moveItem: (activeId: string, overId: string) => void

  // Version history
  saveVersionToDb: (assessment: Assessment) => Promise<void>
  restoreVersion: (version: AssessmentVersion) => void
  undoRestore: () => void

  renameAssessment: (id: string, name: string) => Promise<void>
  updateCurrentDescription: (description: string) => void

  markDirty: () => void
  markClean: () => void
  markCloudClean: (updated?: Assessment) => void
}

export const useAssessmentStore = create<AssessmentState>((set, get) => ({
  assessments: [],
  current: null,
  isDirty: false,
  isCloudDirty: false,
  saving: false,
  preRestoreSnapshot: null,

  loadAssessments: async (projectId) => {
    const assessments = await db.assessments
      .where('projectId')
      .equals(projectId)
      .sortBy('createdAt')
    set({ assessments: assessments.reverse() })
  },

  loadAssessment: async (id) => {
    const assessment = await db.assessments.get(id)
    const isCloudDirty = assessment
      ? !assessment.cloudSyncedAt || assessment.updatedAt > assessment.cloudSyncedAt
      : false
    set({ current: assessment ?? null, isDirty: false, isCloudDirty, preRestoreSnapshot: null })
  },

  createAssessment: async (projectId, name, folderId) => {
    const firstItem = createItem(undefined, 0)
    const assessment: Assessment = {
      id: crypto.randomUUID(),
      projectId,
      folderId,
      name,
      description: '',
      items: [firstItem],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await db.assessments.add(assessment)
    set((state) => ({
      assessments: [assessment, ...state.assessments],
      current: assessment,
      isCloudDirty: true,
    }))
    return assessment
  },

  saveCurrentToDb: async () => {
    const { current } = get()
    if (!current) return
    set({ saving: true })
    const updated = { ...current, updatedAt: Date.now() }
    await db.assessments.put(updated)
    set({ current: updated, isDirty: false, saving: false })
  },

  deleteAssessment: async (id) => {
    await db.assessments.delete(id)
    set((state) => ({
      assessments: state.assessments.filter((a) => a.id !== id),
      current: state.current?.id === id ? null : state.current,
    }))
  },

  importFromCloud: async (assessments) => {
    for (const a of assessments) {
      await db.assessments.put(a)
    }
    set({ assessments })
  },

  exportAllFromDb: async () => {
    return db.assessments.toArray()
  },

  addItem: (parentId) => {
    const { current } = get()
    if (!current) return
    const siblings = current.items.filter((i) => i.parentId === parentId)
    const newItem = createItem(parentId, siblings.length)
    set({
      current: { ...current, items: [...current.items, newItem] },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  addSubItem: (parentId) => {
    const { current } = get()
    if (!current) return
    const siblings = current.items.filter((i) => i.parentId === parentId)
    const newItem = createItem(parentId, siblings.length)
    set({
      current: { ...current, items: [...current.items, newItem] },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  updateItem: (id, updates) => {
    const { current } = get()
    if (!current) return
    set({
      current: {
        ...current,
        items: current.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
      },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  deleteItem: (id) => {
    const { current } = get()
    if (!current) return
    const toDelete = new Set([id])
    let changed = true
    while (changed) {
      changed = false
      for (const item of current.items) {
        if (item.parentId && toDelete.has(item.parentId) && !toDelete.has(item.id)) {
          toDelete.add(item.id)
          changed = true
        }
      }
    }
    set({
      current: {
        ...current,
        items: current.items.filter((i) => !toDelete.has(i.id)),
      },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  moveItem: (activeId, overId) => {
    const { current } = get()
    if (!current || activeId === overId) return

    const items = [...current.items]
    const activeIdx = items.findIndex((i) => i.id === activeId)
    const overIdx = items.findIndex((i) => i.id === overId)
    if (activeIdx === -1 || overIdx === -1) return

    const activeItem = items[activeIdx]
    const overItem = items[overIdx]

    if (activeItem.parentId !== overItem.parentId) return

    items.splice(activeIdx, 1)
    items.splice(overIdx, 0, activeItem)

    const parentId = activeItem.parentId
    let order = 0
    const reordered = items.map((item) => {
      if (item.parentId === parentId || (!item.parentId && !parentId)) {
        return { ...item, order: order++ }
      }
      return item
    })

    set({ current: { ...current, items: reordered }, isDirty: true, isCloudDirty: true })
  },

  saveVersionToDb: async (assessment) => {
    const version: AssessmentVersion = {
      id: crypto.randomUUID(),
      assessmentId: assessment.id,
      snapshot: { ...assessment },
      syncedAt: Date.now(),
    }
    await db.versions.add(version)
  },

  restoreVersion: (version) => {
    const { current } = get()
    set({
      preRestoreSnapshot: current,
      current: { ...version.snapshot },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  undoRestore: () => {
    const { preRestoreSnapshot } = get()
    if (!preRestoreSnapshot) return
    set({
      current: preRestoreSnapshot,
      preRestoreSnapshot: null,
      isDirty: true,
      isCloudDirty: true,
    })
  },

  renameAssessment: async (id, name) => {
    const patch = { name, updatedAt: Date.now() }
    await db.assessments.update(id, patch)
    set((state) => ({
      assessments: state.assessments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      current: state.current?.id === id ? { ...state.current, ...patch } : state.current,
      isCloudDirty: state.current?.id === id ? true : state.isCloudDirty,
      isDirty: state.current?.id === id ? true : state.isDirty,
    }))
  },

  updateCurrentDescription: (description) => {
    const { current } = get()
    if (!current) return
    set({
      current: { ...current, description },
      isDirty: true,
      isCloudDirty: true,
    })
  },

  markDirty: () => set({ isDirty: true, isCloudDirty: true }),
  markClean: () => set({ isDirty: false }),
  markCloudClean: (updated) =>
    set((state) => ({
      current: updated ?? state.current,
      isCloudDirty: false,
      isDirty: false,
      preRestoreSnapshot: null,
    })),
}))

// Calculate total hours for an assessment
export function calcTotalHours(items: AssessmentItem[]): number {
  const rootItems = items.filter((i) => !i.parentId)
  let total = 0
  for (const item of rootItems) {
    total += calcItemHours(item, items)
  }
  return total
}

function calcItemHours(item: AssessmentItem, all: AssessmentItem[]): number {
  const children = all.filter((i) => i.parentId === item.id)
  if (children.length > 0) {
    return children.reduce((sum, child) => sum + calcItemHours(child, all), 0)
  }
  if (!item.value) return 0
  switch (item.unit) {
    case 'minutes':
      return item.value / 60
    case 'hours':
      return item.value
    case 'days':
      return item.value * 8
  }
}
