import React from 'react'
import { ChevronRight } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { formatPatientFullName } from '../../utils/patient'
import type { DashboardTimepoint } from '../../types/timepoint'

interface TimepointRowProps {
  timepoint: DashboardTimepoint
  onOpen: (timepointId: string) => void
}

/* Single dashboard row navigating to the timepoint analysis view */
export function TimepointRow({ timepoint, onOpen }: TimepointRowProps): React.JSX.Element {
  const patientName = formatPatientFullName(timepoint.patient)

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(timepoint.id)}
        className="group flex w-full cursor-pointer flex-col justify-between gap-3 px-6 py-4 text-left transition-colors hover:bg-surface-page/55 focus-visible:bg-surface-page/70 focus-visible:outline-none sm:flex-row sm:items-center"
      >
        {/* Patient name, study identifiers/date, and clinical summary line */}
        <div className="min-w-0 space-y-1">
          <div className="truncate text-sm font-semibold text-text-primary">{patientName}</div>
          <p className="truncate text-xs text-text-muted">
            <span>{timepoint.patient.id}</span> · <span>{timepoint.code}</span> ·{' '}
            {timepoint.assessmentDate}
          </p>
          <p className="text-sm text-brand-primary">{timepoint.summary}</p>
        </div>

        {/* Workflow status pill, last update timestamp, and navigation chevron */}
        <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <StatusBadge status={timepoint.status} />
            <span className="text-xs text-text-muted">{timepoint.updatedAt}</span>
          </div>

          <ChevronRight
            className="h-5 w-5 text-brand-accent transition-transform group-hover:translate-x-0.5 group-hover:text-brand-dark"
            aria-hidden="true"
          />
        </div>
      </button>
    </li>
  )
}
