import { Clock, FolderTree, CloudUpload, GripVertical, Calculator, Smartphone } from 'lucide-react'

const FEATURES = [
  {
    icon: Calculator,
    title: 'Умный подсчёт',
    description:
      'Автоматически суммирует время по всем пунктам. Поддержка минут, часов и дней.',
    color: '#6366f1',
  },
  {
    icon: FolderTree,
    title: 'Иерархия проектов',
    description:
      'Проекты → Папки → Подпапки → Оценки. Любой уровень вложенности для удобной организации.',
    color: '#8b5cf6',
  },
  {
    icon: GripVertical,
    title: 'Drag & Drop',
    description:
      'Перетаскивай пункты оценки в любом порядке. Создавай подпункты для детальной разбивки.',
    color: '#ec4899',
  },
  {
    icon: CloudUpload,
    title: 'Синхронизация с Google Drive',
    description:
      'Данные хранятся локально и синхронизируются с твоим Google аккаунтом в один клик.',
    color: '#06b6d4',
  },
  {
    icon: Clock,
    title: 'Автосохранение',
    description:
      'Каждое изменение мгновенно сохраняется в браузере. Никаких потерь при закрытии вкладки.',
    color: '#10b981',
  },
  {
    icon: Smartphone,
    title: 'PWA — работает везде',
    description:
      'Устанавливается как приложение на телефон или ПК. Работает офлайн.',
    color: '#f59e0b',
  },
]

export function Features() {
  return (
    <section id="features" className="relative px-4 py-24">
      <div className="mx-auto max-w-6xl">
        {/* Section header */}
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">
            Всё что нужно для{' '}
            <span className="gradient-text">точной оценки</span>
          </h2>
          <p className="mx-auto max-w-xl text-white/50">
            Разработан для команд, которые ценят своё время и хотят давать реалистичные оценки
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div key={title} className="feature-card p-6">
              <div className="feature-card__icon mb-4" style={{ background: `${color}20`, borderColor: `${color}40` }}>
                <Icon size={22} style={{ color }} />
              </div>
              <h3 className="mb-2 font-semibold text-white">{title}</h3>
              <p className="text-sm leading-relaxed text-white/50">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
