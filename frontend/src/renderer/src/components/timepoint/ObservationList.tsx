import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { RECIST } from '../../constants/recist'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { VerificationBadge } from '../ui/VerificationBadge'
import { getRecistDiameterMm } from '../../utils/recist'
import type { AiJobStatus, Observation, ObservationType } from '../../types/observation'

interface ObservationListProps {
  activeTimepointId: string
  observations: Observation[]
  selectedId: string | null
  hoveredId: string | null
  aiJobStatus: AiJobStatus
  isLocked?: boolean
  isBaseline: boolean
  unequivocalProgression: boolean
  onToggleUnequivocalProgression: (value: boolean) => void
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  onCreateNew: () => void
}

const SECTION_ORDER: { type: ObservationType; maxLimit?: number }[] = [
  { type: 'target', maxLimit: RECIST.maxTargetLesions },
  { type: 'nontarget' },
  { type: 'new' }
]

/* Formats signed millimeter delta against the latest prior measurement in lesion history */
function getDeltaText(obs: Observation): string | null {
  const current = getRecistDiameterMm(obs)
  if (current === null) return null

  const prevPoint = [...obs.history]
    .reverse()
    .find((h) => h.role !== 'current' && typeof h.diameterMm === 'number')

  if (!prevPoint || prevPoint.diameterMm === undefined) return null
  const diff = current - prevPoint.diameterMm
  if (diff === 0) return '0'
  return `${diff > 0 ? '+' : ''}${diff}`
}

