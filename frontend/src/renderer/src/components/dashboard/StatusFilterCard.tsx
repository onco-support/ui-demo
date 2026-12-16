import React from 'react'
import type { DashboardFilterStatus } from '../../types/timepoint'

interface StatusFilterCardProps {
  status: DashboardFilterStatus
  title: string
  count: number
  isActive: boolean
  onToggle: (status: DashboardFilterStatus) => void
}

/* Status-specific accent colors for active card highlight and tabular count */
const ACCENT_STYLES: Record<DashboardFilterStatus, { count: string; active: string }> = {
  action_required: {
    count: 'text-status-action',
    active: 'border-status-action ring-1 ring-status-action bg-status-action-soft/35'
  },
  computing: {
    count: 'text-status-processing',
    active: 'border-status-processing ring-1 ring-status-processing bg-status-processing-soft/45'
  },
  approved: {
    count: 'text-status-approved',
    active: 'border-status-approved ring-1 ring-status-approved bg-status-approved-soft/40'
  },
  error: {
    count: 'text-status-error',
    active: 'border-status-error ring-1 ring-status-error bg-status-error-soft/40'
  }
}

/* Compact status filter card displaying a label and colored timepoint count */
export function StatusFilterCard({
  status,
  title,
  count,
  isActive,
  onToggle
}: StatusFilterCardProps): React.JSX.Element {
  const accent = ACCENT_STYLES[status]

  return (
    <button
      type="button"
      onClick={() => onToggle(status)}
      aria-pressed={isActive}
      className={`flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-all ${
        isActive
          ? accent.active
          : 'border-brand-accent/25 bg-surface-card hover:border-brand-primary/50 hover:bg-surface-page/40'
      }`}
    >
      {/* Filter title and live matching timepoint counter */}
      <span className="min-w-0 truncate text-sm font-semibold text-text-primary">{title}</span>
      <span className={`shrink-0 text-xl font-bold leading-none ${accent.count}`}>{count}</span>
    </button>
  )
}
