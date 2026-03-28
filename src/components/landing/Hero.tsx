import { useNavigate } from 'react-router-dom'
import { useGoogleLogin } from '@react-oauth/google'
import { useAuthStore } from '../../stores/authStore'

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
)

export function Hero() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  const login = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/drive.appdata profile email',
    onSuccess: (tokenResponse) => {
      // Получаем информацию о пользователе
      fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
      })
        .then((r) => r.json())
        .then((info) => {
          setUser({
            id: info.sub,
            name: info.name,
            email: info.email,
            picture: info.picture,
            accessToken: tokenResponse.access_token,
            tokenExpiry: Date.now() + (tokenResponse.expires_in ?? 3600) * 1000,
          })
          navigate('/dashboard')
        })
        .catch(console.error)
    },
    onError: (err) => console.error('Login failed:', err),
  })

  return (
    <section className="hero relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-20">
      {/* Background orbs */}
      <div className="bg-orb bg-orb--indigo absolute -left-40 top-20 h-96 w-96 opacity-60" />
      <div className="bg-orb bg-orb--purple absolute -right-20 top-40 h-80 w-80 opacity-50" />
      <div className="bg-orb bg-orb--pink absolute bottom-20 left-1/2 h-72 w-72 -translate-x-1/2 opacity-40" />

      {/* Grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {/* Badge */}
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
          Профессиональная оценка задач
        </div>

        {/* Title */}
        <h1 className="hero__title mb-6 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
          Оценивай задачи{' '}
          <span className="hero__accent block sm:inline">
            быстро и точно
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mx-auto mb-10 max-w-2xl text-balance text-lg leading-relaxed text-white/60 sm:text-xl">
          Создавай структурированные оценки по ТЗ, группируй по проектам, считай часы автоматически
          и синхронизируй с Google&nbsp;Drive.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button className="google-btn" onClick={() => login()}>
            <GoogleIcon />
            Войти через Google
          </button>
          <a href="#features" className="btn-secondary text-sm">
            Узнать больше →
          </a>
        </div>

        {/* Stats row */}
        <div className="mt-16 grid grid-cols-3 gap-6 border-t border-white/5 pt-10">
          {[
            { value: 'Проекты', label: 'Группировка оценок' },
            { value: 'Папки', label: 'Вложенная структура' },
            { value: 'Google Drive', label: 'Облачное хранение' },
          ].map(({ value, label }) => (
            <div key={value} className="text-center">
              <div className="text-xl font-bold text-white sm:text-2xl">{value}</div>
              <div className="mt-1 text-xs text-white/40 sm:text-sm">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
