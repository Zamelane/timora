import { useState, useEffect } from 'react'
import { RotateCcw, Eye, ArrowLeft } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { db } from '../../lib/db'
import { TIME_UNIT_LABELS } from '../../types'
import type { AssessmentVersion, AssessmentItem } from '../../types'
import { useAssessmentStore } from '../../stores/assessmentStore'

interface Props {
  open: boolean
  onClose: () => void
  assessmentId: string
}

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat('ru', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts))
}

function ItemsPreview({
  items,
  parentId,
  prefix,
}: {
  items: AssessmentItem[]
  parentId?: string
  prefix?: string
}) {
  const children = items
    .filter((i) => i.parentId === parentId)
    .sort((a, b) => a.order - b.order)

  if (children.length === 0) return null

  return (
    <>
      {children.map((item, idx) => {
        const num = prefix ? `${prefix}.${idx + 1}` : `${idx + 1}`
        const isLeaf = !items.some((i) => i.parentId === item.id)
        return (
          <div key={item.id}>
            <div
              className="flex items-start gap-2 py-1.5"
              style={{ paddingLeft: (num.split('.').length - 1) * 16 }}
            >
              <span className="w-10 shrink-0 text-right text-xs text-white/30">{num}.</span>
              <div className="min-w-0 flex-1">
                <span className="text-sm text-white">{item.title || <i className="text-white/30">без названия</i>}</span>
                {isLeaf && item.value != null && (
                  <span className="ml-2 text-xs text-indigo-400">
                    {item.value} {TIME_UNIT_LABELS[item.unit]}
                  </span>
                )}
                {item.description && (
                  <p className="mt-0.5 text-xs text-white/40">{item.description}</p>
                )}
              </div>
            </div>
            <ItemsPreview items={items} parentId={item.id} prefix={num} />
          </div>
        )
      })}
    </>
  )
}

export function VersionHistoryPanel({ open, onClose, assessmentId }: Props) {
  const [versions, setVersions] = useState<AssessmentVersion[]>([])
  const [preview, setPreview] = useState<AssessmentVersion | null>(null)
  const { restoreVersion } = useAssessmentStore()

  useEffect(() => {
    if (!open) return
    setPreview(null)
    db.versions
      .where('assessmentId')
      .equals(assessmentId)
      .sortBy('syncedAt')
      .then((r) => setVersions(r.reverse()))
  }, [open, assessmentId])

  const handleRestore = (version: AssessmentVersion) => {
    restoreVersion(version)
    onClose()
  }

  if (preview) {
    return (
      <Modal open={open} onClose={onClose} title="Просмотр версии" maxWidth="max-w-2xl">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setPreview(null)}
              className="flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white"
            >
              <ArrowLeft size={14} />
              К списку версий
            </button>
            <span className="text-xs text-white/30">{formatDate(preview.syncedAt)}</span>
          </div>

          <div className="max-h-96 overflow-y-auto rounded-xl border border-white/8 p-3">
            {preview.snapshot.items.length === 0 ? (
              <p className="text-center text-sm text-white/30">Нет пунктов</p>
            ) : (
              <ItemsPreview items={preview.snapshot.items} />
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Назад
            </Button>
            <Button onClick={() => handleRestore(preview)}>
              <RotateCcw size={14} />
              Восстановить эту версию
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={onClose} title="История версий">
      <div className="flex flex-col gap-3">
        {versions.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <p className="text-sm text-white/50">Версий пока нет</p>
            <p className="text-xs text-white/30">
              Версия создаётся при каждом сохранении в облако
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {versions.map((version, i) => (
              <div
                key={version.id}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/3 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-white">
                    {i === 0 ? 'Последняя синхронизация' : `Версия ${versions.length - i}`}
                  </div>
                  <div className="text-xs text-white/40">{formatDate(version.syncedAt)}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPreview(version)}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white/40 transition-colors hover:bg-white/8 hover:text-white"
                  >
                    <Eye size={13} />
                    Просмотр
                  </button>
                  <button
                    onClick={() => handleRestore(version)}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-indigo-400 transition-colors hover:bg-indigo-500/15"
                  >
                    <RotateCcw size={13} />
                    Восстановить
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Закрыть
          </Button>
        </div>
      </div>
    </Modal>
  )
}
