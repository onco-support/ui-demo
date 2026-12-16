import React, { useMemo } from 'react'
import { AlertCircle, AlertTriangle, Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { RECIST } from '../../constants/recist'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { VerificationBadge } from '../ui/VerificationBadge'
import { LesionHistoryChart } from './LesionHistoryChart'
import type {
  AiJobStatus,
  NontargetStatus,
  Observation,
  ObservationType,
  Organ
} from '../../types/observation'

import { QuoteHistory } from './QuoteHistory'

interface ObservationPanelProps {
  activeTimepointId: string
  isBaseline: boolean
  sourceText: string
  aiJobStatus: AiJobStatus
  draft: Observation | null
  isEditing: boolean
  isNew: boolean
  missingName: boolean
  targetLimitReached: boolean
  organTargetLimitReached: boolean
  missingPrimaryDimension: boolean
  onStartEdit: () => void
  onChangeDraft: (patch: Partial<Observation>) => void
  onRemoveSpan: (spanId: string) => void
  onFocusSpan: (spanId: string) => void
  onAccept: () => void
  onRequestCancel: () => void
  onRequestDeleteOrReject: () => void
  onRequestAbortAi: () => void
  onRetryAi: () => void
  onManualEntry: () => void
}

const BLOCKED_INT_KEYS = new Set(['.', ',', 'e', 'E', '+', '-'])

/* Parses a non-negative integer millimeter value; returns undefined to reject invalid/fractional input */
function parseIntegerMm(raw: string): number | null | undefined {
  if (raw === '') return null
  if (!/^\d+$/.test(raw)) return undefined
  return Number.parseInt(raw, 10)
}

/* Right inspector/editor panel handling AI status screens, read-only lesion details, and RECIST-validated editing */
export function ObservationPanel({
  activeTimepointId,
  isBaseline,
  sourceText,
  aiJobStatus,
  draft,
  isEditing,
  isNew,
  missingName,
  targetLimitReached,
  organTargetLimitReached,
  missingPrimaryDimension,
  onStartEdit,
  onChangeDraft,
  onRemoveSpan,
  onFocusSpan,
  onAccept,
  onRequestCancel,
  onRequestDeleteOrReject,
  onRequestAbortAi,
  onRetryAi,
  onManualEntry
}: ObservationPanelProps): React.JSX.Element {
  const t = TEXTS.timepoint.panel
  const obsTexts = TEXTS.timepoint.observations
  const unit = TEXTS.timepoint.unitMm
  const emptyValue = TEXTS.timepoint.emptyValue

  const organOptions = useMemo(
    () =>
      Array.from(new Set([...t.organs, draft?.organ].filter((v): v is string => Boolean(v)))).map(
        (organ) => ({ value: organ, label: organ })
      ),
    [t.organs, draft?.organ]
  )

  const typeOptions = useMemo(() => {
    const allowed: ObservationType[] = isBaseline
      ? ['target', 'nontarget']
      : ['target', 'nontarget', 'new']
    return allowed.map((type) => ({ value: type, label: t.observationTypes[type] }))
  }, [isBaseline, t.observationTypes])

  const nontargetStatusOptions = useMemo(
    () => [
      { value: 'present', label: t.nontargetStatuses.present },
      { value: 'absent', label: t.nontargetStatuses.absent },
      { value: 'not_evaluated', label: t.nontargetStatuses.not_evaluated }
    ],
    [t.nontargetStatuses]
  )

  const panelWidthClass = 'w-80 lg:w-[340px] xl:w-96 2xl:w-[420px]'

  /* Empty/status states shown when AI extraction is pending, failed, or no lesion is selected */
  if (aiJobStatus === 'queued' && !draft) {
    return (
      <aside
        className={`flex ${panelWidthClass} shrink-0 flex-col items-center justify-center rounded-xl border border-brand-accent/25 bg-surface-card p-6 text-center`}
      >
        <h3 className="text-sm font-semibold">Badanie oczekuje na analizę</h3>
        <p className="my-3 text-xs leading-relaxed text-text-muted">
          Analiza AI wymaga konfiguracji backendu i wysyła opis do zewnętrznego dostawcy. Używaj
          tylko danych testowych.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={onRetryAi}>Rozpocznij analizę AI</Button>
          <Button variant="secondary" onClick={onManualEntry}>
            {t.manualEntryButton}
          </Button>
        </div>
      </aside>
    )
  }
  if (aiJobStatus === 'processing') {
    return (
      <aside
        className={`flex ${panelWidthClass} shrink-0 flex-col items-center justify-center rounded-xl border border-brand-accent/25 bg-surface-card p-6 text-center`}
      >
        <h3 className="text-sm font-semibold text-text-primary">{t.aiProcessingTitle}</h3>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-text-muted">
          {t.aiProcessingDescription}
        </p>
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onRequestAbortAi}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.abortAiButton}</span>
          </Button>
        </div>
      </aside>
    )
  }

  if (aiJobStatus === 'failed' && !draft) {
    return (
      <aside
        className={`flex ${panelWidthClass} shrink-0 flex-col items-center justify-center rounded-xl border border-brand-accent/25 bg-surface-card p-6 text-center`}
      >
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-status-error-soft text-status-error">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-text-primary">{t.aiFailedTitle}</h3>
        <p className="mt-1.5 max-w-xs text-xs text-text-muted">{t.aiFailedDescription}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="primary" size="sm" onClick={onRetryAi}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.retryAiButton}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onManualEntry}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.manualEntryButton}</span>
          </Button>
        </div>
      </aside>
    )
  }

  if (!draft) {
    return (
      <aside
        className={`flex ${panelWidthClass} shrink-0 flex-col items-center justify-center rounded-xl border border-brand-accent/25 bg-surface-card p-6 text-center`}
      >
        <p className="text-sm font-medium text-text-primary">{t.emptySelectionTitle}</p>
        <p className="mt-1 max-w-xs text-xs text-text-muted">{t.emptySelectionDescription}</p>
      </aside>
    )
  }

  /* Identity & lifecycle permissions derived from lesion origin timepoint */
  const isOriginTimepoint = isNew || draft.originTimepointId === activeTimepointId
  const canEditIdentity = isOriginTimepoint
  const canChangeType = isBaseline && isOriginTimepoint
  const canDelete = !isNew && isOriginTimepoint
  const showPresenceSelect =
    draft.type === 'nontarget' || (draft.type === 'new' && !isOriginTimepoint)

  /* Field visibility and AI diagnostic display flags derived from current draft state */
  const showLongAxis = draft.type === 'target' || draft.type === 'new'
  const showShortAxis = draft.type === 'target' || draft.type === 'new' || draft.isLymphNode
  const isTargetTooSmall = draft.type === 'target' && draft.tooSmallToMeasure
  const isTargetNotEvaluated = draft.type === 'target' && draft.notEvaluated
  const areDimensionsDisabled = isTargetTooSmall || isTargetNotEvaluated

  const showAiDiagnostics =
    !isNew &&
    draft.verificationStatus !== 'approved' &&
    (typeof draft.confidence === 'number' || (draft.aiWarnings?.length ?? 0) > 0)
  const confidencePercent =
    typeof draft.confidence === 'number' ? Math.round(draft.confidence * 100) : null
  const isLowConfidence =
    typeof draft.confidence === 'number' && draft.confidence < RECIST.lowConfidenceThreshold

  const panelTitle = isNew ? t.newTitle : isEditing ? t.editTitle : t.readTitle
  const canAccept =
    !missingName && !targetLimitReached && !organTargetLimitReached && !missingPrimaryDimension

  const handleAxisKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (BLOCKED_INT_KEYS.has(event.key)) {
      event.preventDefault()
    }
  }

  const handleAxisChange = (field: 'longAxisMm' | 'shortAxisMm', raw: string): void => {
    const parsed = parseIntegerMm(raw)
    if (parsed === undefined) return
    onChangeDraft({ [field]: parsed })
  }

  return (
    <aside
      className={`flex ${panelWidthClass} shrink-0 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card`}
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-brand-accent/20 px-4">
        <h2 className="truncate text-sm font-semibold text-text-primary">{panelTitle}</h2>
        {!isNew && <VerificationBadge status={draft.verificationStatus} />}
      </div>

      {!isEditing ? (
        /* Read-only details view with chart and clickable source quotes */
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 custom-scrollbar">
          <LesionHistoryChart
            type={draft.type}
            isLymphNode={draft.isLymphNode}
            history={draft.history}
          />

          <div className="space-y-3">
            <div>
              <div className="text-xs font-medium text-text-muted">{t.nameLabel}</div>
              <div className="mt-0.5 text-sm wrap-anywhere font-semibold text-text-primary">
                {draft.name || obsTexts.untitled}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-medium text-text-muted">{t.organLabel}</div>
                <div className="mt-0.5 text-sm text-text-primary">{draft.organ}</div>
              </div>

              <div>
                <div className="text-xs font-medium text-text-muted">{t.typeLabel}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-text-primary">
                  <span>{t.observationTypes[draft.type]}</span>
                  {draft.type === 'new' && !isOriginTimepoint && draft.originTimepointCode && (
                    <span className="text-xs text-text-muted">
                      (od {draft.originTimepointCode})
                    </span>
                  )}
                  {draft.isLymphNode && (
                    <span className="rounded bg-surface-page px-1.5 py-0.5 text-xs font-medium text-brand-primary-strong">
                      {t.lymphNodeBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {showPresenceSelect && (
            <div className="border-t border-brand-accent/15 pt-3">
              <div className="text-xs font-medium text-text-muted">{t.nontargetStatusLabel}</div>
              <div className="mt-0.5 text-sm text-text-primary">
                {t.nontargetStatuses[draft.nontargetStatus]}
              </div>
            </div>
          )}

          {(showLongAxis || showShortAxis) && (
            <div className="space-y-2 border-t border-brand-accent/15 pt-3">
              {isTargetNotEvaluated ? (
                <div className="text-sm font-medium text-text-primary">
                  {t.notEvaluatedReadValue}
                </div>
              ) : isTargetTooSmall ? (
                <div className="text-sm font-medium text-text-primary">{t.tooSmallReadValue}</div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {showLongAxis && (
                    <div>
                      <div className="flex h-5 items-center gap-1.5 text-xs font-medium text-text-muted">
                        <span className="whitespace-nowrap">{t.longAxisLabel}</span>
                        {!draft.isLymphNode && (
                          <span className="shrink-0 rounded bg-surface-page px-1.5 py-0.5 text-xs font-semibold leading-none text-brand-primary-strong">
                            {t.recistPrimaryTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-text-primary">
                        {draft.longAxisMm !== null ? `${draft.longAxisMm} ${unit}` : emptyValue}
                      </div>
                    </div>
                  )}

                  {showShortAxis && (
                    <div>
                      <div className="flex h-5 items-center gap-1.5 text-xs font-medium text-text-muted">
                        <span className="whitespace-nowrap">{t.shortAxisLabel}</span>
                        {draft.isLymphNode && (
                          <span className="shrink-0 rounded bg-surface-page px-1.5 py-0.5 text-xs font-semibold leading-none text-brand-primary-strong">
                            {t.recistPrimaryTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-text-primary">
                        {draft.shortAxisMm !== null ? `${draft.shortAxisMm} ${unit}` : emptyValue}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <QuoteHistory key={draft.lesionId} observation={draft} />
          <div className="space-y-2 border-t border-brand-accent/15 pt-3">
            <span className="block text-xs font-medium text-text-muted">
              {t.linkedSpansTitle} ({draft.sourceSpans.length})
            </span>

            {draft.sourceSpans.length === 0 ? (
              <p className="text-xs italic text-text-muted">{t.linkedSpansEmptyRead}</p>
            ) : (
              <div className="space-y-1.5">
                {draft.sourceSpans.map((span) => (
                  <button
                    key={span.id}
                    type="button"
                    onClick={() => onFocusSpan(span.id)}
                    title={t.focusSpanTitle}
                    className="block w-full cursor-pointer rounded-lg border border-brand-accent/25 bg-surface-page/50 px-3 py-2 text-left text-xs leading-relaxed text-text-primary transition-colors hover:border-brand-accent hover:bg-surface-page"
                  >
                    <span className="whitespace-pre-wrap wrap-break-word">
                      „{sourceText.slice(span.startOffset, span.endOffset)}”
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-brand-accent/15 pt-3">
            <div className="text-xs font-medium text-text-muted">{t.notesLabel}</div>
            <p className="whitespace-pre-wrap wrap-anywhere text-xs leading-relaxed text-text-primary">
              {draft.notes.trim() || emptyValue}
            </p>
          </div>
        </div>
      ) : (
        /* Edit mode form with AI diagnostics, integer dimension inputs, and RECIST limit validation */
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 custom-scrollbar">
          {showAiDiagnostics && (
            <div
              className={`space-y-2 rounded-lg border px-3 py-2.5 text-xs ${
                isLowConfidence || (draft.aiWarnings?.length ?? 0) > 0
                  ? 'border-status-action/30 bg-status-action-soft/45'
                  : 'border-brand-accent/25 bg-surface-page/60'
              }`}
            >
              {confidencePercent !== null && (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-text-muted">{t.aiConfidenceLabel}</span>
                  <span
                    className={`font-semibold ${
                      isLowConfidence ? 'text-status-action' : 'text-text-primary'
                    }`}
                  >
                    {confidencePercent}%
                  </span>
                </div>
              )}

              {draft.aiWarnings && draft.aiWarnings.length > 0 && (
                <ul className="space-y-1.5 border-t border-brand-accent/20 pt-2">
                  {draft.aiWarnings.map((warning, idx) => (
                    <li
                      key={`${warning.code}_${idx}`}
                      className="flex items-start gap-1.5 leading-snug text-text-primary"
                    >
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-action"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="font-medium">{t.aiWarnings[warning.code]}</strong>
                        {warning.message ? ` — ${warning.message}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {canEditIdentity ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">
                  {t.nameLabel}
                </label>
                <Input
                  type="text"
                  aria-label={t.nameLabel}
                  value={draft.name}
                  onChange={(e) => onChangeDraft({ name: e.target.value })}
                  placeholder={t.namePlaceholder}
                  className={`w-full ${missingName ? 'border-status-error' : ''}`}
                />
                {missingName && (
                  <p role="alert" className="mt-1 text-xs font-medium text-status-error">
                    {t.missingNameError}
                  </p>
                )}
              </div>

              <div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="mb-1 block truncate text-xs font-medium text-text-muted">
                      {t.organLabel}
                    </label>
                    <Select
                      ariaLabel={t.organLabel}
                      value={draft.organ}
                      options={organOptions}
                      hasError={organTargetLimitReached}
                      onChange={(value) => onChangeDraft({ organ: value as Organ })}
                    />
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1 block truncate text-xs font-medium text-text-muted">
                      {t.typeLabel}
                    </label>
                    {canChangeType ? (
                      <Select
                        ariaLabel={t.typeLabel}
                        value={draft.type}
                        options={typeOptions}
                        hasError={targetLimitReached || organTargetLimitReached}
                        onChange={(value) => onChangeDraft({ type: value as ObservationType })}
                      />
                    ) : (
                      <div className="flex h-10 items-center rounded-lg border border-brand-accent/25 bg-surface-page/55 px-3.5 text-sm text-text-primary">
                        {t.observationTypes[draft.type]}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-text-primary">
                <input
                  type="checkbox"
                  checked={draft.isLymphNode}
                  onChange={(e) => onChangeDraft({ isLymphNode: e.target.checked })}
                  className="cursor-pointer rounded border-brand-accent/50 accent-brand-primary"
                />
                <span>{t.lymphNodeLabel}</span>
              </label>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border border-brand-accent/25 bg-surface-page/55 p-3">
              <div className="text-sm font-semibold text-text-primary">
                {draft.name || obsTexts.untitled}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                <span>{draft.organ}</span>
                <span>·</span>
                <span>{t.observationTypes[draft.type]}</span>
                {draft.type === 'new' && draft.originTimepointCode && (
                  <span>(od {draft.originTimepointCode})</span>
                )}
                {draft.isLymphNode && (
                  <span className="rounded bg-surface-card px-1.5 py-0.5 text-xs font-medium text-brand-primary-strong">
                    {t.lymphNodeBadge}
                  </span>
                )}
              </div>
            </div>
          )}

          {showPresenceSelect && (
            <div>
              <label className="mb-1 block text-xs font-medium text-text-muted">
                {t.nontargetStatusLabel}
              </label>
              <Select
                ariaLabel={t.nontargetStatusLabel}
                value={draft.nontargetStatus}
                options={nontargetStatusOptions}
                onChange={(value) => onChangeDraft({ nontargetStatus: value as NontargetStatus })}
              />
            </div>
          )}

          {(showLongAxis || showShortAxis) && (
            <div className="space-y-2.5 border-t border-brand-accent/15 pt-3">
              {draft.type === 'target' && (
                <div className="space-y-2">
                  <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-text-primary">
                    <input
                      type="checkbox"
                      checked={draft.tooSmallToMeasure}
                      onChange={(e) =>
                        onChangeDraft({
                          tooSmallToMeasure: e.target.checked,
                          notEvaluated: e.target.checked ? false : draft.notEvaluated
                        })
                      }
                      className="cursor-pointer rounded border-brand-accent/50 accent-brand-primary"
                    />
                    <span>{t.tooSmallLabel}</span>
                  </label>

                  <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-text-primary">
                    <input
                      type="checkbox"
                      checked={draft.notEvaluated}
                      onChange={(e) =>
                        onChangeDraft({
                          notEvaluated: e.target.checked,
                          tooSmallToMeasure: e.target.checked ? false : draft.tooSmallToMeasure
                        })
                      }
                      className="cursor-pointer rounded border-brand-accent/50 accent-brand-primary"
                    />
                    <span>{t.notEvaluatedLabel}</span>
                  </label>
                </div>
              )}

              <div>
                <div className="grid grid-cols-2 gap-3">
                  {showLongAxis && (
                    <div className="min-w-0">
                      <div className="mb-1 flex h-5 items-center justify-between gap-1">
                        <label className="truncate text-xs font-medium text-text-muted">
                          {t.longAxisLabel}
                        </label>
                        {!draft.isLymphNode && (
                          <span className="shrink-0 rounded bg-surface-page px-1.5 py-0.5 text-xs font-semibold leading-none text-brand-primary-strong">
                            {t.recistPrimaryTag}
                          </span>
                        )}
                      </div>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        disabled={areDimensionsDisabled}
                        aria-label={t.longAxisLabel}
                        value={draft.longAxisMm ?? ''}
                        onKeyDown={handleAxisKeyDown}
                        onChange={(e) => handleAxisChange('longAxisMm', e.target.value)}
                        className={`w-full ${
                          missingPrimaryDimension && !draft.isLymphNode ? 'border-status-error' : ''
                        }`}
                      />
                    </div>
                  )}

                  {showShortAxis && (
                    <div className="min-w-0">
                      <div className="mb-1 flex h-5 items-center justify-between gap-1">
                        <label className="truncate text-xs font-medium text-text-muted">
                          {t.shortAxisLabel}
                        </label>
                        {draft.isLymphNode && (
                          <span className="shrink-0 rounded bg-surface-page px-1.5 py-0.5 text-xs font-semibold leading-none text-brand-primary-strong">
                            {t.recistPrimaryTag}
                          </span>
                        )}
                      </div>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        disabled={areDimensionsDisabled}
                        aria-label={t.shortAxisLabel}
                        value={draft.shortAxisMm ?? ''}
                        onKeyDown={handleAxisKeyDown}
                        onChange={(e) => handleAxisChange('shortAxisMm', e.target.value)}
                        className={`w-full ${
                          missingPrimaryDimension && draft.isLymphNode ? 'border-status-error' : ''
                        }`}
                      />
                    </div>
                  )}
                </div>

                {missingPrimaryDimension && (
                  <p role="alert" className="mt-1 text-xs font-medium text-status-error">
                    {draft.isLymphNode ? t.missingShortAxisError : t.missingLongAxisError}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Linked report quotes with click-to-focus and detach controls */}
          <QuoteHistory key={draft.lesionId} observation={draft} />
          <div className="space-y-2 border-t border-brand-accent/15 pt-3">
            <span className="block text-xs font-medium text-text-muted">
              {t.linkedSpansTitle} ({draft.sourceSpans.length})
            </span>

            {draft.sourceSpans.length === 0 ? (
              <div className="space-y-1 text-xs text-text-muted">
                <p className="italic">{t.linkedSpansEmpty}</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {draft.sourceSpans.map((span) => (
                  <div
                    key={span.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-status-action/25 bg-status-action-soft/65 px-3 py-2 text-xs text-text-primary"
                  >
                    <button
                      type="button"
                      onClick={() => onFocusSpan(span.id)}
                      title={t.focusSpanTitle}
                      className="min-w-0 flex-1 cursor-pointer rounded text-left leading-relaxed hover:underline"
                    >
                      <span className="whitespace-pre-wrap wrap-break-word">
                        „{sourceText.slice(span.startOffset, span.endOffset)}”
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSpan(span.id)}
                      title={t.removeSpanLabel}
                      aria-label={t.removeSpanLabel}
                      className="shrink-0 cursor-pointer rounded p-0.5 text-text-muted transition-colors hover:text-status-error"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">{t.notesLabel}</label>
            <textarea
              rows={2}
              aria-label={t.notesLabel}
              value={draft.notes}
              onChange={(e) => onChangeDraft({ notes: e.target.value })}
              placeholder={t.notesPlaceholder}
              className="w-full field-sizing-content resize-none rounded-lg border border-brand-accent/40 bg-surface-card px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/70 transition-colors focus:border-brand-primary"
            />
          </div>
        </div>
      )}

      {/* Action footer: destructive delete/reject on the left, mode/save buttons on the right */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-t border-brand-accent/20 bg-surface-page/40 px-4">
        {canDelete ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRequestDeleteOrReject}
            className="text-status-error hover:bg-status-error-soft hover:text-status-error"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {draft.verificationStatus === 'ai_proposal' ? t.rejectButton : t.deleteButton}
            </span>
          </Button>
        ) : (
          <span />
        )}

        {!isEditing ? (
          <Button variant="primary" size="sm" onClick={onStartEdit}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.editButton}</span>
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onRequestCancel}>
              {t.cancelButton}
            </Button>
            <Button variant="primary" size="sm" disabled={!canAccept} onClick={onAccept}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.acceptButton}</span>
            </Button>
          </div>
        )}
      </div>
    </aside>
  )
}
