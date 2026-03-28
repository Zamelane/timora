// Google Drive App Data API
// Scope: https://www.googleapis.com/auth/drive.appdata
// Файлы хранятся в скрытой папке приложения, недоступной пользователю

const DRIVE_API = 'https://www.googleapis.com/drive/v3'
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3'

export class GoogleDriveService {
  private accessToken: string

  constructor(accessToken: string) {
    this.accessToken = accessToken
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
    }
  }

  async listFiles(): Promise<{ id: string; name: string; modifiedTime: string }[]> {
    const res = await fetch(
      `${DRIVE_API}/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)`,
      { headers: this.headers() },
    )
    if (!res.ok) throw new Error(`Drive list error: ${res.status}`)
    const data = await res.json()
    return data.files ?? []
  }

  async getFile<T>(fileId: string): Promise<T> {
    const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
      headers: this.headers(),
    })
    if (!res.ok) throw new Error(`Drive get error: ${res.status}`)
    return res.json()
  }

  async findFile(name: string): Promise<{ id: string; name: string } | null> {
    const res = await fetch(
      `${DRIVE_API}/files?spaces=appDataFolder&q=name='${encodeURIComponent(name)}'&fields=files(id,name)`,
      { headers: this.headers() },
    )
    if (!res.ok) throw new Error(`Drive find error: ${res.status}`)
    const data = await res.json()
    return data.files?.[0] ?? null
  }

  async saveFile(name: string, data: unknown, existingId?: string): Promise<string> {
    const body = JSON.stringify(data)
    const contentType = 'application/json'

    if (existingId) {
      // Update existing file
      const res = await fetch(
        `${UPLOAD_API}/files/${existingId}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': contentType,
          },
          body,
        },
      )
      if (!res.ok) throw new Error(`Drive update error: ${res.status}`)
      const updated = await res.json()
      return updated.id
    } else {
      // Create new file in appDataFolder
      const metadata = {
        name,
        parents: ['appDataFolder'],
        mimeType: contentType,
      }

      const formData = new FormData()
      formData.append(
        'metadata',
        new Blob([JSON.stringify(metadata)], { type: 'application/json' }),
      )
      formData.append('file', new Blob([body], { type: contentType }))

      const res = await fetch(`${UPLOAD_API}/files?uploadType=multipart`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.accessToken}` },
        body: formData,
      })
      if (!res.ok) throw new Error(`Drive create error: ${res.status}`)
      const created = await res.json()
      return created.id
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    const res = await fetch(`${DRIVE_API}/files/${fileId}`, {
      method: 'DELETE',
      headers: this.headers(),
    })
    if (!res.ok && res.status !== 404) throw new Error(`Drive delete error: ${res.status}`)
  }
}

// Синхронизация всех данных с Google Drive
export async function syncToCloud(
  accessToken: string,
  data: { projects: unknown[]; folders: unknown[]; assessments: unknown[] },
): Promise<void> {
  const drive = new GoogleDriveService(accessToken)
  const fileName = 'timora-data.json'

  const existing = await drive.findFile(fileName)
  await drive.saveFile(fileName, { ...data, syncedAt: Date.now() }, existing?.id)
}

export async function loadFromCloud(
  accessToken: string,
): Promise<{ projects: unknown[]; folders: unknown[]; assessments: unknown[] } | null> {
  const drive = new GoogleDriveService(accessToken)
  const fileName = 'timora-data.json'

  const file = await drive.findFile(fileName)
  if (!file) return null

  return drive.getFile(file.id)
}
