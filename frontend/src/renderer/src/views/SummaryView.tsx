import { useState } from 'react'
import useSWR from 'swr'
import { useNavigate, useParams } from 'react-router-dom'
import { ROUTES } from '../constants/routes'
import { TEXTS } from '../constants/texts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SummaryHeader } from '../components/summary/SummaryHeader'
import { LesionTable } from '../components/summary/LesionTable'
import { RecistPanel } from '../components/summary/RecistPanel'
import type { Override } from '../components/summary/DoctorAssessment'
import { confirmTimepointSummary, fetchTimepointSummary } from '../services/summary'

export function SummaryView() {
  const { timepointId = '' } = useParams()
  return <StudySummary key={timepointId} timepointId={timepointId} />
}

function StudySummary({ timepointId }: { timepointId: string }) {
  const t = TEXTS.summary
  const navigate = useNavigate()
  const {
    data: summary,
    error,
    mutate,
    isValidating
  } = useSWR(['summary', timepointId], () => fetchTimepointSummary(timepointId))
  const [override, setOverride] = useState<Override | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')
  const back = (focusObservationId?: string) =>
    navigate(ROUTES.timepointById(timepointId), { state: { focusObservationId } })
  if (error || !summary)
    return (
      <main className="flex h-screen flex-col items-center justify-center gap-3">
        {error ? (
          <>
            <p role="alert">{error.message}</p>
            <Button onClick={() => back()}>Wróć do badania</Button>
          </>
        ) : (
          t.loading
        )}
      </main>
    )
  async function approve() {
    if (override || !summary?.canConfirm || saving || isValidating) return
    setConfirm(false)
    setSaving(true)
    setFailure('')
    try {
      await mutate(await confirmTimepointSummary(summary), { revalidate: false })
    } catch (e) {
      setFailure((e as Error).message)
      await mutate().catch(() => {})
    } finally {
      setSaving(false)
    }
  }
  const copy = t.recistCard.confirmDialog
  return (
    <main className="mx-auto flex h-screen w-full max-w-[1600px] flex-col gap-3 overflow-hidden p-4 text-text-primary">
      <SummaryHeader
        patient={summary.patient}
        treatment={summary.treatment}
        timepointCode={summary.timepoint.code}
        timepointDate={summary.timepoint.date}
        isBaseline={summary.timepoint.isBaseline}
        onBackToTimepoint={() => back()}
      />
      {failure && (
        <p role="alert" className="rounded-lg bg-status-error-soft p-3 text-brand-dark">
          {failure}
        </p>
      )}
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        <LesionTable
          lesions={summary.lesions}
          targetCount={summary.sld.targetCount}
          onNavigateToObservation={back}
        />
        <RecistPanel
          sld={summary.sld}
          recist={summary.recist}
          timepointStatus={summary.timepoint.status}
          override={override}
          onOverride={setOverride}
          canConfirm={!override && summary.canConfirm && !isValidating && !saving}
          isConfirming={saving}
          blockingIssues={summary.blockingIssues}
          onRequestConfirm={() => setConfirm(true)}
          onNavigateToObservation={back}
        />
      </div>
      <ConfirmDialog
        open={confirm && !override}
        title={copy.title}
        description={summary.timepoint.isBaseline ? 'Badanie wyjściowe zostanie zatwierdzone.' : 'Zapisany zostanie wynik kalkulatora RECIST i status badania.'}
        confirmLabel={copy.confirmLabel}
        cancelLabel={copy.cancelLabel}
        confirmVariant="primary"
        onConfirm={approve}
        onCancel={() => setConfirm(false)}
      />
    </main>
  )
}
