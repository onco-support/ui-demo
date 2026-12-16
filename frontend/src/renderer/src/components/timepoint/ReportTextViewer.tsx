import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus } from 'lucide-react'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { QuoteControls } from './QuoteControls'
import type { Observation, VerificationStatus } from '../../types/observation'

interface ReportTextViewerProps {
  title: string
  radiologist: string
  date: string
  sourceText: string
  observations: Observation[]
  selectedObservationId: string | null
  hoveredObservationId: string | null
  scrollTarget: { spanId: string; seq: number } | null
  isEditingObservation: boolean
  selectionDisabled?: boolean
  onSelectObservation: (id: string) => void
  onHoverObservation: (id: string | null) => void
  onRemoveSpan: (spanId: string) => void
  onFocusSpan: (spanId: string) => void
  onAttachSpanToActive: (startOffset: number, endOffset: number) => void
  onCreateObservationFromSpan: (startOffset: number, endOffset: number) => void
}

interface FloatingSelection {
  startOffset: number
  endOffset: number
  top: number
  left: number
}

interface ParagraphEntry {
  text: string
  start: number
  end: number
}

interface MarginDotItem {
  observationId: string
  name: string
  status: VerificationStatus
}

interface MarginDotRow {
  key: string
  top: number
  dots: MarginDotItem[]
}

const MAX_VISIBLE_DOTS = 3
const SAME_LINE_THRESHOLD_PX = 6

const DOT_COLOR: Record<VerificationStatus, string> = {
  approved: 'bg-status-approved',
  ai_proposal: 'bg-status-action',
  missing_data: 'bg-status-error'
}

/* Maps a DOM selection boundary back to an absolute character offset within sourceText */
function getAbsoluteOffset(
  node: Node,
  offsetInNode: number,
  container: HTMLElement
): number | null {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement

  const paraEl = element?.closest<HTMLElement>('[data-para-start]')
  if (!paraEl || !container.contains(paraEl)) return null

  const paraStart = Number(paraEl.dataset.paraStart)
  if (Number.isNaN(paraStart)) return null

  const preRange = document.createRange()
  preRange.selectNodeContents(paraEl)
  preRange.setEnd(node, offsetInNode)

  return paraStart + preRange.toString().length
}

/* Measures vertical midpoint of the opening character of a span relative to the text container */
function getCharVerticalCenter(paraEl: HTMLElement, relOffset: number, contentTop: number): number {
  const walker = document.createTreeWalker(paraEl, NodeFilter.SHOW_TEXT)
  let traversed = 0
  let node = walker.nextNode() as Text | null

  while (node) {
    const len = node.length
    /* Strictly greater check avoids boundary jumps when <mark> splits text nodes at relOffset */
    if (traversed + len > relOffset) {
      const localStart = Math.min(Math.max(0, relOffset - traversed), Math.max(0, len - 1))
      const range = document.createRange()
      range.setStart(node, localStart)
      range.setEnd(node, Math.min(localStart + 1, len))
      const rect = range.getBoundingClientRect()
      if (rect.height > 0) {
        return rect.top - contentTop + rect.height / 2
      }
    }
    traversed += len
    node = walker.nextNode() as Text | null
  }

  const fallback = paraEl.getBoundingClientRect()
  return fallback.top - contentTop + 10
}

interface MarginDotRowControlProps {
  row: MarginDotRow
  selectedObservationId: string | null
  hoveredObservationId: string | null
  popoverOpen: boolean
  onOpenPopover: () => void
  onTogglePopover: () => void
  onClosePopover: () => void
  onSelectObservation: (id: string) => void
  onHoverObservation: (id: string | null) => void
}

