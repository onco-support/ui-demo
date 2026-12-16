import React from 'react'
import { TEXTS } from '../../constants/texts'
import type { VerificationStatus } from '../../types/observation'

interface VerificationBadgeProps {
  status: VerificationStatus
}

/* Semantic color mapping per observation verification state */
const VERIFICATION_STYLES: Record<VerificationStatus, string> = {
  approved: 'bg-status-approved-soft text-status-approved border-status-approved/25',
  ai_proposal: 'bg-status-action-soft text-status-action border-status-action/25',
  missing_data: 'bg-status-error-soft text-status-error border-status-error/25'
}

/* Observation verification pill aligned with standard badge scale */
export function VerificationBadge({ status }: VerificationBadgeProps): React.JSX.Element {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${VERIFICATION_STYLES[status]}`}
    >
      {TEXTS.timepoint.observations.verification[status]}
    </span>
  )
}
