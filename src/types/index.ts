export interface User {
  id: string
  name: string
  email: string
  picture?: string
  accessToken?: string
  tokenExpiry?: number
}

export interface Project {
  id: string
  name: string
  description?: string
  color?: string
  createdAt: number
  updatedAt: number
}

export interface Folder {
  id: string
  projectId: string
  parentFolderId?: string
  name: string
  createdAt: number
  updatedAt: number
}

export type TimeUnit = 'minutes' | 'hours' | 'days'

export const TIME_UNIT_LABELS: Record<TimeUnit, string> = {
  minutes: 'мин',
  hours: 'ч',
  days: 'д',
}

export interface AssessmentItem {
  id: string
  parentId?: string
  title: string
  description?: string
  value?: number
  unit: TimeUnit
  order: number
}

export interface Assessment {
  id: string
  projectId: string
  folderId?: string
  name: string
  description?: string
  items: AssessmentItem[]
  createdAt: number
  updatedAt: number
  cloudSyncedAt?: number
}

export interface CloudSyncMeta {
  lastSync: number
  driveFileId?: string
}

export interface AssessmentVersion {
  id: string
  assessmentId: string
  snapshot: Assessment
  syncedAt: number
}
