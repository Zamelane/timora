import { create } from 'zustand'
import { db } from '../lib/db'
import type { Project, Folder } from '../types'

const PROJECT_COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#3b82f6',
]

interface ProjectState {
  projects: Project[]
  folders: Folder[]
  loading: boolean
  loadProjects: () => Promise<void>
  createProject: (name: string, description?: string) => Promise<Project>
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  createFolder: (projectId: string, name: string, parentFolderId?: string) => Promise<Folder>
  updateFolder: (id: string, updates: Partial<Folder>) => Promise<void>
  deleteFolder: (id: string) => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  folders: [],
  loading: false,

  loadProjects: async () => {
    set({ loading: true })
    const [projects, folders] = await Promise.all([
      db.projects.orderBy('createdAt').reverse().toArray(),
      db.folders.orderBy('createdAt').toArray(),
    ])
    set({ projects, folders, loading: false })
  },

  createProject: async (name, description) => {
    const colorIndex = get().projects.length % PROJECT_COLORS.length
    const project: Project = {
      id: crypto.randomUUID(),
      name,
      description,
      color: PROJECT_COLORS[colorIndex],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await db.projects.add(project)
    set((state) => ({ projects: [project, ...state.projects] }))
    return project
  },

  updateProject: async (id, updates) => {
    const patch = { ...updates, updatedAt: Date.now() }
    await db.projects.update(id, patch)
    set((state) => ({
      projects: state.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  },

  deleteProject: async (id) => {
    await db.projects.delete(id)
    await db.folders.where('projectId').equals(id).delete()
    await db.assessments.where('projectId').equals(id).delete()
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      folders: state.folders.filter((f) => f.projectId !== id),
    }))
  },

  createFolder: async (projectId, name, parentFolderId) => {
    const folder: Folder = {
      id: crypto.randomUUID(),
      projectId,
      parentFolderId,
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    await db.folders.add(folder)
    set((state) => ({ folders: [...state.folders, folder] }))
    return folder
  },

  updateFolder: async (id, updates) => {
    const patch = { ...updates, updatedAt: Date.now() }
    await db.folders.update(id, patch)
    set((state) => ({
      folders: state.folders.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }))
  },

  deleteFolder: async (id) => {
    // Delete folder and all its children recursively
    const allFolders = get().folders
    const toDelete = [id]
    let i = 0
    while (i < toDelete.length) {
      const children = allFolders.filter((f) => f.parentFolderId === toDelete[i])
      children.forEach((c) => toDelete.push(c.id))
      i++
    }
    await Promise.all(toDelete.map((fid) => db.folders.delete(fid)))
    await Promise.all(
      toDelete.map((fid) => db.assessments.where('folderId').equals(fid).delete()),
    )
    set((state) => ({
      folders: state.folders.filter((f) => !toDelete.includes(f.id)),
    }))
  },
}))
