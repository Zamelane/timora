import { useEffect, useCallback, useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, Cloud, Loader2, Clock, History, RotateCcw } from 'lucide-react'
import { useAssessmentStore, calcTotalHours } from '../../stores/assessmentStore'
import { useAuthStore } from '../../stores/authStore'
import { syncToCloud } from '../../lib/google-drive'
import { AssessmentItemRow } from './AssessmentItem'
import { VersionHistoryPanel } from './VersionHistoryPanel'
import { useToastStore } from '../ui/Toast'
import { db } from '../../lib/db'

export function AssessmentEditor() {
  const {
    current,
    isDirty,
    isCloudDirty,
    saving,
    preRestoreSnapshot,
    addItem,
    moveItem,
    saveCurrentToDb,
    saveVersionToDb,
    undoRestore,
    markCloudClean,
    updateCurrentDescription,
  } = useAssessmentStore()
  const { user } = useAuthStore()
  const toast = useToastStore()
  const [syncing, setSyncing] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // Autosave to IndexedDB only
  useEffect(() => {
    if (!isDirty || !current) return
    const timer = setTimeout(() => {
      saveCurrentToDb()
    }, 1500)
    return () => clearTimeout(timer)
  }, [isDirty, current, saveCurrentToDb])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      if (over && active.id !== over.id) {
        moveItem(String(active.id), String(over.id))
      }
    },
    [moveItem],
  )

  const handleSaveToCloud = async () => {
    if (!user?.accessToken || !current || syncing) return
    setSyncing(true)
    try {
      const syncedAt = Date.now()
      const syncedAssessment = { ...current, updatedAt: syncedAt, cloudSyncedAt: syncedAt }
      await db.assessments.put(syncedAssessment)

      const [projects, folders, assessments] = await Promise.all([
        db.projects.toArray(),
        db.folders.toArray(),
        db.assessments.toArray(),
      ])
      await syncToCloud(user.accessToken, { projects, folders, assessments })
      await saveVersionToDb(syncedAssessment)
      markCloudClean(syncedAssessment)
      toast.show('success', 'Сохранено в облако')
    } catch (e) {
      console.error('Cloud sync failed:', e)
      toast.show('error', 'Ошибка синхронизации с облаком')
    } finally {
      setSyncing(false)
    }
  }

  if (!current) return null

  const rootItems = current.items.filter((i) => !i.parentId).sort((a, b) => a.order - b.order)

  const totalHours = calcTotalHours(current.items)
  const totalFormatted =
    totalHours < 1
      ? `${Math.round(totalHours * 60)} мин`
      : totalHours % 1 === 0
        ? `${totalHours} ч`
        : `${totalHours.toFixed(1)} ч`

  return (
    <div className="flex flex-col gap-4">
      {/* Undo restore banner */}
      {preRestoreSnapshot && (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
          <span className="text-sm text-amber-300">Применена историческая версия</span>
          <button
            onClick={undoRestore}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-amber-400 transition-colors hover:bg-amber-500/15"
          >
            <RotateCcw size={13} />
            Отменить восстановление
          </button>
        </div>
      )}

      {/* Assessment description */}
      <div className="glass rounded-2xl px-5 py-3">
        <textarea
          className="w-full resize-none bg-transparent text-sm text-white/60 placeholder-white/20 focus:outline-none"
          placeholder="Описание оценки (необязательно)..."
          value={current.description ?? ''}
          rows={1}
          onChange={(e) => updateCurrentDescription(e.target.value)}
          onInput={(e) => {
            const el = e.currentTarget
            el.style.height = 'auto'
            el.style.height = el.scrollHeight + 'px'
          }}
        />
      </div>

      {/* Editor header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-white">{current.name}</h2>
          <div className="summary-chip">
            <Clock size={13} />
            {totalFormatted}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVersionsOpen(true)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white/40 transition-colors hover:bg-white/8 hover:text-white"
          >
            <History size={14} />
            История
          </button>
          {user?.accessToken && (
            <button
              onClick={handleSaveToCloud}
              disabled={!isCloudDirty || syncing || saving}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {syncing ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Cloud size={14} />
              )}
              {syncing ? 'Сохранение...' : 'Сохранить в облако'}
            </button>
          )}
        </div>
      </div>

      {/* Items list */}
      <div className="assessment-editor__list">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={rootItems.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {rootItems.map((item, index) => (
              <AssessmentItemRow
                key={item.id}
                item={item}
                prefix={`${index + 1}.`}
                depth={0}
                allItems={current.items}
              />
            ))}
          </SortableContext>
        </DndContext>

        {/* Add item button */}
        <button
          onClick={() => addItem(undefined)}
          className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-white/10 px-4 py-3 text-sm text-white/30 transition-all hover:border-indigo-500/30 hover:bg-indigo-500/5 hover:text-indigo-400"
        >
          <Plus size={16} />
          Добавить пункт
        </button>
      </div>

      {/* Summary footer */}
      {current.items.length > 0 && (
        <div className="glass mt-2 flex items-center justify-between rounded-xl px-5 py-3.5">
          <span className="text-sm text-white/50">Итого:</span>
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-indigo-400" />
            <span className="text-lg font-bold text-white">{totalFormatted}</span>
          </div>
        </div>
      )}

      <VersionHistoryPanel
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        assessmentId={current.id}
      />
    </div>
  )
}
