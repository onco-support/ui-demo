import React from 'react'
import { TEXTS } from '../../constants/texts'
import type { TimepointStatus } from '../../types/timepoint'

type StatusBadgeSize = 'sm' | 'md'

interface StatusBadgeProps {
  status: TimepointStatus
  size?: StatusBadgeSize
}

/* Shared style for queued and actively computing AI jobs */
const PROCESSING_STYLE =
  'bg-status-processing-soft text-status-processing border-status-processing/25'

/* Semantic color mapping per timepoint workflow status */
const STATUS_STYLES: Record<TimepointStatus, string> = {
  queued: PROCESSING_STYLE,
  computing: PROCESSING_STYLE,
  action_required: 'bg-status-action-soft text-status-action border-status-action/25',
  approved: 'bg-status-approved-soft text-status-approved border-status-approved/25',
  error: 'bg-status-error-soft text-status-error border-status-error/25'
}

const SIZE_STYLES: Record<StatusBadgeSize, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs'
}

/* Timepoint workflow status pill */
export function StatusBadge({ status, size = 'md' }: StatusBadgeProps): React.JSX.Element {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border font-medium ${SIZE_STYLES[size]} ${STATUS_STYLES[status]}`}
    >
      {TEXTS.dashboard.statuses[status]}
    </span>
  )
}
