import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Pencil, Clock, History } from 'lucide-react'
import { useProjectStore } from '../stores/projectStore'
import { db } from '../lib/db'
import type { Assessment, AssessmentVersion } from '../types'
import { AssessmentReadView } from '../components/assessment/AssessmentReadView'
import { calcTotalHours } from '../stores/assessmentStore'

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat('ru', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts))
}

function formatHours(h: number): string {
  if (h === 0) return '0 ч'
  if (h < 1) return `${Math.round(h * 60)} мин`
  if (h % 1 === 0) return `${h} ч`
  return `${h.toFixed(1)} ч`
}

export default function AssessmentViewPage() {
  const { projectId, assessmentId } = useParams<{ projectId: string; assessmentId: string }>()
  const navigate = useNavigate()
  const { projects, loadProjects } = useProjectStore()

  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [versions, setVersions] = useState<AssessmentVersion[]>([])
  // null = current assessment, string = version id
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  useEffect(() => {
    if (!assessmentId) return
    db.assessments.get(assessmentId).then((a) => setAssessment(a ?? null))
    db.versions
      .where('assessmentId')
      .equals(assessmentId)
      .sortBy('syncedAt')
      .then((r) => setVersions(r.reverse()))
  }, [assessmentId])

  const project = projects.find((p) => p.id === projectId)

  const displayedItems =
    selectedVersionId !== null
      ? (versions.find((v) => v.id === selectedVersionId)?.snapshot.items ?? [])
      : (assessment?.items ?? [])

  const displayedDescription =
    selectedVersionId !== null
      ? (versions.find((v) => v.id === selectedVersionId)?.snapshot.description ?? '')
      : (assessment?.description ?? '')

  const totalHours = calcTotalHours(displayedItems)
  const totalFormatted = formatHours(totalHours)

  if (!assessment) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="glass flex h-48 items-center justify-center rounded-2xl">
          <p className="text-white/30">Загрузка...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="mb-3 flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white"
          >
            <ArrowLeft size={15} />
            {project?.name ?? 'Проект'}
          </button>
          <h1 className="text-2xl font-bold text-white">{assessment.name}</h1>
          {displayedDescription && (
            <p className="mt-1.5 max-w-2xl text-sm text-white/50">{displayedDescription}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="summary-chip">
            <Clock size={13} />
            {totalFormatted}
          </div>
          <button
            onClick={() => navigate(`/projects/${projectId}/assessments/${assessmentId}/edit`)}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-all hover:bg-indigo-500"
          >
            <Pencil size={14} />
            Редактировать
          </button>
        </div>
      </div>

      {/* Content: items + history sidebar */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Items */}
        <div className="glass min-w-0 flex-1 rounded-2xl p-5">
          <AssessmentReadView items={displayedItems} />
        </div>

        {/* History sidebar */}
        <div className="flex w-full flex-col gap-2 lg:w-72 lg:shrink-0">
          <div className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/30">
            <History size={12} />
            История версий
          </div>

          {/* Current version entry */}
          <button
            onClick={() => setSelectedVersionId(null)}
            className={`flex flex-col gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors ${
              selectedVersionId === null
                ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300'
                : 'border-white/8 bg-white/3 text-white/60 hover:border-white/15 hover:bg-white/5'
            }`}
          >
            <span className="text-sm font-medium">Текущая версия</span>
            <span className="text-xs opacity-60">
              {formatDate(assessment.updatedAt)}
            </span>
            {assessment.cloudSyncedAt && (
              <span className="text-xs opacity-40">
                Синхр. {formatDate(assessment.cloudSyncedAt)}
              </span>
            )}
          </button>

          {versions.length === 0 ? (
            <p className="px-1 py-2 text-xs text-white/25">
              Сохранённых версий нет. Версия создаётся при каждом сохранении в облако.
            </p>
          ) : (
            versions.map((version, i) => (
              <button
                key={version.id}
                onClick={() => setSelectedVersionId(version.id)}
                className={`flex flex-col gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors ${
                  selectedVersionId === version.id
                    ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300'
                    : 'border-white/8 bg-white/3 text-white/60 hover:border-white/15 hover:bg-white/5'
                }`}
              >
                <span className="text-sm font-medium">
                  {i === 0 ? 'Последняя синхронизация' : `Версия ${versions.length - i}`}
                </span>
                <span className="text-xs opacity-60">{formatDate(version.syncedAt)}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
