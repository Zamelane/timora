import type { AssessmentItem } from '../../types'
import { TIME_UNIT_LABELS } from '../../types'

function sumItemHours(item: AssessmentItem, all: AssessmentItem[]): number {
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

function ReadItem({
  item,
  prefix,
  allItems,
  depth,
}: {
  item: AssessmentItem
  prefix: string
  allItems: AssessmentItem[]
  depth: number
}) {
  const children = allItems
    .filter((i) => i.parentId === item.id)
    .sort((a, b) => a.order - b.order)
  const hasChildren = children.length > 0

  return (
    <div>
      <div
        className="flex items-start gap-2.5 py-2"
        style={{ paddingLeft: depth * 20 }}
      >
        <span className="mt-0.5 w-8 shrink-0 text-right text-xs font-semibold text-white/25">
          {prefix}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className={`text-sm font-medium ${item.title ? 'text-white' : 'italic text-white/30'}`}>
              {item.title || 'без названия'}
            </span>
            {!hasChildren && item.value != null && (
              <span className="text-xs font-semibold text-indigo-400">
                {item.value} {TIME_UNIT_LABELS[item.unit]}
              </span>
            )}
            {hasChildren && (
              <span className="text-xs font-semibold text-white/30">
                {formatHours(sumItemHours(item, allItems))}
              </span>
            )}
          </div>
          {item.description && (
            <p className="mt-0.5 text-xs text-white/40">{item.description}</p>
          )}
        </div>
      </div>

      {children.map((child, i) => (
        <ReadItem
          key={child.id}
          item={child}
          prefix={`${prefix.slice(0, -1)}.${i + 1}.`}
          allItems={allItems}
          depth={depth + 1}
        />
      ))}
    </div>
  )
}

interface Props {
  items: AssessmentItem[]
}

export function AssessmentReadView({ items }: Props) {
  const rootItems = items.filter((i) => !i.parentId).sort((a, b) => a.order - b.order)

  if (rootItems.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-white/30">Нет пунктов</p>
    )
  }

  return (
    <div className="flex flex-col divide-y divide-white/5">
      {rootItems.map((item, i) => (
        <ReadItem
          key={item.id}
          item={item}
          prefix={`${i + 1}.`}
          allItems={items}
          depth={0}
        />
      ))}
    </div>
  )
}
