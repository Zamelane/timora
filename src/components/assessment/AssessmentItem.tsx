import { useRef } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { useAssessmentStore } from '../../stores/assessmentStore'
import type { AssessmentItem as IAssessmentItem } from '../../types'
import { TIME_UNIT_LABELS, type TimeUnit } from '../../types'

function sumItemHours(item: IAssessmentItem, all: IAssessmentItem[]): number {
  const children = all.filter((i) => i.parentId === item.id)
  if (children.length === 0) {
    if (!item.value) return 0
    switch (item.unit) {
      case 'minutes': return item.value / 60
      case 'hours': return item.value
      case 'days': return item.value * 8
    }
  }
  return children.reduce((sum, child) => sum + sumItemHours(child, all), 0)
}

function formatHours(h: number): string {
  if (h === 0) return '0 ч'
  if (h < 1) return `${Math.round(h * 60)} мин`
  if (h % 1 === 0) return `${h} ч`
  return `${h.toFixed(1)} ч`
}

interface Props {
  item: IAssessmentItem
  prefix: string  // e.g. "1.", "2.1.", "3.2.1."
  depth: number
  allItems: IAssessmentItem[]
}

export function AssessmentItemRow({ item, prefix, depth, allItems }: Props) {
  const { updateItem, deleteItem, addSubItem } = useAssessmentStore()
  const titleRef = useRef<HTMLInputElement>(null)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const children = allItems
    .filter((i) => i.parentId === item.id)
    .sort((a, b) => a.order - b.order)
  const hasChildren = children.length > 0

  return (
    <div style={style} ref={setNodeRef}>
      {/* Main item row */}
      <div
        className={`assessment-item ${depth > 0 ? 'assessment-item--sub' : ''} ${isDragging ? 'assessment-item--dragging' : ''}`}
        style={{ marginLeft: depth * 28 }}
      >
        <div className="flex items-start gap-2 px-3 py-0.5">
          {/* Drag handle */}
          <div className="assessment-item__drag-handle mt-2.5" {...attributes} {...listeners}>
            <GripVertical size={14} />
          </div>

          {/* Hierarchical number */}
          <div className="assessment-item__number mt-2.5">{prefix}</div>

          {/* Title + Description */}
          <div className="assessment-item__fields">
            <div className="assessment-item__title-desc">
              <input
                ref={titleRef}
                className="assessment-item__title-input"
                placeholder={depth > 0 ? 'Подпункт...' : 'Название пункта...'}
                value={item.title}
                onChange={(e) => updateItem(item.id, { title: e.target.value })}
              />
              <textarea
                className="assessment-item__desc-input"
                placeholder="Описание (необязательно)..."
                value={item.description ?? ''}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                rows={1}
                onInput={(e) => {
                  const el = e.currentTarget
                  el.style.height = 'auto'
                  el.style.height = el.scrollHeight + 'px'
                }}
              />
            </div>
          </div>

          {/* Sum for parent items */}
          {hasChildren && (
            <div className="mt-1.5 flex shrink-0 items-center rounded-lg border border-white/8 bg-white/4 px-2.5 py-1.5">
              <span className="text-xs font-semibold text-white/50">
                {formatHours(sumItemHours(item, allItems))}
              </span>
            </div>
          )}

          {/* Value + Unit — only for leaf items (no children) */}
          {!hasChildren && (
            <div className="assessment-item__value-group mt-1.5">
              <input
                type="number"
                min="0"
                step="0.5"
                className="assessment-item__value-input"
                placeholder="0"
                value={item.value ?? ''}
                onChange={(e) =>
                  updateItem(item.id, { value: e.target.value ? Number(e.target.value) : undefined })
                }
              />
              <select
                className="assessment-item__unit-select"
                value={item.unit}
                onChange={(e) => updateItem(item.id, { unit: e.target.value as TimeUnit })}
              >
                {(Object.keys(TIME_UNIT_LABELS) as TimeUnit[]).map((u) => (
                  <option key={u} value={u}>
                    {TIME_UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="assessment-item__actions mt-1.5">
            <button
              title="Добавить подпункт"
              className="rounded-lg p-1.5 text-white/30 transition-colors hover:bg-indigo-500/15 hover:text-indigo-400"
              onClick={() => addSubItem(item.id)}
            >
              <Plus size={14} />
            </button>
            <button
              title="Удалить"
              className="rounded-lg p-1.5 text-white/30 transition-colors hover:bg-red-500/15 hover:text-red-400"
              onClick={() => deleteItem(item.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Children */}
      {children.length > 0 && (
        <div className="mt-1.5 flex flex-col gap-1.5">
          {children.map((child, childIndex) => (
            <AssessmentItemRow
              key={child.id}
              item={child}
              prefix={`${prefix.slice(0, -1)}.${childIndex + 1}.`}
              depth={depth + 1}
              allItems={allItems}
            />
          ))}
        </div>
      )}
    </div>
  )
}
