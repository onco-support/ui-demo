import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, ClipboardCheck, History, Pin } from 'lucide-react'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'
import { StatusBadge } from '../ui/StatusBadge'
import { calculatePatientAge, formatPatientFullName } from '../../utils/patient'
import type { Patient } from '../../types/patient'
import type { TimepointSummaryItem, TreatmentOption } from '../../types/timepoint'

const MAX_UNCOLLAPSED_TIMEPOINTS = 4

interface TimepointHeaderProps {
  patient: Patient
  treatments: TreatmentOption[]
  selectedTreatmentId: string
  onSelectTreatment: (id: string) => void
  timepoints: TimepointSummaryItem[]
  activeTimepointId: string
  pinnedTimepointIds: string[]
  onTogglePinTimepoint: (id: string) => void
  onSelectTimepoint: (id: string) => void
  verifiedCount: number
  totalCount: number
  canOpenSummary: boolean
  onBackToDashboard: () => void
  onOpenSummary: () => void
}

/* Determines whether a timepoint stays visible on the collapsed timeline without manual pinning */
function isNaturallyOnTimeline(timepoint: TimepointSummaryItem): boolean {
  return Boolean(
    timepoint.isBaseline ||
    timepoint.isNadir ||
    timepoint.isPrevious ||
    timepoint.isCurrent ||
    timepoint.status === 'action_required' ||
    timepoint.status === 'queued' ||
    timepoint.status === 'computing' ||
    timepoint.status === 'error'
  )
}

/* Returns clinical role label or null when timepoint has no special role */
function getTimepointRoleLabel(timepoint: TimepointSummaryItem): string | null {
  const { roles } = TEXTS.timepoint.header
  const labels: string[] = []
  if (timepoint.isBaseline) labels.push(roles.baseline)
  if (timepoint.isNadir) labels.push(roles.nadir)
  if (timepoint.isPrevious && !timepoint.isBaseline && !timepoint.isNadir) {
    labels.push(roles.previous)
  }
  if (timepoint.isCurrent) labels.push(roles.current)

  return labels.length > 0 ? labels.join(' · ') : null
}

