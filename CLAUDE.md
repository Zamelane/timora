# Timora — CLAUDE.md

Инструмент для структурированной оценки временных затрат по задачам и проектам. PWA с локальным хранилищем и синхронизацией через Google Drive.

## Команды

```bash
npm run dev       # dev-сервер (http://localhost:5173)
npm run build     # TypeScript check + Vite build → dist/
npm run preview   # превью production-сборки
npm run lint      # ESLint (строгий режим, 0 warnings)
npm run format    # Prettier по всем src/**/*.{ts,tsx,scss,css}
```

## Стек

| Слой | Технология |
|------|-----------|
| Framework | React 18 + TypeScript 5 (strict) |
| Build | Vite 5 + vite-plugin-pwa |
| Стили | Tailwind CSS 3 + SCSS (`src/styles/`) |
| State | Zustand 4 (3 стора) |
| БД браузера | Dexie (IndexedDB) |
| Роутинг | React Router 6 |
| Auth | `@react-oauth/google` — implicit flow |
| Облако | Google Drive REST API (appDataFolder scope) |
| DnD | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Иконки | `lucide-react` |
| Форматирование | Prettier + `prettier-plugin-tailwindcss` |

## Структура src/

```
src/
├── App.tsx                     # Роутер + ProtectedRoute обёртка
├── main.tsx                    # Точка входа; GoogleOAuthProvider
├── types/index.ts              # Все интерфейсы (User, Project, Folder, Assessment, AssessmentItem)
│
├── lib/
│   ├── db.ts                   # Dexie: таблицы projects, folders, assessments
│   └── google-drive.ts         # GoogleDriveService + syncToCloud / loadFromCloud
│
├── stores/
│   ├── authStore.ts            # user, setUser, logout — persist в localStorage
│   ├── projectStore.ts         # CRUD проектов и папок + loadProjects()
│   └── assessmentStore.ts      # CRUD оценок + операции над items + calcTotalHours()
│
├── components/
│   ├── layout/
│   │   ├── Layout.tsx          # Обёртка: Header + main + BottomNav
│   │   ├── Header.tsx          # Десктопная шапка (sticky, blur)
│   │   └── BottomNav.tsx       # Мобильное меню снизу (md:hidden)
│   ├── ui/
│   │   ├── Button.tsx          # variant: primary | secondary | ghost | danger
│   │   ├── Input.tsx           # label + error state
│   │   ├── Modal.tsx           # Portal-like overlay с backdrop blur
│   │   └── ConfirmDialog.tsx   # Modal-обёртка для подтверждения удаления
│   ├── landing/
│   │   ├── Hero.tsx            # Hero с кнопкой «Войти через Google»
│   │   ├── Features.tsx        # Карточки возможностей
│   │   └── HowItWorks.tsx      # 4 шага + вторая CTA-кнопка входа
│   └── assessment/
│       ├── AssessmentEditor.tsx  # Список items + DnD + автосохранение + CloudSaveBar
│       └── AssessmentItem.tsx    # Один пункт: drag handle | номер | title | desc | value | unit
│
├── pages/
│   ├── Landing.tsx             # Лендинг (редирект на /dashboard если залогинен)
│   ├── Dashboard.tsx           # Сетка проектов
│   ├── ProjectDetail.tsx       # Папки + оценки текущего уровня, breadcrumbs
│   └── AssessmentPage.tsx      # Редактор конкретной оценки
│
└── styles/
    ├── tailwind.css            # @tailwind base/components/utilities + кастомные классы
    └── app.scss                # SCSS: bg-orb анимации, .assessment-item, .google-btn, .bottom-nav …
```

## Модель данных

```
Project
  └── Folder (parentFolderId → вложенность любой глубины)
        └── Assessment
              └── AssessmentItem (parentId → дерево пунктов)
```

`AssessmentItem` хранит `parentId: string | undefined`. Корневые пункты — `parentId === undefined`. Значение считается только у листовых пунктов (без children); родительский пункт показывает сумму потомков.

Единицы времени: `minutes | hours | days`. Приведение к часам: мин÷60, ч×1, д×8.

## Аутентификация и облако

- `useGoogleLogin({ flow: 'implicit', scope: 'drive.appdata profile email' })` — возвращает `access_token`
- Токен сохраняется в `authStore` (Zustand persist → localStorage)
- `GoogleDriveService` работает с `appDataFolder` — скрытая папка приложения в Drive
- Синхронизация: один файл `timora-data.json` с `{ projects, folders, assessments, syncedAt }`
- Кнопка «Сохранить в облако» появляется в `AssessmentEditor` при `isDirty === true`

## Автосохранение

`AssessmentEditor` запускает `setTimeout(saveCurrentToDb, 1500)` при каждом изменении (`isDirty`). Сохраняет в IndexedDB. В облако — только по явному нажатию кнопки.

## Стили

**Два CSS-файла подключаются в `main.tsx`:**
1. `tailwind.css` — Tailwind + кастомные `@layer components` (`.glass`, `.btn-primary`, `.gradient-text`, `.input-field`, `.nav-item`)
2. `app.scss` — скомпилированный SCSS с анимациями (`@keyframes orbFloat`, `shimmer`), компонентными стилями (`.assessment-item__*`, `.google-btn`, `.bottom-nav__*`, `.cloud-save-bar`)

Цветовая схема: тёмный фон `#0a0a14`, акцент `brand-500 = #6366f1` (indigo), градиенты indigo→purple→pink.

## Env-переменные

```bash
VITE_GOOGLE_CLIENT_ID=...   # OAuth 2.0 Client ID из Google Cloud Console
```

Настройка Google Cloud: проект → APIs & Services → Credentials → OAuth 2.0 Client ID (Web) → добавить `http://localhost:5173` в Authorized JavaScript origins → включить Google Drive API.

## Роуты

| Путь | Страница | Защита |
|------|----------|--------|
| `/` | Landing | — |
| `/dashboard` | Dashboard | ✓ |
| `/projects/:projectId` | ProjectDetail | ✓ |
| `/projects/:projectId/assessments/:assessmentId` | AssessmentPage | ✓ |

`ProtectedRoute` в `App.tsx` редиректит на `/` если `authStore.user === null`.

## Адаптивность

- Шапка (`Header`) видна только на `md+`
- Нижнее меню (`BottomNav`) видно только на `< md` (`md:hidden`)
- `Layout` добавляет `pb-24` на мобайле (отступ под нижнее меню) и `pb-8` на десктопе
