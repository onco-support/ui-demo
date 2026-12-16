import React from 'react'
import { ArrowLeft } from 'lucide-react'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import { calculatePatientAge, formatPatientFullName } from '../../utils/patient'
import type { Patient } from '../../types/patient'
import type { TreatmentOption } from '../../types/timepoint'

interface SummaryHeaderProps {
  patient: Patient
  treatment: TreatmentOption
  timepointCode: string
  timepointDate: string
  isBaseline: boolean
  onBackToTimepoint: () => void
}

/* Compact header with mirrored two-line patient and study metadata */
export function SummaryHeader({
  patient,
  treatment,
  timepointCode,
  timepointDate,
  isBaseline,
  onBackToTimepoint
}: SummaryHeaderProps): React.JSX.Element {
  const t = TEXTS.summary.header
  const patientName = formatPatientFullName(patient)
  const patientAge = calculatePatientAge(patient.dateOfBirth)
  const sexLabel = patient.sex ? TEXTS.timepoint.sexLabels[patient.sex] : null
  const demographics = [
    sexLabel,
    patientAge !== null ? `${TEXTS.timepoint.header.agePrefix} ${patientAge}` : null
  ]
    .filter(Boolean)
    .join(', ')

  const studyMetaLine = [
    timepointCode,
    timepointDate,
    isBaseline ? TEXTS.timepoint.header.roles.baseline : null
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <header className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-brand-accent/25 bg-surface-card px-4 py-3">
      {/* Left block: back navigation and patient identity */}
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="secondary" size="sm" onClick={onBackToTimepoint} className="shrink-0">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToTimepoint}</span>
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

      {/* Right block: timepoint code/date/role and active treatment line */}
      <div className="min-w-0 text-right">
        <div className="truncate text-sm font-semibold text-text-primary">{studyMetaLine}</div>
        <p className="truncate text-xs text-text-muted" title={treatment.name}>
          {treatment.name}
        </p>
      </div>
    </header>
  )
}