/* Renders up to MAX_VISIBLE_DOTS indicators per text line and a portaled left-opening overflow popover */
function MarginDotRowControl({
  row,
  selectedObservationId,
  hoveredObservationId,
  popoverOpen,
  onOpenPopover,
  onTogglePopover,
  onClosePopover,
  onSelectObservation,
  onHoverObservation
}: MarginDotRowControlProps): React.JSX.Element {
  const t = TEXTS.timepoint.viewer
  const rowRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(null)
  const [promotedObsId, setPromotedObsId] = useState<string | null>(() =>
    selectedObservationId && row.dots.some((d) => d.observationId === selectedObservationId)
      ? selectedObservationId
      : null
  )
  const [prevSelectedObsId, setPrevSelectedObsId] = useState<string | null>(selectedObservationId)
  const [isPointerInsideDots, setIsPointerInsideDots] = useState(false)
  const [isFocusInsideRow, setIsFocusInsideRow] = useState(false)

  /* Syncs promoted MRU dot on selection change without triggering an extra effect pass */
  if (selectedObservationId !== prevSelectedObsId) {
    setPrevSelectedObsId(selectedObservationId)
    if (selectedObservationId && row.dots.some((d) => d.observationId === selectedObservationId)) {
      setPromotedObsId(selectedObservationId)
    }
  }

  const hasOverflow = row.dots.length > MAX_VISIBLE_DOTS
  const overflowCount = Math.max(0, row.dots.length - MAX_VISIBLE_DOTS)

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const scheduleClosePopover = useCallback(() => {
    clearCloseTimer()
    closeTimerRef.current = window.setTimeout(() => {
      onClosePopover()
    }, 120)
  }, [clearCloseTimer, onClosePopover])

  useEffect(() => {
    return () => clearCloseTimer()
  }, [clearCloseTimer])

  /* Anchors the fixed portal popover to the left edge of the +N trigger within viewport bounds */
  const updatePopoverPosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const centerY = rect.top + rect.height / 2
    const clampedTop = Math.min(Math.max(centerY, 116), window.innerHeight - 116)
    const clampedLeft = Math.max(rect.left, 256)
    setPopoverPos({ top: clampedTop, left: clampedLeft })
  }, [])

  /* Keeps the first MAX_VISIBLE_DOTS visible and promotes active/hovered dot closest to text */
  const visibleDots = useMemo(() => {
    const total = row.dots.length
    if (total <= MAX_VISIBLE_DOTS) {
      return row.dots
    }

    const baseSlice = row.dots.slice(0, MAX_VISIBLE_DOTS)
    const priorityId =
      !isPointerInsideDots && !isFocusInsideRow
        ? (hoveredObservationId ?? selectedObservationId ?? promotedObsId)
        : promotedObsId

    if (priorityId) {
      const priorityDot = row.dots.find((d) => d.observationId === priorityId)
      if (priorityDot) {
        const rest = baseSlice.filter((d) => d.observationId !== priorityId)
        return [priorityDot, ...rest].slice(0, MAX_VISIBLE_DOTS)
      }
    }

    return baseSlice
  }, [
    row.dots,
    isPointerInsideDots,
    isFocusInsideRow,
    hoveredObservationId,
    selectedObservationId,
    promotedObsId
  ])

  return (
    <div
      ref={rowRef}
      style={{ top: row.top }}
      onFocusCapture={() => setIsFocusInsideRow(true)}
      onBlurCapture={(e) => {
        if (!rowRef.current?.contains(e.relatedTarget as Node | null)) {
          setIsFocusInsideRow(false)
        }
      }}
      className="absolute right-0 flex -translate-y-1/2 items-center justify-end gap-0.5"
    >
      {hasOverflow && (
        <div
          data-margin-popover="true"
          className="relative flex items-center"
          onMouseEnter={() => {
            clearCloseTimer()
            updatePopoverPosition()
            onOpenPopover()
          }}
          onMouseLeave={scheduleClosePopover}
        >
          <button
            ref={triggerRef}
            type="button"
            title={t.moreDotsLabel}
            aria-label={t.moreDotsLabel}
            aria-expanded={popoverOpen}
            onClick={(e) => {
              e.stopPropagation()
              updatePopoverPosition()
              onTogglePopover()
            }}
            className="cursor-pointer rounded px-0.5 py-0.5 text-xs font-semibold leading-none text-text-muted transition-colors hover:bg-surface-page hover:text-text-primary"
          >
            +{overflowCount}
          </button>

          {/* Rendered in a body portal so overflow-hidden on the report viewer never clips it */}
          {popoverOpen &&
            popoverPos &&
            createPortal(
              <div
                data-margin-popover="true"
                style={{ top: popoverPos.top, left: popoverPos.left }}
                onMouseEnter={clearCloseTimer}
                onMouseLeave={scheduleClosePopover}
                className="fixed z-50 -translate-x-full -translate-y-1/2 pr-2"
              >
                <div className="w-60 rounded-xl border border-brand-accent/35 bg-surface-card p-1.5 shadow-lg">
                  <ul className="max-h-48 overflow-y-auto custom-scrollbar">
                    {row.dots.map((dot) => {
                      const isSelected = dot.observationId === selectedObservationId
                      return (
                        <li key={dot.observationId}>
                          <button
                            type="button"
                            onMouseEnter={() => onHoverObservation(dot.observationId)}
                            onMouseLeave={() => onHoverObservation(null)}
                            onFocus={() => onHoverObservation(dot.observationId)}
                            onBlur={() => onHoverObservation(null)}
                            onClick={() => {
                              setPromotedObsId(dot.observationId)
                              onClosePopover()
                              onSelectObservation(dot.observationId)
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors focus-visible:-outline-offset-2 ${
                              isSelected
                                ? 'bg-surface-page font-medium text-brand-dark'
                                : 'text-text-primary hover:bg-surface-page/55'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[dot.status]}`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{dot.name}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>,
              document.body
            )}
        </div>
      )}

      {/* flex-row-reverse keeps index 0 (the promoted front dot) closest to the report text */}
      <div
        onMouseEnter={() => setIsPointerInsideDots(true)}
        onMouseLeave={() => setIsPointerInsideDots(false)}
        className="flex flex-row-reverse items-center"
      >
        {visibleDots.map((dot) => {
          const isSelected = dot.observationId === selectedObservationId
          const isHovered = dot.observationId === hoveredObservationId

          return (
            <button
              key={dot.observationId}
              type="button"
              title={dot.name}
              aria-label={dot.name}
              onClick={() => {
                onClosePopover()
                onSelectObservation(dot.observationId)
              }}
              onMouseEnter={() => onHoverObservation(dot.observationId)}
              onMouseLeave={() => onHoverObservation(null)}
              onFocus={() => onHoverObservation(dot.observationId)}
              onBlur={() => onHoverObservation(null)}
              className="flex h-3.5 w-3 cursor-pointer items-center justify-center rounded-full"
            >
              <span
                className={`h-2 w-2 rounded-full transition-transform ${DOT_COLOR[dot.status]} ${
                  isHovered || isSelected
                    ? 'scale-140 opacity-100'
                    : 'opacity-70 hover:scale-140 hover:opacity-100'
                }`}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* Center column rendering the raw radiology report with margin observation indicators, highlights, and text-selection quoting */
export function ReportTextViewer({
  title,
  radiologist,
  date,
  sourceText,
  observations,
  selectedObservationId,
  hoveredObservationId,
  scrollTarget,
  isEditingObservation,
  selectionDisabled = false,
  onSelectObservation,
  onHoverObservation,
  onRemoveSpan,
  onFocusSpan,
  onAttachSpanToActive,
  onCreateObservationFromSpan
}: ReportTextViewerProps): React.JSX.Element {
  const t = TEXTS.timepoint.viewer
  const untitled = TEXTS.timepoint.observations.untitled
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const textBodyRef = useRef<HTMLDivElement>(null)
  const [floating, setFloating] = useState<FloatingSelection | null>(null)
  const [dotRows, setDotRows] = useState<MarginDotRow[]>([])
  const [openPopoverRowKey, setOpenPopoverRowKey] = useState<string | null>(null)

  /* Closes active margin popover on outside pointer clicks, Escape key, or window resize */
  useEffect(() => {
    if (!openPopoverRowKey) return
    const handleOutside = (event: MouseEvent): void => {
      const target = event.target as Element | null
      if (target?.closest('[data-margin-popover="true"]')) return
      setOpenPopoverRowKey(null)
    }
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpenPopoverRowKey(null)
    }
    const handleResize = (): void => setOpenPopoverRowKey(null)

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('resize', handleResize)
    }
  }, [openPopoverRowKey])

  /* Splits source text into paragraphs while preserving exact character offset ranges */
  const paragraphs = useMemo<ParagraphEntry[]>(() => {
    const parts = sourceText.split('\n\n')
    const result: ParagraphEntry[] = []
    let cursor = 0
    for (const part of parts) {
      result.push({ text: part, start: cursor, end: cursor + part.length })
      cursor += part.length + 2
    }
    return result
  }, [sourceText])

  /* Base spans decoupled from hover/selection so dot geometry stays stable during pointer interaction */
  const baseSpans = useMemo(
    () =>
      observations.flatMap((obs) =>
        obs.sourceSpans.map((span, index) => ({
          ...span,
          isMain: span.isMain ?? index === 0,
          observationId: obs.id,
          observationName: obs.name || untitled,
          verificationStatus: obs.verificationStatus
        }))
      ),
    [observations, untitled]
  )

  /* A margin dot follows the rendered first character of each main quote, not its measurement. */
  const recomputeDots = useCallback(() => {
    const bodyEl = textBodyRef.current
    if (!bodyEl || baseSpans.length === 0) {
      setDotRows([])
      return
    }

    const bodyTop = bodyEl.getBoundingClientRect().top
    const paraEls = Array.from(bodyEl.querySelectorAll<HTMLElement>('[data-para-start]'))
    const rawEntries: { top: number; dot: MarginDotItem }[] = []

    for (const span of baseSpans) {
      if (!span.isMain) continue
      const paraEl = paraEls.find((el) => {
        const start = Number(el.dataset.paraStart)
        const end = Number(el.dataset.paraEnd)
        return span.startOffset >= start && span.startOffset <= end
      })
      if (!paraEl) continue

      const paraStart = Number(paraEl.dataset.paraStart)
      const top = getCharVerticalCenter(paraEl, span.startOffset - paraStart, bodyTop)

      rawEntries.push({
        top,
        dot: {
          observationId: span.observationId,
          name: span.observationName,
          status: span.verificationStatus
        }
      })
    }

    rawEntries.sort((a, b) => a.top - b.top)

    const grouped: { topSum: number; count: number; dots: MarginDotItem[] }[] = []
    for (const entry of rawEntries) {
      const lastRow = grouped[grouped.length - 1]
      const lastAvgTop = lastRow ? lastRow.topSum / lastRow.count : null

      if (
        lastRow &&
        lastAvgTop !== null &&
        Math.abs(lastAvgTop - entry.top) < SAME_LINE_THRESHOLD_PX
      ) {
        lastRow.topSum += entry.top
        lastRow.count += 1
        if (!lastRow.dots.some((d) => d.observationId === entry.dot.observationId)) {
          lastRow.dots.push(entry.dot)
        }
      } else {
        grouped.push({ topSum: entry.top, count: 1, dots: [entry.dot] })
      }
    }

    setDotRows(
      grouped.map((row) => ({
        top: row.topSum / row.count,
        dots: row.dots,
        key: row.dots.map((d) => d.observationId).join('|')
      }))
    )
  }, [baseSpans])

  /* Recomputes dot rows synchronously on text/span changes and whenever container width wraps lines */
  useLayoutEffect(() => {
    recomputeDots()
    const bodyEl = textBodyRef.current
    if (!bodyEl || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => recomputeDots())
    observer.observe(bodyEl)
    return () => observer.disconnect()
  }, [recomputeDots, sourceText])

  /* Smoothly scrolls highlighted span into view when selecting an observation or clicking a linked quote */
  const selectedSpans = observations.find((obs) => obs.id === selectedObservationId)?.sourceSpans ?? []
  const activeSpan = selectedSpans.find((s) => s.id === scrollTarget?.spanId) ?? selectedSpans[0]
  const activeStart = activeSpan?.startOffset
  useEffect(() => {
    if (activeStart === undefined) return
    const target = textBodyRef.current?.querySelector(`[data-quote-start="${activeStart}"]`)
    target?.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    })
  }, [selectedObservationId, scrollTarget, activeStart])

  useEffect(() => {
    setFloating(null)
  }, [selectedObservationId, isEditingObservation, scrollTarget])

  /* Positions a floating "+" action button near the user's text selection inside the scroll area */
  const handleMouseUp = useCallback(() => {
    const container = scrollContainerRef.current
    if (selectionDisabled || !container) {
      setFloating(null)
      return
    }

    const selection = window.getSelection()
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setFloating(null)
      return
    }

    const range = selection.getRangeAt(0)
    const startOffset = getAbsoluteOffset(range.startContainer, range.startOffset, container)
    const endOffset = getAbsoluteOffset(range.endContainer, range.endOffset, container)

    if (
      startOffset === null ||
      endOffset === null ||
      endOffset <= startOffset ||
      sourceText.slice(startOffset, endOffset).trim().length < 2
    ) {
      setFloating(null)
      return
    }

    const rangeRect = range.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    const scrollTop = container.scrollTop
    const buttonHalfSize = 18

    const relativeTop = rangeRect.top - containerRect.top
    const relativeBottom = rangeRect.bottom - containerRect.top

    const rawTop = relativeTop < 44 ? relativeBottom + scrollTop + 8 : relativeTop + scrollTop - 42
    const minTop = scrollTop + buttonHalfSize + 6
    const maxTop = Math.max(minTop, scrollTop + container.clientHeight - buttonHalfSize - 6)
    const top = Math.min(Math.max(rawTop, minTop), maxTop)

    const minLeft = 76
    const maxLeft = Math.max(minLeft, container.clientWidth - 64)
    const rawLeft = rangeRect.left - containerRect.left + rangeRect.width / 2
    const left = Math.min(Math.max(rawLeft, minLeft), maxLeft)

    const quote = sourceText.slice(startOffset, endOffset)
    setFloating({
      startOffset: endOffset - quote.trimStart().length,
      endOffset: startOffset + quote.trimEnd().length,
      top,
      left
    })
  }, [selectionDisabled, sourceText])

  const handleConfirmSelection = (): void => {
    if (!floating) return
    if (isEditingObservation) {
      onAttachSpanToActive(floating.startOffset, floating.endOffset)
    } else {
      onCreateObservationFromSpan(floating.startOffset, floating.endOffset)
    }
    window.getSelection()?.removeAllRanges()
    setFloating(null)
  }

  const selectionActionLabel = isEditingObservation ? t.attachSpanLabel : t.createFromSpanLabel

  return (
    <section className="relative flex min-w-56 flex-1 lg:min-w-80 flex-col overflow-hidden rounded-xl border border-brand-accent/25 bg-surface-card">
      {/* Report header bar */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-brand-accent/20 px-5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-text-primary">{t.title}</h2>
          <p className="truncate text-xs text-text-muted">
            {title} · {radiologist} · {date}
          </p>
        </div>
      </div>

      {selectedObservationId && !selectionDisabled && (
        <QuoteControls
          spans={selectedSpans}
          active={activeSpan}
          editing={isEditingObservation}
          onFocus={onFocusSpan}
          onRemove={onRemoveSpan}
        />
      )}

      {/* Scrollable report body with margin dots, floating selection action, and span highlights */}
      <div
        ref={scrollContainerRef}
        onMouseUp={handleMouseUp}
        onScroll={() => {
          setFloating(null)
          setOpenPopoverRowKey(null)
        }}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 pl-2.5 pr-4 lg:pr-12 text-sm leading-relaxed text-text-primary custom-scrollbar"
      >
        {floating && (
          <div
            style={{ top: floating.top, left: floating.left }}
            className="absolute z-40 -translate-x-1/2 -translate-y-1/2"
          >
            <Button
              type="button"
              variant="primary"
              size="icon"
              title={selectionActionLabel}
              aria-label={selectionActionLabel}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleConfirmSelection}
              className="rounded-full shadow-lg"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}

        <div className="flex items-start gap-2">
          {/* Left margin gutter containing aligned observation dots */}
          <div className="relative w-13 shrink-0 select-none self-stretch">
            {dotRows.map((row) => (
              <MarginDotRowControl
                key={row.key}
                row={row}
                selectedObservationId={selectedObservationId}
                hoveredObservationId={hoveredObservationId}
                popoverOpen={openPopoverRowKey === row.key}
                onOpenPopover={() => setOpenPopoverRowKey(row.key)}
                onTogglePopover={() =>
                  setOpenPopoverRowKey((prev) => (prev === row.key ? null : row.key))
                }
                onClosePopover={() => setOpenPopoverRowKey(null)}
                onSelectObservation={onSelectObservation}
                onHoverObservation={onHoverObservation}
              />
            ))}
          </div>

          <div ref={textBodyRef} className="flex min-w-0 flex-1 flex-col gap-4 wrap-anywhere">
            {paragraphs.map((para) => {
              const paraHighlightedSpans = baseSpans.filter(
                (s) => s.endOffset > para.start && s.startOffset < para.end
              )

              const points = new Set<number>([para.start, para.end])
              paraHighlightedSpans.forEach((s) => {
                points.add(Math.max(para.start, s.startOffset))
                points.add(Math.min(para.end, s.endOffset))
              })
              const sortedPoints = Array.from(points).sort((a, b) => a - b)

              return (
                <p
                  key={para.start}
                  data-para-start={para.start}
                  data-para-end={para.end}
                  className="whitespace-pre-wrap"
                >
                  {sortedPoints.slice(0, -1).map((segStart, idx) => {
                    const segEnd = sortedPoints[idx + 1]
                    const segText = sourceText.slice(segStart, segEnd)
                    const covering = paraHighlightedSpans.filter(
                      (s) => s.startOffset <= segStart && s.endOffset >= segEnd
                    )

                    if (covering.length === 0) {
                      return <React.Fragment key={segStart}>{segText}</React.Fragment>
                    }

                    const hoveredHit = covering.find((s) => s.observationId === hoveredObservationId)
                    const selectedHit = covering.find((s) => s.observationId === selectedObservationId)
                    const focused = covering.find((s) => s.id === activeSpan?.id)
                    const targetSpan = focused ?? hoveredHit ?? selectedHit ?? covering[0]
                    const markBgClass = hoveredHit
                      ? 'bg-brand-accent/35'
                      : !selectedHit
                        ? 'bg-transparent'
                        : isEditingObservation
                          ? 'bg-status-action-soft'
                          : 'bg-brand-accent/20'

                    return (
                      <mark
                        key={segStart}
                        data-obs-id={targetSpan.observationId}
                        data-span-id={targetSpan.id}
                        data-quote-start={segStart}
                        data-focused={focused && selectedSpans.length > 1 ? 'true' : undefined}
                        className={`rounded-xs font-bold text-text-primary transition-colors data-focused:underline data-focused:underline-offset-4 ${markBgClass}`}
                      >
                        {segText}
                      </mark>
                    )
                  })}
                </p>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
