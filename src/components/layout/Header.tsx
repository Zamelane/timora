import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderOpen, LogOut } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

const NAV_ITEMS = [
  { label: 'Дашборд', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Проекты', icon: FolderOpen, to: '/dashboard' },
]

export function Header() {
  const location = useLocation()
  const { user, logout } = useAuthStore()

  return (
    <header className="app-header sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-white" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-base font-bold tracking-tight text-white">
            Tim<span className="gradient-text">ora</span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ label, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              className={`nav-item ${location.pathname === to ? 'nav-item-active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>

        {/* User */}
        {user && (
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="h-7 w-7 rounded-full ring-2 ring-white/10"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  {user.name[0]}
                </div>
              )}
              <span className="text-sm text-white/70">{user.name.split(' ')[0]}</span>
            </div>
            <button
              onClick={logout}
              title="Выйти"
              className="rounded-xl p-2 text-white/40 transition-colors hover:bg-white/8 hover:text-white"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
