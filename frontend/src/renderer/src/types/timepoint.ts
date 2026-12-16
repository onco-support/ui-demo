/* Timepoint workflow, RECIST 1.1 evaluation, and view bundle models */

import type { AiJobStatus, Observation, ObservationType, Organ } from './observation'
import type { Patient } from './patient'

/* RECIST 1.1 response categories, workflow statuses, and dashboard filter types */
export type RecistEvaluation = 'CR' | 'PR' | 'SD' | 'PD' | 'NE' | 'NON_CR_PD'
export type NontargetEvaluation = 'CR' | 'NON_CR_PD' | 'PD' | 'NE'
export type TimepointStatus = 'queued' | 'computing' | 'action_required' | 'approved' | 'error'
export type SummaryTone = 'neutral' | 'positive' | 'warning' | 'danger'
export type DashboardFilterStatus = Exclude<TimepointStatus, 'queued'>

/* Dashboard row item and treatment line selector option */
export interface DashboardTimepoint {
  id: string
  code: string
  reportId: string
  patient: Patient
  assessmentDate: string
  summary: string
  status: TimepointStatus
  updatedAt: string
}

export interface TreatmentOption {
  id: string
  name: string
}

/* Timeline entry and radiology report metadata for TimepointView */
export interface TimepointSummaryItem {
  id: string
  code: string
  reportId: string
  date: string
  status: TimepointStatus
  aiJobStatus: AiJobStatus
  isBaseline: boolean
  isNadir: boolean
  isPrevious: boolean
  isCurrent: boolean
  unequivocalProgression: boolean
}

export interface RadiologyReportMeta {
  id: string
  title: string
  radiologist: string
  date: string
  sourceText: string
}

/* Main data bundle hydrating TimepointView */
export interface TimepointBundle {
  patient: Patient
  treatments: TreatmentOption[]
  selectedTreatmentId: string
  timepoints: TimepointSummaryItem[]
  activeTimepoint: TimepointSummaryItem
  reportMeta: RadiologyReportMeta
  observations: Observation[]
}

/* Summary screen models: per-lesion table row, sign-off blockers, and full RECIST summary bundle */
export interface SummaryLesionRow {
  lesionId: string
  originTimepointId?: string
  originTimepointCode?: string | null
  currentObservationId: string | null
  name: string
  organ: Organ
  type: ObservationType
  isLymphNode: boolean
  baselineDisplay: string | null
  nadirDisplay: string | null
  previousDisplay: string | null
  currentDisplay: string | null
  assessmentLabel: string
  assessmentTone: SummaryTone
  missingInCurrent: boolean
  notes: string
}

export interface SummaryBlockingIssue {
  id: string
  message: string
  observationId?: string | null
}

export interface TimepointSummaryBundle {
  patient: Patient
  treatment: TreatmentOption
  timepoint: {
    id: string
    code: string
    reportId: string
    date: string
    status: TimepointStatus
    isBaseline: boolean
  }
  lesions: SummaryLesionRow[]
  sld: {
    baselineMm: number | null
    baselineDate: string | null
    nadirMm: number | null
    nadirDate: string | null
    previousMm: number | null
    currentMm: number | null
    targetCount: number
    evaluatedTargetCount: number
    changeFromBaselineLabel: string | null
    changeFromNadirLabel: string | null
  }
  recist: {
    overallEvaluation: RecistEvaluation | null
    targetEvaluation: RecistEvaluation | null
    nontargetEvaluation: NontargetEvaluation | null
    hasNewLesions: boolean
    unequivocalProgression: boolean
    headline: string
    rationale: string
  }
  canConfirm: boolean
  blockingIssues: SummaryBlockingIssue[]
}