/* Top header displaying patient demographics, treatment switcher, summary action, and collapsible study timeline */
export function TimepointHeader({
  patient,
  treatments,
  selectedTreatmentId,
  onSelectTreatment,
  timepoints,
  activeTimepointId,
  pinnedTimepointIds,
  onTogglePinTimepoint,
  onSelectTimepoint,
  verifiedCount,
  totalCount,
  canOpenSummary,
  onBackToDashboard,
  onOpenSummary
}: TimepointHeaderProps): React.JSX.Element {
  const t = TEXTS.timepoint.header
  const [archiveOpen, setArchiveOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  const patientName = formatPatientFullName(patient)
  const patientAge = calculatePatientAge(patient.dateOfBirth)
  const sexLabel = patient.sex ? TEXTS.timepoint.sexLabels[patient.sex] : null
  const demographics = [sexLabel, patientAge !== null ? `${t.agePrefix} ${patientAge}` : null]
    .filter(Boolean)
    .join(', ')

  const pinnedSet = useMemo(() => new Set(pinnedTimepointIds), [pinnedTimepointIds])
  const hasCollapsibleArchive = timepoints.length > MAX_UNCOLLAPSED_TIMEPOINTS

  const treatmentOptions = useMemo(
    () => treatments.map((item) => ({ value: item.id, label: item.name })),
    [treatments]
  )

  /* Closes archive popover on outside click or Escape key */
  useEffect(() => {
    if (!archiveOpen) return
    const handleOutsideClick = (event: MouseEvent): void => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setArchiveOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setArchiveOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [archiveOpen])

  /* Keeps chronological order on the timeline; shows newest-first in the archive popover */
  const { visibleTimepoints, hiddenTimepoints } = useMemo(() => {
    if (!hasCollapsibleArchive) {
      return { visibleTimepoints: timepoints, hiddenTimepoints: [] as TimepointSummaryItem[] }
    }

    const visible: TimepointSummaryItem[] = []
    const hiddenNewestFirst: TimepointSummaryItem[] = []

    for (const tp of timepoints) {
      const isVisible =
        tp.id === activeTimepointId || pinnedSet.has(tp.id) || isNaturallyOnTimeline(tp)

      if (isVisible) {
        visible.push(tp)
      } else {
        hiddenNewestFirst.unshift(tp)
      }
    }

    return { visibleTimepoints: visible, hiddenTimepoints: hiddenNewestFirst }
  }, [timepoints, activeTimepointId, pinnedSet, hasCollapsibleArchive])

  return (
    <header className="shrink-0 rounded-xl border border-brand-accent/25 bg-surface-card">
      {/* Upper bar: navigation, patient metadata, treatment selector, and summary button */}
      <div className="flex items-center justify-between gap-3 border-b border-brand-accent/20 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBackToDashboard} className="shrink-0">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backToDashboard}</span>
          </Button>

          <span className="h-8 w-px shrink-0 bg-brand-accent/25" />

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-text-primary">{patientName}</h1>
            <p className="truncate text-xs text-text-muted">
              <span>{patient.id}</span>
              {demographics ? ` · ${demographics}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <Select
            ariaLabel={t.treatmentLabel}
            size="sm"
            align="right"
            value={selectedTreatmentId}
            options={treatmentOptions}
            onChange={onSelectTreatment}
            className="w-56 xl:w-72"
          />

          <Button
            variant="primary"
            size="sm"
            disabled={!canOpenSummary}
            title={!canOpenSummary ? t.summaryDisabledTooltip : undefined}
            onClick={onOpenSummary}
            className="shrink-0 whitespace-nowrap"
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.summaryButton}</span>
            {totalCount > 0 && (
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-xs leading-none">
                {verifiedCount}/{totalCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Lower strip: chronological key/pinned timepoints + overflow archive popover */}
      <div aria-label={t.timelineTitle} className="flex items-start gap-2.5 px-2.5 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto p-1.5 custom-scrollbar">
          {visibleTimepoints.map((tp) => {
            const isActive = tp.id === activeTimepointId
            const isPinned = pinnedSet.has(tp.id)
            const roleLabel = getTimepointRoleLabel(tp)
            const canTogglePinOnTimeline = hasCollapsibleArchive && !isNaturallyOnTimeline(tp)

            return (
              <div key={tp.id} className="relative h-15.5 w-52 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectTimepoint(tp.id)}
                  className={`flex h-full w-full cursor-pointer flex-col justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                    isActive
                      ? 'border-brand-primary bg-surface-page'
                      : 'border-brand-accent/25 bg-surface-card hover:border-brand-accent hover:bg-surface-page/55'
                  }`}
                >
                  <div
                    className={`flex w-full items-baseline justify-between gap-2 ${
                      canTogglePinOnTimeline ? 'pr-6' : ''
                    }`}
                  >
                    <span className="min-w-0 truncate text-xs font-semibold text-text-primary">
                      {tp.code}
                    </span>
                    {roleLabel && (
                      <span
                        className={`shrink-0 text-xs font-medium ${
                          isActive ? 'text-brand-primary-strong' : 'text-text-muted'
                        }`}
                      >
                        {roleLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="shrink-0 text-xs text-text-muted">{tp.date}</span>
                    <StatusBadge status={tp.status} size="sm" />
                  </div>
                </button>

                {/* Allows pinning/unpinning non-key studies directly while viewing them on the timeline */}
                {canTogglePinOnTimeline && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onTogglePinTimepoint(tp.id)
                    }}
                    title={isPinned ? t.unpinTimepointLabel : t.pinTimepointLabel}
                    aria-label={isPinned ? t.unpinTimepointLabel : t.pinTimepointLabel}
                    aria-pressed={isPinned}
                    className={`absolute right-2 top-1.5 z-10 cursor-pointer rounded p-1 transition-colors ${
                      isPinned
                        ? 'text-brand-primary hover:bg-brand-accent/15 hover:text-brand-dark'
                        : 'text-text-muted hover:bg-brand-accent/15 hover:text-brand-primary'
                    }`}
                  >
                    <Pin
                      className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* Overflow archive button and popover for hidden timepoints */}
        {hiddenTimepoints.length > 0 && (
          <div
            ref={popoverRef}
            className="relative my-1.5 flex shrink-0 items-center border-l border-brand-accent/25 pl-2.5 pr-1.5"
          >
            <button
              type="button"
              aria-expanded={archiveOpen}
              onClick={() => setArchiveOpen((prev) => !prev)}
              className={`flex h-15.5 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
                archiveOpen
                  ? 'border-brand-primary bg-surface-page text-brand-dark'
                  : 'border-brand-accent/25 bg-surface-card text-brand-dark hover:border-brand-primary hover:bg-surface-page/55'
              }`}
            >
              <History className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span className="whitespace-nowrap">
                +{hiddenTimepoints.length} {t.moreTimepointsSuffix}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${
                  archiveOpen ? 'rotate-180 text-brand-primary' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {archiveOpen && (
              <div className="absolute right-1.5 top-full z-30 mt-1.5 max-h-72 w-80 overflow-y-auto rounded-xl border border-brand-accent/35 bg-surface-card p-1.5 shadow-lg custom-scrollbar">
                <ul className="divide-y divide-brand-accent/15">
                  {hiddenTimepoints.map((tp) => {
                    const roleLabel = getTimepointRoleLabel(tp)
                    const isPinned = pinnedSet.has(tp.id)

                    return (
                      <li
                        key={tp.id}
                        className="flex items-center justify-between gap-1 rounded-lg transition-colors hover:bg-surface-page/55"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setArchiveOpen(false)
                            onSelectTimepoint(tp.id)
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-2.5 py-2 text-left focus-visible:-outline-offset-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xs font-semibold text-text-primary">
                                {tp.code}
                              </span>
                              {roleLabel && (
                                <span className="truncate text-xs text-text-muted">
                                  {roleLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-text-muted">{tp.date}</div>
                          </div>
                          <StatusBadge status={tp.status} size="sm" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onTogglePinTimepoint(tp.id)
                          }}
                          title={isPinned ? t.unpinTimepointLabel : t.pinTimepointLabel}
                          aria-label={isPinned ? t.unpinTimepointLabel : t.pinTimepointLabel}
                          className={`mr-1.5 shrink-0 cursor-pointer rounded-md p-1.5 transition-colors focus-visible:-outline-offset-2 ${
                            isPinned
                              ? 'bg-surface-page text-brand-primary'
                              : 'text-text-muted hover:bg-surface-page hover:text-text-primary'
                          }`}
                        >
                          <Pin
                            className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
