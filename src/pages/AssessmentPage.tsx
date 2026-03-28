import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAssessmentStore } from '../stores/assessmentStore'
import { AssessmentEditor } from '../components/assessment/AssessmentEditor'

export default function AssessmentPage() {
  const { projectId, assessmentId } = useParams<{ projectId: string; assessmentId: string }>()
  const navigate = useNavigate()
  const { current, loadAssessment } = useAssessmentStore()
  useEffect(() => {
    if (assessmentId) loadAssessment(assessmentId)
  }, [assessmentId, loadAssessment])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Back */}
      <button
        onClick={() => navigate(`/projects/${projectId}/assessments/${assessmentId}`)}
        className="mb-6 flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white"
      >
        <ArrowLeft size={15} />
        {current?.name ?? 'Оценка'}
      </button>

      {current ? (
        <AssessmentEditor />
      ) : (
        <div className="glass flex h-48 items-center justify-center rounded-2xl">
          <p className="text-white/30">Загрузка...</p>
        </div>
      )}
    </div>
  )
}
