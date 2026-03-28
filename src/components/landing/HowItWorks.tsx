import { useGoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'

const STEPS = [
  {
    num: '01',
    title: 'Войди через Google',
    description: 'Безопасная авторизация. Данные хранятся в твоём Google Drive.',
  },
  {
    num: '02',
    title: 'Создай проект',
    description: 'Добавь проект с именем сайта или сервиса. Создай папки для разных задач.',
  },
  {
    num: '03',
    title: 'Добавь оценку',
    description:
      'Создай новую оценку в папке проекта. Добавляй пункты ТЗ с временными затратами.',
  },
  {
    num: '04',
    title: 'Получи итог',
    description:
      'Приложение автоматически посчитает общее время по всем пунктам оценки.',
  },
]

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

export function HowItWorks() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  const login = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/drive.appdata profile email',
    onSuccess: (tokenResponse) => {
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
    },
  })

  return (
    <section className="relative px-4 py-24">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-indigo-950/10 to-transparent" />

      <div className="relative mx-auto max-w-4xl">
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">
            Начни за <span className="gradient-text">4 шага</span>
          </h2>
        </div>

        {/* Steps */}
        <div className="grid gap-6 sm:grid-cols-2">
          {STEPS.map(({ num, title, description }) => (
            <div key={num} className="glass flex gap-5 p-6">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600/30 to-purple-600/30 text-lg font-bold text-indigo-300">
                {num}
              </div>
              <div>
                <h3 className="mb-1.5 font-semibold text-white">{title}</h3>
                <p className="text-sm leading-relaxed text-white/50">{description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <button className="google-btn mx-auto" onClick={() => login()}>
            <GoogleIcon />
            Начать бесплатно
          </button>
          <p className="mt-4 text-xs text-white/30">Бесплатно. Без ограничений. Данные только у вас.</p>
        </div>
      </div>
    </section>
  )
}