/* Left sidebar grouping timepoint observations into collapsible Target, Nontarget, and New sections */
export function ObservationList({
  activeTimepointId,
  observations,
  selectedId,
  hoveredId,
  aiJobStatus,
  isLocked,
  isBaseline,
  unequivocalProgression,
  onToggleUnequivocalProgression,
  onSelect,
  onHover,
  onCreateNew
}: ObservationListProps): React.JSX.Element {
  const t = TEXTS.timepoint.observations
  const [onlyPending, setOnlyPending] = useState(false)
  const [collapsed, setCollapsed] = useState<Partial<Record<ObservationType, boolean>>>({})

  const isAiWorking = isLocked ?? (aiJobStatus === 'queued' || aiJobStatus === 'processing')

  const hasNontarget = useMemo(
    () => observations.some((o) => o.type === 'nontarget'),
    [observations]
  )
  const showUnequivocalFooter =
    !isAiWorking && !isBaseline && (hasNontarget || unequivocalProgression)

  const pendingCount = useMemo(
    () => observations.filter((o) => o.verificationStatus !== 'approved').length,
    [observations]
  )

  /* Automatically disables the pending filter once the last unverified item is approved */
  const effectiveOnlyPending = onlyPending && pendingCount > 0

  const filteredObservations = useMemo(
    () =>
      effectiveOnlyPending
        ? observations.filter((o) => o.verificationStatus !== 'approved')
        : observations,
    [observations, effectiveOnlyPending]
  )

  const grouped = useMemo(
    () =>
      SECTION_ORDER.map((sec) => ({
        ...sec,
        title: t.sections[sec.type],
        items: filteredObservations.filter((o) => o.type === sec.type)
      })),
    [filteredObservations, t.sections]
  )

  const visibleSections = useMemo(() => grouped.filter((sec) => sec.items.length > 0), [grouped])

  const toggleSection = (type: ObservationType): void => {
    setCollapsed((prev) => ({ ...prev, [type]: !prev[type] }))
  }

  return (
    <aside className="flex w-52 shrink-0 lg:w-64 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card xl:w-72 2xl:w-80">
      {/* Toolbar: pending-only filter toggle + manual add button */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-brand-accent/20 px-3.5">
        {!isAiWorking && pendingCount > 0 ? (
          <button
            type="button"
            aria-pressed={effectiveOnlyPending}
            onClick={() => setOnlyPending((prev) => !prev)}
            className={`inline-flex h-9 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              effectiveOnlyPending
                ? 'border-brand-primary bg-surface-page text-brand-dark'
                : 'border-brand-accent/30 bg-surface-card text-text-muted hover:border-brand-primary hover:bg-surface-page/55 hover:text-text-primary'
            }`}
          >
            <span className="truncate">{t.filterPending}</span>
            <span className="shrink-0 rounded bg-brand-accent/15 px-1.5 py-0.5 text-xs font-semibold text-brand-primary-strong">
              {pendingCount}
            </span>
          </button>
        ) : (
          <span className="text-xs font-medium text-text-muted lg:px-1">
            {!isAiWorking ? `${t.filterAll} (${observations.length})` : ''}
          </span>
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={isAiWorking}
          onClick={onCreateNew}
          className="shrink-0 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.addButton}</span>
        </Button>
      </div>

      {/* Scrollable grouped observation list */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scrollbar">
        {isAiWorking ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-xs leading-relaxed text-text-muted">
            {t.aiPendingInfo}
          </div>
        ) : visibleSections.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-xs leading-relaxed text-text-muted">
            {effectiveOnlyPending ? t.emptyPending : t.emptyAll}
          </div>
        ) : (
          visibleSections.map((section, sectionIdx) => {
            const isCollapsed = Boolean(collapsed[section.type])
            const limitReached =
              section.maxLimit !== undefined && section.items.length >= section.maxLimit

            return (
              <div key={section.type}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.type)}
                  className={`sticky top-0 z-10 flex w-full cursor-pointer items-center justify-between border-b border-brand-accent/20 bg-surface-page/80 px-4 py-2 text-left backdrop-blur-xs transition-colors hover:bg-surface-page focus-visible:-outline-offset-2 ${
                    sectionIdx > 0 ? 'border-t' : ''
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{section.title}</span>
                  </span>
                  <span
                    className={`shrink-0 text-xs font-semibold ${
                      limitReached ? 'text-brand-primary' : 'text-text-muted'
                    }`}
                  >
                    {section.maxLimit
                      ? `${section.items.length}/${section.maxLimit}`
                      : section.items.length}
                  </span>
                </button>

                {!isCollapsed && (
                  <ul className="divide-y divide-brand-accent/20">
                    {section.items.map((obs) => {
                      const isSelected = obs.id === selectedId
                      const isHovered = obs.id === hoveredId
                      const delta = getDeltaText(obs)
                      const recistMm = getRecistDiameterMm(obs)
                      /* Avoids redundant "Węzły chłonne · Węzeł chłonny" subtitle */
                      const showLymphSuffix =
                        obs.isLymphNode && !obs.organ.toLowerCase().includes('węzł')

                      let displayDim: string | null = null
                      if (obs.type === 'target' && obs.notEvaluated) {
                        displayDim = TEXTS.timepoint.notEvaluatedShort
                      } else if (obs.type === 'target' && obs.tooSmallToMeasure) {
                        displayDim = TEXTS.timepoint.tooSmallShort
                      } else if (recistMm !== null) {
                        displayDim = `${recistMm} ${TEXTS.timepoint.unitMm}`
                      }

                      return (
                        <li key={obs.id}>
                          <button
                            type="button"
                            onClick={() => onSelect(obs.id)}
                            onMouseEnter={() => onHover(obs.id)}
                            onMouseLeave={() => onHover(null)}
                            className={`relative flex w-full cursor-pointer flex-col gap-1.5 px-4 py-3 text-left transition-colors focus-visible:-outline-offset-2 ${
                              isSelected
                                ? 'bg-surface-page before:absolute before:inset-y-0 before:left-0 before:w-0.75 before:bg-brand-primary'
                                : isHovered
                                  ? 'bg-surface-page/55'
                                  : 'bg-surface-card hover:bg-surface-page/55'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="min-w-0 wrap-anywhere text-sm font-semibold text-text-primary">
                                {obs.name || t.untitled}
                              </span>

                              {displayDim && (
                                <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-text-primary">
                                  {displayDim}
                                  {delta && (
                                    <span className="ml-1 font-normal text-text-muted">
                                      ({delta})
                                    </span>
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="min-w-0 truncate text-xs text-text-muted">
                                {obs.organ}
                                {showLymphSuffix ? ` · ${t.lymphNodeTag}` : ''}
                                {obs.type === 'new' &&
                                obs.originTimepointId !== activeTimepointId &&
                                obs.originTimepointCode
                                  ? ` · od ${obs.originTimepointCode}`
                                  : ''}
                              </span>

                              <VerificationBadge status={obs.verificationStatus} />
                            </div>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Footer switch for unequivocal nontarget progression on follow-up timepoints */}
      {showUnequivocalFooter && (
        <div className="flex h-14 shrink-0 items-center border-t border-brand-accent/20 bg-surface-page/40 px-3.5">
          <button
            type="button"
            role="switch"
            aria-checked={unequivocalProgression}
            title={t.unequivocalProgressionTitle}
            onClick={() => onToggleUnequivocalProgression(!unequivocalProgression)}
            className={`flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
              unequivocalProgression
                ? 'border-brand-primary bg-surface-card text-brand-dark'
                : 'border-brand-accent/35 bg-surface-card text-text-muted hover:border-brand-primary hover:text-text-primary'
            }`}
          >
            <span className="text-left leading-tight">{t.unequivocalProgressionLabel}</span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                unequivocalProgression ? 'bg-brand-primary' : 'bg-brand-accent/40'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                  unequivocalProgression ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>
      )}
    </aside>
  )
}
