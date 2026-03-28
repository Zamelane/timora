import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderOpen, User } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

const NAV_ITEMS = [
  { label: 'Дашборд', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Проекты', icon: FolderOpen, to: '/dashboard' },
  { label: 'Профиль', icon: User, to: '/profile' },
]

export function BottomNav() {
  const location = useLocation()
  const { user } = useAuthStore()

  if (!user) return null

  return (
    <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-40 md:hidden">
      <div className="flex items-center px-2 py-1">
        {NAV_ITEMS.map(({ label, icon: Icon, to }) => {
          const isActive = location.pathname === to
          return (
            <Link
              key={label}
              to={to}
              className={`bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`}
            >
              <div className="bottom-nav__icon">
                <Icon size={20} />
              </div>
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
