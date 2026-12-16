import React, { useMemo, useState } from 'react'
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { TEXTS } from '../../constants/texts'
import type { LesionHistoryPoint, NontargetStatus, ObservationType } from '../../types/observation'

interface LesionHistoryChartProps {
  type: ObservationType
  isLymphNode: boolean
  history: LesionHistoryPoint[]
}

/* Visualizes lesion progression as a numeric line chart or collapsed qualitative status strip */
export function LesionHistoryChart({
  type,
  isLymphNode,
  history
}: LesionHistoryChartProps): React.JSX.Element | null {
  const t = TEXTS.timepoint.history
  const unit = TEXTS.timepoint.unitMm
  const [showAllPoints, setShowAllPoints] = useState(false)

  /* Collapses consecutive identical qualitative statuses into compact date-range pills */
  const collapsedNontargetRuns = useMemo(() => {
    const runs: {
      key: string
      status: NontargetStatus
      fromDate: string
      toDate: string
      count: number
    }[] = []

    for (const point of history) {
      if (!point.nontargetStatus) continue
      const last = runs[runs.length - 1]
      if (last && last.status === point.nontargetStatus) {
        last.toDate = point.date
        last.count += 1
      } else {
        runs.push({
          key: point.timepointId,
          status: point.nontargetStatus,
          fromDate: point.date,
          toDate: point.date,
          count: 1
        })
      }
    }
    return runs
  }, [history])

  /* Filters numeric diameter measurements for line chart rendering */
  const numericPoints = useMemo(
    () =>
      history.filter(
        (p): p is LesionHistoryPoint & { diameterMm: number } => typeof p.diameterMm === 'number'
      ),
    [history]
  )

  /* For long treatment timelines, defaults to key clinical milestones unless expanded */
  const chartData = useMemo(() => {
    const source =
      showAllPoints || numericPoints.length <= 6
        ? numericPoints
        : numericPoints.filter(
            (p, idx) =>
              idx === 0 ||
              idx === numericPoints.length - 1 ||
              p.role === 'baseline' ||
              p.role === 'nadir' ||
              p.role === 'previous' ||
              p.role === 'current'
          )

    return source.map((p) => ({
      ...p,
      axisLabel: p.role ? t.roles[p.role] : p.date
    }))
  }, [numericPoints, showAllPoints, t.roles])

  if (history.length === 0) {
    return (
      <div className="rounded-lg border border-brand-accent/25 bg-surface-page/55 px-3 py-2 text-xs text-text-muted">
        {t.empty}
      </div>
    )
  }

  /* Qualitative status timeline for non-nodal nontarget lesions */
  if (type === 'nontarget' && !isLymphNode) {
    return (
      <div className="rounded-lg border border-brand-accent/25 bg-surface-page/55 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
          {t.nontargetTitle}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
          {collapsedNontargetRuns.map((run, idx) => (
            <React.Fragment key={run.key}>
              <div className="shrink-0 rounded-md border border-brand-accent/25 bg-surface-card px-2.5 py-1">
                <div className="text-xs text-text-muted">
                  {run.count > 1 ? `${run.fromDate} – ${run.toDate}` : run.fromDate}
                </div>
                <div className="text-xs font-medium text-text-primary">
                  {t.nontargetShort[run.status]}
                  {run.count > 1 && (
                    <span className="ml-1 text-xs text-text-muted">×{run.count}</span>
                  )}
                </div>
              </div>
              {idx < collapsedNontargetRuns.length - 1 && (
                <span className="text-xs text-brand-accent">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    )
  }

  if (numericPoints.length === 0) return null

  /* Computes baseline and nadir reference figures for header metrics and nadir reference line */
  const baseline = numericPoints.find((p) => p.role === 'baseline') ?? numericPoints[0]
  const nadir = numericPoints.reduce((min, p) => (p.diameterMm < min.diameterMm ? p : min))
  const current = numericPoints[numericPoints.length - 1]
  const diffVsNadir = current.diameterMm - nadir.diameterMm

  return (
    <div className="space-y-2 rounded-lg border border-brand-accent/25 bg-surface-page/55 p-3">
      {/* Header summary with baseline, nadir, and delta vs nadir */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wider text-text-muted">
          {t.numericTitle}
        </span>

        <div className="flex items-center gap-2 text-text-muted">
          <span>
            {t.baselineShort}{' '}
            <strong className="text-text-primary">
              {baseline.diameterMm} {unit}
            </strong>
          </span>
          <span>·</span>
          <span>
            {t.nadirShort}{' '}
            <strong className="text-text-primary">
              {nadir.diameterMm} {unit}
            </strong>
          </span>
          {diffVsNadir !== 0 && (
            <span className="font-medium text-text-muted">
              ({diffVsNadir > 0 ? '+' : ''}
              {diffVsNadir} {unit})
            </span>
          )}
        </div>
      </div>

      {/* Numeric diameter progression line chart */}
      <div className="h-28 w-full" role="img" aria-label={t.chartAriaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            accessibilityLayer={false}
            margin={{ top: 10, right: 16, left: 16, bottom: 0 }}
          >
            <XAxis
              dataKey="axisLabel"
              tick={{ fontSize: 12, fill: 'var(--color-text-muted)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide domain={['dataMin - 6', 'dataMax + 6']} />
            <ReferenceLine
              y={nadir.diameterMm}
              stroke="var(--color-status-approved)"
              strokeDasharray="3 3"
              strokeOpacity={0.55}
            />
            <Tooltip
              formatter={(value) => [`${value ?? ''} ${unit}`, t.tooltipSeries]}
              labelFormatter={(_, payload) => {
                const item = payload?.[0]?.payload as LesionHistoryPoint | undefined
                if (!item) return ''
                return item.role ? `${item.date} (${t.roles[item.role]})` : item.date
              }}
              contentStyle={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'color-mix(in srgb, var(--color-brand-accent) 40%, transparent)',
                borderRadius: '8px',
                fontSize: '12px',
                color: 'var(--color-text-primary)'
              }}
            />
            <Line
              type="monotone"
              dataKey="diameterMm"
              stroke="var(--color-brand-primary)"
              strokeWidth={2}
              isAnimationActive={false}
              dot={(dotProps) => {
                const { cx, cy, payload, index } = dotProps
                if (typeof cx !== 'number' || typeof cy !== 'number') {
                  return <g key={index} />
                }
                const role = (payload as LesionHistoryPoint | undefined)?.role
                const fill =
                  role === 'current'
                    ? 'var(--color-brand-primary)'
                    : role === 'nadir'
                      ? 'var(--color-status-approved)'
                      : 'var(--color-brand-accent)'

                return (
                  <circle
                    key={(payload as LesionHistoryPoint | undefined)?.timepointId ?? index}
                    cx={cx}
                    cy={cy}
                    r={role === 'current' ? 5 : 3.5}
                    fill={fill}
                    stroke="var(--color-surface-card)"
                    strokeWidth={1.5}
                  />
                )
              }}
              activeDot={{
                r: 5,
                fill: 'var(--color-brand-primary-strong)',
                stroke: 'var(--color-surface-card)',
                strokeWidth: 2
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Toggle between key milestones and full numeric history */}
      {numericPoints.length > 6 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowAllPoints((prev) => !prev)}
            className="cursor-pointer rounded text-xs font-medium text-brand-primary hover:text-brand-primary-strong"
          >
            {showAllPoints ? t.showKeyPoints : `${t.showAllPointsPrefix} (${numericPoints.length})`}
          </button>
        </div>
      )}
    </div>
  )
}
