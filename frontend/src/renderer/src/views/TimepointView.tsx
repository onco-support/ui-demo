import React, { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { RECIST } from '../constants/recist'
import { ROUTES } from '../constants/routes'
import { TEXTS } from '../constants/texts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { TimepointHeader } from '../components/timepoint/TimepointHeader'
import { ObservationList } from '../components/timepoint/ObservationList'
import { ReportTextViewer } from '../components/timepoint/ReportTextViewer'
import { ObservationPanel } from '../components/timepoint/ObservationPanel'
import {
  extraction,
  deleteTimepointObservation,
  fetchTimepointBundle,
  fetchTreatmentDefaultTimepointId,
  saveTimepointObservation,
  updateTimepointUnequivocalProgression
} from '../services/api'
import useSWR from 'swr'
import { reportIndex } from '../services/quotes'
import type { Observation } from '../types/observation'
import type { TimepointBundle } from '../types/timepoint'

type ConfirmMode = 'delete' | 'reject' | 'cancel' | 'leave_edit' | 'abort_ai' | null

interface ConfirmConfig {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  confirmVariant: 'danger' | 'primary'
  onConfirm: () => void
}

/* Route container responsible for fetching the active timepoint bundle and pinned timeline items */
export function TimepointView(): React.JSX.Element {
  const t = TEXTS.timepoint
  const { timepointId = '' } = useParams<{ timepointId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const focusObservationId =
    (location.state as { focusObservationId?: string } | null)?.focusObservationId ?? null

  const [pinnedByTreatment, setPinnedByTreatment] = useState<Record<string, string[]>>({})
  const {
    data: bundle,
    error,
    isLoading,
    mutate
  } = useSWR(['study', timepointId], () => fetchTimepointBundle(timepointId), {
    refreshInterval: (data) => (data?.activeTimepoint.status === 'computing' ? 3000 : 0),
    revalidateOnReconnect: false
  })
  if (isLoading) {
    return (
      <main className="flex h-screen items-center justify-center bg-surface-page p-6 text-sm text-text-muted">
        {t.loadingTimepoint}
      </main>
    )
  }

  if (error || !bundle) {
    return (
      <main className="flex h-screen flex-col items-center justify-center gap-3 bg-surface-page p-6 text-center">
        <h1 className="text-base font-semibold text-text-primary">
          {error?.message || t.notFound.title} (<span>{timepointId}</span>)
        </h1>
        <Button onClick={() => void mutate().catch(() => {})}>Spróbuj ponownie</Button>
        <Button type="button" onClick={() => navigate(ROUTES.dashboard)}>
          {t.notFound.backButton}
        </Button>
      </main>
    )
  }

  const treatmentKey = bundle.selectedTreatmentId
  const pinnedTimepointIds = pinnedByTreatment[treatmentKey] ?? []

  const handleTogglePinTimepoint = (id: string): void => {
    setPinnedByTreatment((prev) => {
      const current = prev[treatmentKey] ?? []
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
      return { ...prev, [treatmentKey]: next }
    })
  }

  /* Keying by activeTimepoint.id resets local draft/selection state cleanly when switching studies */
  return (
    <TimepointContent
      key={`${bundle.activeTimepoint.id}:${focusObservationId ?? ''}`}
      bundle={bundle}
      onSaved={(updated) => mutate(updated, { revalidate: false })}
      initialFocusObservationId={focusObservationId}
      pinnedTimepointIds={pinnedTimepointIds}
      onTogglePinTimepoint={handleTogglePinTimepoint}
    />
  )
}

interface TimepointContentProps {
  bundle: TimepointBundle
  onSaved: (updated: TimepointBundle) => Promise<unknown>
  initialFocusObservationId?: string | null
  pinnedTimepointIds: string[]
  onTogglePinTimepoint: (id: string) => void
}

/* Three-column clinical workstation: lesion list, interactive radiology report viewer, and details/edit panel */
function TimepointContent({
  bundle,
  onSaved,
  initialFocusObservationId,
  pinnedTimepointIds,
  onTogglePinTimepoint
}: TimepointContentProps): React.JSX.Element {
  const t = TEXTS.timepoint
  const navigate = useNavigate()
  const scrollSeqRef = useRef(0)

  const initialObs = initialFocusObservationId
    ? (bundle.observations.find((o) => o.id === initialFocusObservationId) ?? null)
    : null

  const { timepoints, observations, activeTimepoint } = bundle
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [manual, setManual] = useState(false)
  async function run(task: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await task()
    } catch (e) {
      setFailure((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const [selectedObsId, setSelectedObsId] = useState<string | null>(initialObs?.id ?? null)
  const [hoveredObsId, setHoveredObsId] = useState<string | null>(null)
  const [scrollTarget, setScrollTarget] = useState<{
    spanId: string
    seq: number
  } | null>(initialObs?.sourceSpans[0] ? { spanId: initialObs.sourceSpans[0].id, seq: 1 } : null)

  /* Active observation draft and edit-mode lifecycle flags */
  const [draft, setDraft] = useState<Observation | null>(initialObs ? { ...initialObs } : null)
  const [isEditing, setIsEditing] = useState(
    initialObs ? initialObs.verificationStatus !== 'approved' : false
  )
  const [isNewDraft, setIsNewDraft] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [confirmMode, setConfirmMode] = useState<ConfirmMode>(null)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const job =
    manual && activeTimepoint.aiJobStatus !== 'processing'
      ? 'completed'
      : activeTimepoint.aiJobStatus
  const isAiLocked =
    job === 'processing' || job === 'queued' || (job === 'failed' && !observations.length)
  const missingName = Boolean(draft && isEditing && !draft.name.trim())
  const targetLimitReached = failure.includes('maksymalnie 5')
  const organTargetLimitReached = failure.includes('maksymalnie 2')

  const missingPrimaryDimension = useMemo(() => {
    if (
      !draft ||
      !isEditing ||
      draft.type !== 'target' ||
      draft.tooSmallToMeasure ||
      draft.notEvaluated
    ) {
      return false
    }
    const primaryValue = draft.isLymphNode ? draft.shortAxisMm : draft.longAxisMm
    return primaryValue === null || !Number.isInteger(primaryValue) || primaryValue < 0
  }, [draft, isEditing])

  /* Prompts for confirmation before discarding unsaved edits on navigation or selection change */
  const runWithEditGuard = (action: () => void): void => {
    setFailure('')
    if (isEditing && (isDirty || isNewDraft)) {
      setPendingAction(() => action)
      setConfirmMode('leave_edit')
      return
    }
    action()
  }

  /* Switches active treatment line to its default timepoint after edit guard check */
  const handleSelectTreatment = (nextTreatmentId: string): void => {
    if (nextTreatmentId === bundle.selectedTreatmentId) return
    runWithEditGuard(() => {
      void run(async () => {
        const next = await fetchTreatmentDefaultTimepointId(nextTreatmentId)
        if (!next) throw new Error('Brak badań w tej linii leczenia.')
        navigate(ROUTES.timepointById(next))
      })
    })
  }

  /* Selects or deselects an observation; opens unapproved proposals directly in edit mode */
  const selectObservationById = (id: string): void => {
    runWithEditGuard(() => {
      if (id === selectedObsId) {
        setSelectedObsId(null)
        setDraft(null)
        setScrollTarget(null)
        setIsEditing(false)
        setIsNewDraft(false)
        setIsDirty(false)
        return
      }
      const found = observations.find((o) => o.id === id) ?? null
      setSelectedObsId(found?.id ?? null)
      setScrollTarget(null)
      setDraft(found ? { ...found } : null)
      setIsEditing(found ? found.verificationStatus !== 'approved' : false)
      setIsNewDraft(false)
      setIsDirty(false)
    })
  }

  /* Creates a new target/nontarget lesion at Baseline, or a new metastatic lesion ('new') on follow-ups */
  const startNewObservation = (initialSpan?: { startOffset: number; endOffset: number }): void => {
    runWithEditGuard(() => {
      const stamp = Date.now()
      const existingTargets = observations.filter((o) => o.type === 'target').length
      const nextIndex = observations.reduce((max, o) => Math.max(max, o.displayIndex), 0) + 1
      const initialType = !activeTimepoint.isBaseline
        ? 'new'
        : existingTargets >= RECIST.maxTargetLesions
          ? 'nontarget'
          : 'target'

      const fresh: Observation = {
        id: `obs_${stamp}`,
        lesionId: `les_${stamp}`,
        timepointId: activeTimepoint.id,
        originTimepointId: activeTimepoint.id,
        originTimepointCode: activeTimepoint.code,
        displayIndex: nextIndex,
        name: '',
        organ: t.panel.organs[0],
        type: initialType,
        isLymphNode: false,
        verificationStatus: 'approved',
        longAxisMm: null,
        shortAxisMm: null,
        tooSmallToMeasure: false,
        notEvaluated: false,
        nontargetStatus: 'present',
        notes: '',
        sourceSpans: initialSpan ? [{ id: `sp_${stamp}`, ...initialSpan, isMain: true }] : [],
        history: []
      }
      setSelectedObsId(fresh.id)
      setScrollTarget(null)
      setDraft(fresh)
      setIsEditing(true)
      setIsNewDraft(true)
      setIsDirty(true)
    })
  }

  /* Draft mutation and report span attachment/detachment handlers */
  const handlePatchDraft = (patch: Partial<Observation>): void => {
    setFailure('')
    setDraft((prev) => (prev ? { ...prev, ...patch } : null))
    setIsDirty(true)
  }

  const updateSpans = (spans: Observation['sourceSpans']): void => {
    if (!draft) return
    const index = reportIndex(bundle.reportMeta.sourceText)
    handlePatchDraft({
      sourceSpans: spans,
      quotes: draft.quotes?.map((tk) => tk.code === activeTimepoint.code
        ? { ...tk, excerpts: spans.map(index.context) }
        : tk)
    })
  }

  const handleAttachSpan = (startOffset: number, endOffset: number): void => {
    if (!draft) return
    const duplicate = draft.sourceSpans.some(
      (s) => s.startOffset === startOffset && s.endOffset === endOffset
    )
    if (duplicate) return

    const id = `sp_${Date.now()}`
    updateSpans([...draft.sourceSpans, { id, startOffset, endOffset, isMain: !draft.sourceSpans.length }])
    handleFocusSpan(id)
  }

  const handleRemoveSpan = (spanId: string): void => {
    if (!draft) return
    updateSpans(
      draft.sourceSpans
        .filter((s) => s.id !== spanId)
        .map((s, i) => ({ ...s, isMain: i === 0 }))
    )
    setScrollTarget(null)
  }

  /* Increments sequence counter so clicking the same linked quote twice still triggers scroll */
  const handleFocusSpan = (spanId: string): void => {
    scrollSeqRef.current += 1
    setScrollTarget({ spanId, seq: scrollSeqRef.current })
  }

  /* Approves and persists current observation draft */
  const handleAcceptDraft = (): void => {
    if (
      !draft ||
      missingName ||
      targetLimitReached ||
      organTargetLimitReached ||
      missingPrimaryDimension
    ) {
      return
    }

    const approvedDraft: Observation = {
      ...draft,
      name: draft.name.trim(),
      verificationStatus: 'approved',
      confidence: undefined,
      aiWarnings: undefined
    }

    void run(async () => {
      const { bundle: updated, savedId } = await saveTimepointObservation(
        bundle,
        approvedDraft,
        isNewDraft
      )
      await onSaved(updated)
      const saved = updated.observations.find((o) => o.id === savedId) ?? null
      setDraft(saved)
      setScrollTarget(null)
      setSelectedObsId(saved?.id ?? null)
      setIsEditing(false)
      setIsNewDraft(false)
      setIsDirty(false)
    })
  }

  /* Draft discard, cancel, delete/reject, and AI extraction control handlers */
  const discardCurrentDraft = (): void => {
    if (isNewDraft) {
      setSelectedObsId(null)
      setDraft(null)
      setIsEditing(false)
      setIsNewDraft(false)
      setIsDirty(false)
      return
    }

    const original = observations.find((o) => o.id === selectedObsId) ?? null
    if (!original || original.verificationStatus !== 'approved') {
      setSelectedObsId(null)
      setDraft(null)
      setIsEditing(false)
      setIsDirty(false)
      return
    }

    setDraft({ ...original })
    setScrollTarget(null)
    setIsEditing(false)
    setIsDirty(false)
  }

  const executeCancelDraft = (): void => {
    setConfirmMode(null)
    setPendingAction(null)
    discardCurrentDraft()
  }

  const executeLeaveEdit = (): void => {
    const nextAction = pendingAction
    setConfirmMode(null)
    setPendingAction(null)
    discardCurrentDraft()
    nextAction?.()
  }

  const handleRequestCancel = (): void => {
    if (isDirty || isNewDraft) {
      setConfirmMode('cancel')
      return
    }
    executeCancelDraft()
  }

  const handleRequestDeleteOrReject = (): void => {
    if (!draft) return
    setConfirmMode(draft.verificationStatus === 'ai_proposal' ? 'reject' : 'delete')
  }

  const executeDeleteOrReject = (): void => {
    if (!draft) return
    setConfirmMode(null)
    void run(async () => {
      await onSaved(await deleteTimepointObservation(activeTimepoint.id, draft.lesionId))
      setSelectedObsId(null)
      setDraft(null)
      setIsEditing(false)
      setIsNewDraft(false)
      setIsDirty(false)
    })
  }

  const handleExtraction = (cancel: boolean) => {
    setConfirmMode(null)
    void run(async () => {
      await onSaved(await extraction(activeTimepoint, cancel))
      setManual(cancel)
      setSelectedObsId(null)
      setDraft(null)
      setIsEditing(false)
    })
  }
  const executeAbortAi = () => handleExtraction(true)
  const handleRetryAi = () => {
    if (
      window.confirm(
        'Analiza AI może wysłać opis do zewnętrznego dostawcy. Uruchomić dla danych testowych?'
      )
    )
      handleExtraction(false)
  }
  const handleToggleUnequivocalProgression = (value: boolean) =>
    void run(async () => {
      await onSaved(await updateTimepointUnequivocalProgression(activeTimepoint.id, value))
    })

  /* Reflects live draft edits (e.g. newly attached quotes) in the report viewer before saving */
  const viewerObservations = useMemo(() => {
    if (!draft) return observations
    if (isNewDraft) return [...observations, draft]
    return observations.map((o) => (o.id === draft.id ? draft : o))
  }, [observations, draft, isNewDraft])

  const verifiedCount = observations.filter((o) => o.verificationStatus === 'approved').length

  /* Confirmation dialog copy and handler lookup for all destructive or interrupting actions */
  const cd = t.confirmDialog
  const confirmConfigs: Record<Exclude<ConfirmMode, null>, ConfirmConfig> = {
    delete: {
      title: cd.deleteTitle,
      description: cd.deleteDescription,
      confirmLabel: cd.deleteConfirm,
      cancelLabel: cd.keepEditing,
      confirmVariant: 'danger',
      onConfirm: executeDeleteOrReject
    },
    reject: {
      title: cd.rejectTitle,
      description: cd.rejectDescription,
      confirmLabel: cd.rejectConfirm,
      cancelLabel: cd.keepEditing,
      confirmVariant: 'danger',
      onConfirm: executeDeleteOrReject
    },
    cancel: {
      title: cd.cancelTitle,
      description: cd.cancelDescription,
      confirmLabel: cd.cancelConfirm,
      cancelLabel: cd.keepEditing,
      confirmVariant: 'danger',
      onConfirm: executeCancelDraft
    },
    leave_edit: {
      title: cd.leaveEditTitle,
      description: cd.leaveEditDescription,
      confirmLabel: cd.leaveEditConfirm,
      cancelLabel: cd.stayInEdit,
      confirmVariant: 'danger',
      onConfirm: executeLeaveEdit
    },
    abort_ai: {
      title: cd.abortAiTitle,
      description: activeTimepoint.isBaseline
        ? cd.abortAiBaselineDescription
        : cd.abortAiDescription,
      confirmLabel: cd.abortAiConfirm,
      cancelLabel: cd.keepEditing,
      confirmVariant: 'primary',
      onConfirm: executeAbortAi
    }
  }

  const confirmConfig = confirmMode ? confirmConfigs[confirmMode] : null

  return (
    <main
      inert={busy}
      aria-busy={busy}
      className="mx-auto flex h-screen w-full max-w-[1600px] flex-col gap-3 overflow-hidden p-4 text-text-primary"
    >
      {failure && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg bg-status-error-soft px-4 py-2 text-sm text-brand-dark"
        >
          {failure}
          <Button variant="ghost" onClick={() => setFailure('')}>
            Zamknij
          </Button>
        </div>
      )}
      <TimepointHeader
        patient={bundle.patient}
        treatments={bundle.treatments}
        selectedTreatmentId={bundle.selectedTreatmentId}
        onSelectTreatment={handleSelectTreatment}
        timepoints={timepoints}
        activeTimepointId={activeTimepoint.id}
        pinnedTimepointIds={pinnedTimepointIds}
        onTogglePinTimepoint={onTogglePinTimepoint}
        onSelectTimepoint={(nextTimepointId) =>
          runWithEditGuard(() => navigate(ROUTES.timepointById(nextTimepointId)))
        }
        verifiedCount={verifiedCount}
        totalCount={observations.length}
        canOpenSummary={
          !isAiLocked &&
          !isEditing &&
          observations.length > 0 &&
          verifiedCount === observations.length
        }
        onBackToDashboard={() => runWithEditGuard(() => navigate(ROUTES.dashboard))}
        onOpenSummary={() =>
          runWithEditGuard(() => navigate(ROUTES.timepointSummaryById(activeTimepoint.id)))
        }
      />

      {/* Three-column workspace: observations | radiology report | inspector/editor */}
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto">
        <ObservationList
          activeTimepointId={activeTimepoint.id}
          observations={isAiLocked ? [] : observations}
          selectedId={selectedObsId}
          hoveredId={hoveredObsId}
          aiJobStatus={job}
          isLocked={isAiLocked}
          isBaseline={Boolean(activeTimepoint.isBaseline)}
          unequivocalProgression={Boolean(activeTimepoint.unequivocalProgression)}
          onToggleUnequivocalProgression={handleToggleUnequivocalProgression}
          onSelect={selectObservationById}
          onHover={setHoveredObsId}
          onCreateNew={() => startNewObservation()}
        />

        <ReportTextViewer
          title={bundle.reportMeta.title}
          radiologist={bundle.reportMeta.radiologist}
          date={bundle.reportMeta.date}
          sourceText={bundle.reportMeta.sourceText}
          observations={isAiLocked ? [] : viewerObservations}
          selectedObservationId={selectedObsId}
          hoveredObservationId={hoveredObsId}
          scrollTarget={scrollTarget}
          isEditingObservation={Boolean(draft && isEditing)}
          selectionDisabled={isAiLocked}
          onSelectObservation={selectObservationById}
          onHoverObservation={setHoveredObsId}
          onRemoveSpan={handleRemoveSpan}
          onFocusSpan={handleFocusSpan}
          onAttachSpanToActive={handleAttachSpan}
          onCreateObservationFromSpan={(startOffset, endOffset) =>
            startNewObservation({ startOffset, endOffset })
          }
        />

        <ObservationPanel
          activeTimepointId={activeTimepoint.id}
          isBaseline={Boolean(activeTimepoint.isBaseline)}
          aiJobStatus={job}
          draft={draft}
          isEditing={isEditing}
          isNew={isNewDraft}
          missingName={missingName}
          targetLimitReached={targetLimitReached}
          organTargetLimitReached={organTargetLimitReached}
          missingPrimaryDimension={missingPrimaryDimension}
          onStartEdit={() => setIsEditing(true)}
          onChangeDraft={handlePatchDraft}
          onAccept={handleAcceptDraft}
          onRequestCancel={handleRequestCancel}
          onRequestDeleteOrReject={handleRequestDeleteOrReject}
          onRequestAbortAi={() => setConfirmMode('abort_ai')}
          onRetryAi={handleRetryAi}
          onManualEntry={() => {
            setManual(true)
            startNewObservation()
          }}
        />
      </div>

      <ConfirmDialog
        open={confirmConfig !== null}
        title={confirmConfig?.title ?? ''}
        description={confirmConfig?.description ?? ''}
        confirmLabel={confirmConfig?.confirmLabel ?? ''}
        cancelLabel={confirmConfig?.cancelLabel ?? t.confirmDialog.keepEditing}
        confirmVariant={confirmConfig?.confirmVariant}
        onConfirm={() => confirmConfig?.onConfirm()}
        onCancel={() => {
          setConfirmMode(null)
          setPendingAction(null)
        }}
      />
    </main>
  )
}
