import React, { useMemo, useState } from 'react'
import { ArrowUpRight, ChevronDown, ChevronRight, Info } from 'lucide-react'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import type { ObservationType } from '../../types/observation'
import type { SummaryLesionRow } from '../../types/timepoint'

interface LesionTableProps {
  lesions: SummaryLesionRow[]
  targetCount: number
  onNavigateToObservation: (observationId: string) => void
}

/* Formats Polish plural forms for target lesion count */
function formatTargetCount(count: number): string {
  if (count === 1) return '1 zmiana targetowa'
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} zmiany targetowe`
  }
  return `${count} zmian targetowych`
}

/* Highlights only workflow/action-required states; clinical measurements stay visually neutral */
function getAssessmentBadgeClasses(row: SummaryLesionRow): string {
  if (row.missingInCurrent || row.assessmentLabel === 'Brak pomiaru') {
    return 'border-status-error/25 bg-status-error-soft text-status-error'
  }
  if (row.assessmentLabel === 'Do weryfikacji' || row.assessmentLabel === 'Nie opisano') {
    return 'border-status-action/25 bg-status-action-soft text-status-action'
  }
  return 'border-brand-accent/25 bg-surface-page text-text-primary'
}

/* Hover/focus floating tooltip revealing clinician observation notes without widening table columns */
function ObservationNoteHint({ note }: { note: string }): React.JSX.Element {
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null)
  const label = TEXTS.summary.table.observationNoteLabel

  const show = (el: HTMLElement): void => {
    const rect = el.getBoundingClientRect()
    setAnchor({
      top: rect.top + rect.height / 2,
      left: rect.left - 8
    })
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onMouseEnter={(e) => show(e.currentTarget)}
        onMouseLeave={() => setAnchor(null)}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={() => setAnchor(null)}
        className="inline-flex h-7 w-7 cursor-default items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-brand-accent/15 hover:text-brand-primary"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {anchor && (
        <div
          role="tooltip"
          style={{ top: anchor.top, left: anchor.left }}
          className="pointer-events-none fixed z-50 w-64 -translate-x-full -translate-y-1/2 rounded-xl border border-brand-accent/35 bg-surface-card p-2.5 text-left shadow-lg"
        >
          <div className="text-xs font-semibold text-text-muted">{label}</div>
          <p className="mt-1 whitespace-pre-wrap wrap-break-word text-xs leading-relaxed text-text-primary">
            {note}
          </p>
        </div>
      )}
    </>
  )
}

/* Grouped treatment-line lesion table with collapsible category sections and per-row navigation */
export function LesionTable({
  lesions,
  targetCount,
  onNavigateToObservation
}: LesionTableProps): React.JSX.Element {
  const t = TEXTS.summary.table
  const [collapsed, setCollapsed] = useState<Partial<Record<ObservationType, boolean>>>({})

  /* Groups summary rows into target, nontarget, and new lesion sections */
  const groupedLesions = useMemo(() => {
    const groups: Record<ObservationType, SummaryLesionRow[]> = {
      target: [],
      nontarget: [],
      new: []
    }
    for (const row of lesions) {
      groups[row.type].push(row)
    }
    return groups
  }, [lesions])

  const sections: { type: ObservationType; rows: SummaryLesionRow[] }[] = [
    { type: 'target', rows: groupedLesions.target },
    { type: 'nontarget', rows: groupedLesions.nontarget },
    ...(groupedLesions.new.length > 0 ? [{ type: 'new' as const, rows: groupedLesions.new }] : [])
  ]

  const toggleSection = (type: ObservationType): void => {
    setCollapsed((prev) => ({ ...prev, [type]: !prev[type] }))
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card">
      {/* Table card header with total and target lesion counts */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-brand-accent/20 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-text-primary">{t.title}</h2>
        <span className="text-xs text-text-muted">
          {lesions.length} zmian · {formatTargetCount(targetCount)}
        </span>
      </div>

      {/* Scrollable comparison table across treatment milestones */}
      <div className="min-h-0 flex-1 overflow-auto custom-scrollbar">
        {lesions.length === 0 ? (
          <div className="flex h-full items-center justify-center p-8 text-sm text-text-muted">
            {t.empty}
          </div>
        ) : (
          <table className="w-full min-w-140 table-fixed border-collapse text-left text-xs">
            <colgroup>
              <col className="w-32" />
              <col className="w-14" />
              <col className="w-14" />
              <col className="w-18" />
              <col className="w-18" />
              <col className="w-32" />
              <col className="w-20" />
            </colgroup>

            <thead className="sticky top-0 z-10 bg-surface-page text-xs font-semibold text-text-muted">
              <tr className="border-b border-brand-accent/20">
                <th className="py-2 pl-3.5 pr-2">{t.columns.lesion}</th>
                <th className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">{t.columns.baseline}</th>
                <th className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">{t.columns.nadir}</th>
                <th className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">{t.columns.previous}</th>
                <th className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">{t.columns.current}</th>
                <th className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">{t.columns.assessment}</th>
                <th className="py-2 pl-1 pr-2.5 text-right whitespace-nowrap">
                  <span className="sr-only">{t.columns.action}</span>
                </th>
              </tr>
            </thead>

            {sections.map(({ type, rows }, sectionIdx) => {
              if (rows.length === 0) return null
              const isCollapsed = Boolean(collapsed[type])

              return (
                <tbody key={type}>
                  {/* Collapsible category subheader row */}
                  <tr
                    className={`bg-surface-page/55 text-brand-primary-strong ${
                      sectionIdx > 0 ? 'border-t border-brand-accent/20' : ''
                    } ${!isCollapsed ? 'border-b border-brand-accent/15' : ''}`}
                  >
                    <td colSpan={7} className="p-0">
                      <button
                        type="button"
                        aria-expanded={!isCollapsed}
                        onClick={() => toggleSection(type)}
                        className="flex w-full cursor-pointer items-center justify-between px-3.5 py-1.5 text-left text-xs font-semibold uppercase tracking-wide transition-colors hover:bg-surface-page/80 focus-visible:-outline-offset-2"
                      >
                        <span className="flex items-center gap-1.5">
                          {isCollapsed ? (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{t.groups[type]}</span>
                        </span>
                        <span className="text-text-muted">({rows.length})</span>
                      </button>
                    </td>
                  </tr>

                  {/* Individual lesion rows rendered when category is expanded */}
                  {!isCollapsed &&
                    rows.map((row, rowIdx) => (
                      <tr
                        key={row.lesionId}
                        className={`${
                          row.missingInCurrent ? 'bg-status-action-soft/25' : 'bg-surface-card'
                        } ${rowIdx > 0 ? 'border-t border-brand-accent/15' : ''}`}
                      >
                        <td className="py-2 pl-3.5 pr-2">
                          <div className="text-sm font-medium wrap-anywhere line-clamp-3 leading-snug text-text-primary">
                            {row.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                            <span>{row.organ}</span>
                            {row.type === 'new' && row.originTimepointCode && (
                              <span>· od {row.originTimepointCode}</span>
                            )}
                            {row.isLymphNode && (
                              <span className="rounded bg-surface-page px-1.5 py-0.5 text-xs font-medium text-brand-primary">
                                {TEXTS.timepoint.observations.lymphNodeTag}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-1.5 py-2 text-text-muted whitespace-nowrap xl:px-2.5">
                          {row.baselineDisplay ?? TEXTS.timepoint.emptyValue}
                        </td>
                        <td className="px-1.5 py-2 text-text-muted whitespace-nowrap xl:px-2.5">
                          {row.nadirDisplay ?? TEXTS.timepoint.emptyValue}
                        </td>
                        <td className="px-1.5 py-2 text-text-muted whitespace-nowrap xl:px-2.5">
                          {row.previousDisplay ?? TEXTS.timepoint.emptyValue}
                        </td>
                        <td
                          className={`px-1.5 py-2 font-semibold whitespace-nowrap xl:px-2.5 ${
                            row.missingInCurrent ? 'text-status-error' : 'text-text-primary'
                          }`}
                        >
                          {row.currentDisplay ??
                            (row.missingInCurrent
                              ? t.missingMeasurement
                              : TEXTS.timepoint.emptyValue)}
                        </td>

                        <td className="px-1.5 py-2 whitespace-nowrap xl:px-2.5">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getAssessmentBadgeClasses(row)}`}
                          >
                            {row.assessmentLabel}
                          </span>
                        </td>

                        <td className="py-2 pl-1 pr-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-0.5">
                            {row.notes.trim() && <ObservationNoteHint note={row.notes.trim()} />}
                            {row.currentObservationId && (
                              <Button
                                variant="ghost"
                                size="icon"
                                type="button"
                                title={t.goToObservation}
                                aria-label={t.goToObservation}
                                onClick={() => onNavigateToObservation(row.currentObservationId!)}
                                className="h-7 w-7"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              )
            })}
          </table>
        )}
      </div>
    </section>
  )
}
