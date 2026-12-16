import React from 'react'
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react'
import { DoctorAssessment, type Override } from './DoctorAssessment'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { StatusBadge } from '../ui/StatusBadge'
import type {
  SummaryBlockingIssue,
  TimepointStatus,
  TimepointSummaryBundle
} from '../../types/timepoint'

interface RecistPanelProps {
  sld: TimepointSummaryBundle['sld']
  recist: TimepointSummaryBundle['recist']
  timepointStatus: TimepointStatus
  override: Override | null
  onOverride: (override: Override | null) => void
  canConfirm: boolean
  isConfirming: boolean
  blockingIssues: SummaryBlockingIssue[]
  onRequestConfirm: () => void
  onNavigateToObservation: (observationId: string) => void
}

/* Formats target lesion count or evaluated target fraction in Polish */
function formatTargetCaption(targetCount: number, evaluatedTargetCount: number): string {
  if (targetCount > 0 && evaluatedTargetCount < targetCount) {
    return `${evaluatedTargetCount}/${targetCount} ${TEXTS.summary.recistCard.evaluatedTargetsSuffix}`
  }
  if (targetCount === 1) return '1 targetowa'
  const mod10 = targetCount % 10
  const mod100 = targetCount % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${targetCount} targetowe`
  }
  return `${targetCount} targetowych`
}

/* Formats millimeter SLD values or falls back to empty placeholder */
function formatSldValue(mm: number | null): string {
  return mm !== null ? `${mm} ${TEXTS.timepoint.unitMm}` : TEXTS.timepoint.emptyValue
}

/* Right-hand RECIST 1.1 summary panel displaying SLD metrics, criteria breakdown, inline doctor note, and sign-off actions */
export function RecistPanel({
  sld,
  recist,
  timepointStatus,
  override,
  onOverride,
  canConfirm,
  isConfirming,
  blockingIssues,
  onRequestConfirm,
  onNavigateToObservation
}: RecistPanelProps): React.JSX.Element {
  const t = TEXTS.summary.recistCard
  const overallEval = recist.overallEvaluation
  const isApproved = timepointStatus === 'approved'

  return (
    <aside className="flex w-87.5 shrink-0 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card xl:w-97.5">
      {/* Panel header with overall workflow status badge */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-brand-accent/20 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-text-primary">{t.title}</h2>
        <div className="-my-0.5 shrink-0">
          <StatusBadge status={timepointStatus} size="sm" />
        </div>
      </div>

      {/* Scrollable evaluation body: SLD tiles, RECIST box, criteria list, inline note card, and blockers */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5 custom-scrollbar">
        {/* SLD reference tiles (Baseline, Nadir, Current) */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-brand-accent/20 bg-surface-page/60 p-2">
            <div className="truncate text-xs font-medium text-text-muted">{t.sldBaseline}</div>
            <div className="mt-0.5 text-sm font-bold text-text-primary lg:text-base">
              {formatSldValue(sld.baselineMm)}
            </div>
            <div className="truncate text-xs text-text-muted">
              {sld.baselineDate ?? TEXTS.timepoint.emptyValue}
            </div>
          </div>

          <div className="rounded-lg border border-brand-accent/20 bg-surface-page/60 p-2">
            <div className="truncate text-xs font-medium text-text-muted">{t.sldNadir}</div>
            <div className="mt-0.5 text-sm font-bold text-text-primary lg:text-base">
              {formatSldValue(sld.nadirMm)}
            </div>
            <div className="truncate text-xs text-text-muted">
              {sld.nadirDate ?? TEXTS.timepoint.emptyValue}
            </div>
          </div>

          <div className="rounded-lg border border-brand-accent/20 bg-surface-page/60 p-2">
            <div className="truncate text-xs font-medium text-text-muted">{t.sldCurrent}</div>
            <div className="mt-0.5 text-sm font-bold text-text-primary lg:text-base">
              {formatSldValue(sld.currentMm)}
            </div>
            <div className="truncate text-xs text-text-muted">
              {formatTargetCaption(sld.targetCount, sld.evaluatedTargetCount)}
            </div>
          </div>
        </div>

        {/* Neutral clinical RECIST 1.1 evaluation box */}
        <div className="rounded-lg border border-brand-accent/30 bg-surface-page p-3 text-brand-dark">
          {override?.mode === 'applied' ? (
            <dl className="grid grid-cols-2 divide-x divide-brand-accent/40 text-xs">
              <div>
                <dt className="font-semibold">Ocena końcowa</dt>
                <dd className="text-base font-bold">{t.evaluations[override.decision.evaluation]}</dd>
                <dd>Ocena lekarza</dd>
              </div>
              <div className="pl-3 text-text-muted">
                <dt>Kalkulator RECIST</dt>
                <dd className="text-base font-semibold">{overallEval ? t.evaluations[overallEval] : '—'}</dd>
              </div>
            </dl>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {overallEval && (
                  <span className="inline-flex shrink-0 items-center rounded bg-brand-primary px-1.5 py-0.5 text-xs font-bold text-surface-card">
                    {t.evaluations[overallEval]}
                  </span>
                )}
                <div className="text-xs font-semibold lg:text-sm">{recist.headline}</div>
              </div>
              <p className="mt-1.5 text-xs leading-snug text-text-muted">{recist.rationale}</p>
            </>
          )}
        </div>

        {/* Criteria breakdown */}
        <dl className="divide-y divide-brand-accent/15 rounded-lg border border-brand-accent/20 px-3 text-xs">
          <div className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-text-muted">{t.criteria.fromBaseline}</dt>
            <dd className="font-medium text-text-primary">
              {sld.changeFromBaselineLabel ?? TEXTS.timepoint.emptyValue}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-text-muted">{t.criteria.fromNadir}</dt>
            <dd className="font-medium text-text-primary">
              {sld.changeFromNadirLabel ?? TEXTS.timepoint.emptyValue}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-text-muted">{t.criteria.target}</dt>
            <dd className="text-right font-medium text-text-primary">
              {recist.targetEvaluation ? t.evaluations[recist.targetEvaluation] : t.notApplicable}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-text-muted">{t.criteria.nontarget}</dt>
            <dd className="text-right font-medium text-text-primary">
              {recist.nontargetEvaluation
                ? t.evaluations[recist.nontargetEvaluation]
                : t.notApplicable}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-2 py-1.5">
            <dt className="text-text-muted">{t.criteria.newLesions}</dt>
            <dd className="font-medium text-text-primary">
              {recist.hasNewLesions ? t.newLesionsDetected : t.newLesionsNone}
            </dd>
          </div>

          {recist.unequivocalProgression && (
            <div className="flex items-center justify-between gap-2 py-1.5">
              <dt className="text-text-muted">{t.criteria.unequivocalProgression}</dt>
              <dd className="font-medium text-text-primary">{t.yesLabel}</dd>
            </div>
          )}
        </dl>

        {(override || (!isApproved && overallEval)) && (
          <DoctorAssessment value={override} onChange={onOverride} disabled={isConfirming} />
        )}

        {/* Workflow-only alert when clinician verification is required before confirming */}
        {blockingIssues.length > 0 && (
          <div className="rounded-lg border border-status-action/30 bg-status-action-soft/60 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-status-action">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.blockingTitle}</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-text-primary">
              {blockingIssues.map((issue) => (
                <li key={issue.id} className="flex items-start justify-between gap-2">
                  <span className="leading-snug">• {issue.message}</span>
                  {issue.observationId && (
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      title={TEXTS.summary.table.goToObservation}
                      aria-label={TEXTS.summary.table.goToObservation}
                      onClick={() => onNavigateToObservation(issue.observationId!)}
                      className="h-6 w-6 shrink-0"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Action footer: full-width confirm/add buttons, or split delete + edit/save controls */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-t border-brand-accent/20 bg-surface-page/40 px-4">
        {override ? (
          <p role="status" className="text-xs font-medium leading-normal text-brand-primary-strong">
            Tylko w tym widoku. Badanie nie zostanie zatwierdzone w systemie.
          </p>
        ) : !isApproved ? (
          <Button
            variant="primary"
            size="sm"
            fullWidth
            disabled={!canConfirm}
            isLoading={isConfirming}
            onClick={onRequestConfirm}
          >
            {!isConfirming && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            <span>{isConfirming ? t.confirmingButton : t.confirmButton}</span>
          </Button>
        ) : (
          <p role="status" className="text-sm font-medium text-status-approved">
            {t.approvedBanner}
          </p>
        )}
      </div>
    </aside>
  )
}
