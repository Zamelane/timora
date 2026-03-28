import Dexie, { type Table } from 'dexie'
import type { Project, Folder, Assessment, AssessmentVersion } from '../types'

export class AppDatabase extends Dexie {
  projects!: Table<Project>
  folders!: Table<Folder>
  assessments!: Table<Assessment>
  versions!: Table<AssessmentVersion>

  constructor() {
    super('TimoraDB')

    this.version(1).stores({
      projects: 'id, name, createdAt, updatedAt',
      folders: 'id, projectId, parentFolderId, name, createdAt',
      assessments: 'id, projectId, folderId, name, createdAt, updatedAt',
    })

    this.version(2).stores({
      versions: 'id, assessmentId, syncedAt',
    })
  }
}

export const db = new AppDatabase()
