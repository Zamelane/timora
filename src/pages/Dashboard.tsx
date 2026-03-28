import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Folder, Clock, Trash2, MoreVertical } from 'lucide-react'
import { useProjectStore } from '../stores/projectStore'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useAuthStore } from '../stores/authStore'

export default function Dashboard() {
  const { projects, loading, loadProjects, createProject, deleteProject } = useProjectStore()
  const { user } = useAuthStore()
  const navigate = useNavigate()

  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const handleCreate = async () => {
    if (!name.trim()) return
    setCreating(true)
    const project = await createProject(name.trim(), description.trim() || undefined)
    setCreating(false)
    setCreateOpen(false)
    setName('')
    setDescription('')
    navigate(`/projects/${project.id}`)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await deleteProject(deleteTarget)
    setDeleteTarget(null)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Привет, {user?.name.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-white/40">Твои проекты для оценки</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} iconLeft={<Plus size={16} />}>
          Новый проект
        </Button>
      </div>

      {/* Projects grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass h-36 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600/10">
            <Folder size={28} className="text-indigo-400" />
          </div>
          <h3 className="mb-2 font-semibold text-white">Нет проектов</h3>
          <p className="mb-6 text-sm text-white/40">Создай первый проект для своих оценок</p>
          <Button onClick={() => setCreateOpen(true)} iconLeft={<Plus size={16} />} size="sm">
            Создать проект
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="project-card group relative cursor-pointer"
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              {/* Color bar */}
              <div
                className="project-card__color-bar"
                style={{ background: project.color ?? '#6366f1' }}
              />

              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div
                      className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ background: `${project.color ?? '#6366f1'}22` }}
                    >
                      <Folder size={18} style={{ color: project.color ?? '#6366f1' }} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-white">{project.name}</h3>
                      {project.description && (
                        <p className="mt-0.5 truncate text-xs text-white/40">{project.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Menu */}
                  <div className="relative ml-2">
                    <button
                      className="rounded-lg p-1.5 text-white/20 opacity-0 transition-all hover:bg-white/10 hover:text-white group-hover:opacity-100"
                      onClick={(e) => {
                        e.stopPropagation()
                        setOpenMenu(openMenu === project.id ? null : project.id)
                      }}
                    >
                      <MoreVertical size={15} />
                    </button>
                    {openMenu === project.id && (
                      <div
                        className="absolute right-0 top-8 z-10 rounded-xl border border-white/10 bg-[#13131f] p-1 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="flex w-full items-center gap-2 rounded-lg px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                          onClick={() => {
                            setDeleteTarget(project.id)
                            setOpenMenu(null)
                          }}
                        >
                          <Trash2 size={14} />
                          Удалить
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs text-white/30">
                  <Clock size={12} />
                  {new Date(project.updatedAt).toLocaleDateString('ru', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Close menu on outside click */}
      {openMenu && (
        <div className="fixed inset-0 z-0" onClick={() => setOpenMenu(null)} />
      )}

      {/* Create modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Новый проект">
        <div className="flex flex-col gap-4">
          <Input
            label="Название проекта"
            placeholder="Например: example.com"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          <Input
            label="Описание (необязательно)"
            placeholder="Краткое описание проекта"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="mt-2 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreate} loading={creating} disabled={!name.trim()}>
              Создать
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Удалить проект?"
        message="Все папки и оценки внутри проекта будут удалены безвозвратно."
      />
    </div>
  )
}
