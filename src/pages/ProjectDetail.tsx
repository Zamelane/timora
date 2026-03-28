import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Folder, FolderOpen, ChevronRight, FileText, Trash2, ArrowLeft, Pencil, Check, X } from 'lucide-react'
import { useProjectStore } from '../stores/projectStore'
import { useAssessmentStore } from '../stores/assessmentStore'
import { db } from '../lib/db'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { Folder as IFolder, Assessment } from '../types'

type BreadcrumbItem = { id?: string; name: string }

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { projects, folders, loadProjects, createFolder, deleteFolder, updateFolder } = useProjectStore()
  const { assessments, loadAssessments, createAssessment, deleteAssessment, renameAssessment } = useAssessmentStore()

  const [activeFolderId, setActiveFolderId] = useState<string | undefined>(undefined)
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([])
  const [localAssessments, setLocalAssessments] = useState<Assessment[]>([])

  // Modals
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [newAssessmentOpen, setNewAssessmentOpen] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [assessmentName, setAssessmentName] = useState('')
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'folder' | 'assessment'; id: string } | null>(null)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renamingType, setRenamingType] = useState<'folder' | 'assessment'>('folder')
  const [renameValue, setRenameValue] = useState('')

  const project = projects.find((p) => p.id === projectId)

  useEffect(() => {
    loadProjects()
    if (projectId) loadAssessments(projectId)
  }, [projectId, loadProjects, loadAssessments])

  // Load assessments for current folder
  useEffect(() => {
    if (!projectId) return
    db.assessments
      .where('projectId')
      .equals(projectId)
      .filter((a) => a.folderId === activeFolderId)
      .sortBy('createdAt')
      .then((result) => setLocalAssessments(result.reverse()))
  }, [projectId, activeFolderId, assessments])

  const currentFolderChildren = folders.filter(
    (f) => f.projectId === projectId && f.parentFolderId === activeFolderId,
  )

  const handleOpenFolder = (folder: IFolder) => {
    setActiveFolderId(folder.id)
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }])
  }

  const handleBreadcrumb = (index: number) => {
    if (index === -1) {
      setActiveFolderId(undefined)
      setBreadcrumbs([])
    } else {
      const crumb = breadcrumbs[index]
      setActiveFolderId(crumb.id)
      setBreadcrumbs((prev) => prev.slice(0, index + 1))
    }
  }

  const handleCreateFolder = async () => {
    if (!folderName.trim() || !projectId) return
    setCreating(true)
    await createFolder(projectId, folderName.trim(), activeFolderId)
    setCreating(false)
    setNewFolderOpen(false)
    setFolderName('')
  }

  const handleCreateAssessment = async () => {
    if (!assessmentName.trim() || !projectId) return
    setCreating(true)
    const a = await createAssessment(projectId, assessmentName.trim(), activeFolderId)
    setCreating(false)
    setNewAssessmentOpen(false)
    setAssessmentName('')
    navigate(`/projects/${projectId}/assessments/${a.id}`)
  }

  const handleStartRename = (
    e: React.MouseEvent,
    type: 'folder' | 'assessment',
    id: string,
    name: string,
  ) => {
    e.stopPropagation()
    setRenamingId(id)
    setRenamingType(type)
    setRenameValue(name)
  }

  const handleFinishRename = async () => {
    if (!renamingId) return
    const trimmed = renameValue.trim()
    if (trimmed) {
      if (renamingType === 'folder') await updateFolder(renamingId, { name: trimmed })
      else await renameAssessment(renamingId, trimmed)
    }
    setRenamingId(null)
  }

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation()
    setRenamingId(null)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    if (deleteTarget.type === 'folder') {
      await deleteFolder(deleteTarget.id)
      if (activeFolderId === deleteTarget.id) {
        handleBreadcrumb(breadcrumbs.length - 2)
      }
    } else {
      await deleteAssessment(deleteTarget.id)
    }
    setDeleteTarget(null)
  }

  if (!project) return null

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Back + title */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="mb-4 flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white"
        >
          <ArrowLeft size={15} />
          Все проекты
        </button>

        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ background: `${project.color ?? '#6366f1'}22` }}
          >
            <Folder size={20} style={{ color: project.color ?? '#6366f1' }} />
          </div>
          <h1 className="text-2xl font-bold text-white">{project.name}</h1>
        </div>

        {/* Breadcrumbs */}
        <div className="mt-3 flex items-center gap-1.5 text-sm text-white/40">
          <button onClick={() => handleBreadcrumb(-1)} className="transition-colors hover:text-white">
            Корень
          </button>
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.id} className="flex items-center gap-1.5">
              <ChevronRight size={13} />
              <button
                onClick={() => handleBreadcrumb(i)}
                className={i === breadcrumbs.length - 1 ? 'text-white' : 'transition-colors hover:text-white'}
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="mb-6 flex flex-wrap gap-3">
        <Button variant="secondary" size="sm" iconLeft={<FolderOpen size={14} />} onClick={() => setNewFolderOpen(true)}>
          Новая папка
        </Button>
        <Button size="sm" iconLeft={<Plus size={14} />} onClick={() => setNewAssessmentOpen(true)}>
          Новая оценка
        </Button>
      </div>

      {/* Close menus on outside click */}
      {openMenu && <div className="fixed inset-0 z-0" onClick={() => setOpenMenu(null)} />}

      {/* Folders */}
      {currentFolderChildren.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/30">Папки</p>
          <div className="flex flex-col gap-1.5">
            {currentFolderChildren.map((folder) => (
              <div
                key={folder.id}
                className="glass-hover group flex cursor-pointer items-center justify-between rounded-xl px-4 py-3"
                onClick={() => renamingId !== folder.id && handleOpenFolder(folder)}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FolderOpen size={17} className="shrink-0 text-amber-400" />
                  {renamingId === folder.id ? (
                    <input
                      autoFocus
                      className="min-w-0 flex-1 bg-transparent font-medium text-white focus:outline-none"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename()
                        if (e.key === 'Escape') setRenamingId(null)
                      }}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={handleFinishRename}
                    />
                  ) : (
                    <span className="font-medium text-white">{folder.name}</span>
                  )}
                </div>
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  {renamingId === folder.id ? (
                    <>
                      <button className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white" onClick={(e) => { e.stopPropagation(); handleFinishRename() }}><Check size={13} /></button>
                      <button className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white" onClick={(e) => handleCancelRename(e)}><X size={13} /></button>
                    </>
                  ) : (
                    <button
                      className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white"
                      onClick={(e) => handleStartRename(e, 'folder', folder.id, folder.name)}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                  <button
                    className="rounded-lg p-1.5 text-white/30 hover:bg-red-500/15 hover:text-red-400"
                    onClick={(e) => { e.stopPropagation(); setDeleteTarget({ type: 'folder', id: folder.id }) }}
                  >
                    <Trash2 size={13} />
                  </button>
                  <ChevronRight size={15} className="text-white/30" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assessments */}
      <div>
        {(currentFolderChildren.length > 0 || localAssessments.length > 0) && (
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/30">Оценки</p>
        )}
        {localAssessments.length === 0 && currentFolderChildren.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <FileText size={28} className="mb-3 text-white/20" />
            <p className="text-sm text-white/40">Пусто — создай папку или оценку</p>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          {localAssessments.map((assessment) => (
            <div
              key={assessment.id}
              className="glass-hover group flex cursor-pointer items-center justify-between rounded-xl px-4 py-3"
              onClick={() => renamingId !== assessment.id && navigate(`/projects/${projectId}/assessments/${assessment.id}`)}
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText size={17} className="shrink-0 text-indigo-400" />
                <div className="min-w-0 flex-1">
                  {renamingId === assessment.id ? (
                    <input
                      autoFocus
                      className="w-full bg-transparent font-medium text-white focus:outline-none"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename()
                        if (e.key === 'Escape') setRenamingId(null)
                      }}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={handleFinishRename}
                    />
                  ) : (
                    <span className="font-medium text-white">{assessment.name}</span>
                  )}
                  <div className="text-xs text-white/30">
                    {assessment.items.length} пункт{assessment.items.length === 1 ? '' : assessment.items.length < 5 ? 'а' : 'ов'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                {renamingId === assessment.id ? (
                  <>
                    <button className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white" onClick={(e) => { e.stopPropagation(); handleFinishRename() }}><Check size={13} /></button>
                    <button className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white" onClick={(e) => handleCancelRename(e)}><X size={13} /></button>
                  </>
                ) : (
                  <button
                    className="rounded-lg p-1.5 text-white/30 hover:bg-white/8 hover:text-white"
                    onClick={(e) => handleStartRename(e, 'assessment', assessment.id, assessment.name)}
                  >
                    <Pencil size={13} />
                  </button>
                )}
                <button
                  className="rounded-lg p-1.5 text-white/30 hover:bg-red-500/15 hover:text-red-400"
                  onClick={(e) => { e.stopPropagation(); setDeleteTarget({ type: 'assessment', id: assessment.id }) }}
                >
                  <Trash2 size={13} />
                </button>
                <ChevronRight size={15} className="text-white/30" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create folder modal */}
      <Modal open={newFolderOpen} onClose={() => setNewFolderOpen(false)} title="Новая папка">
        <div className="flex flex-col gap-4">
          <Input
            label="Название папки"
            placeholder="Например: Главная страница"
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setNewFolderOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateFolder} loading={creating} disabled={!folderName.trim()}>
              Создать
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create assessment modal */}
      <Modal open={newAssessmentOpen} onClose={() => setNewAssessmentOpen(false)} title="Новая оценка">
        <div className="flex flex-col gap-4">
          <Input
            label="Название оценки"
            placeholder="Например: Разработка раздела 'О нас'"
            value={assessmentName}
            onChange={(e) => setAssessmentName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateAssessment()}
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setNewAssessmentOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateAssessment} loading={creating} disabled={!assessmentName.trim()}>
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
        title={deleteTarget?.type === 'folder' ? 'Удалить папку?' : 'Удалить оценку?'}
        message={
          deleteTarget?.type === 'folder'
            ? 'Все вложенные папки и оценки будут удалены безвозвратно.'
            : 'Оценка будет удалена безвозвратно.'
        }
      />
    </div>
  )
}
