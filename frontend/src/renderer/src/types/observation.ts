/* Lesion observations, AI extraction diagnostics, and longitudinal history models */

export type Organ = string

export type AiJobStatus =
  'queued' | 'processing' | 'completed' | 'completed_with_warnings' | 'failed'

export type AiWarningCode =
  | 'AMBIGUOUS_MEASUREMENT'
  | 'MISSING_MEASUREMENT'
  | 'UNKNOWN_ORGAN'
  | 'CONFLICTING_LESION_TYPE'
  | 'LOW_CONFIDENCE'

export interface AiWarning {
  code: AiWarningCode
  message: string
  sourceSpan?: {
    start: number
    end: number
    text?: string
  }
}

/* RECIST 1.1 lesion classification, verification status, and nontarget/new presence states */
export type ObservationType = 'target' | 'nontarget' | 'new'
export type VerificationStatus = 'approved' | 'ai_proposal' | 'missing_data'
export type NontargetStatus = 'present' | 'absent' | 'not_evaluated'

/* Character offset span linking a measurement or note to the radiology report text */
export interface SourceSpan {
  id: string
  startOffset: number
  endOffset: number
  isMain?: boolean
}

export interface QuoteExcerpt {
  before: string
  quote: string
  after: string
}

/* History data point used by the lesion history chart */
export type LesionHistoryRole = 'baseline' | 'nadir' | 'previous' | 'current'

export interface LesionHistoryPoint {
  timepointId: string
  date: string
  role?: LesionHistoryRole
  diameterMm?: number
  nontargetStatus?: NontargetStatus
}

/* Treatment-level lesion identity persisted across all timepoints in a treatment line */
export interface Lesion {
  id: string
  treatmentId: string
  displayIndex: number
  name: string
  organ: Organ
  type: ObservationType
  isLymphNode: boolean
  originTimepointId: string
}

/* Timepoint-specific measurement, verification state, report quotes, and scan note */
export interface LesionObservation {
  id: string
  lesionId: string
  timepointId: string
  verificationStatus: VerificationStatus
  longAxisMm: number | null
  shortAxisMm: number | null
  tooSmallToMeasure: boolean
  notEvaluated: boolean
  nontargetStatus: NontargetStatus
  notes: string
  confidence?: number
  aiWarnings?: AiWarning[]
  sourceSpans: SourceSpan[]
}

/* Hydrated view model consumed by TimepointView components */
export interface Observation extends LesionObservation {
  displayIndex: number
  name: string
  organ: Organ
  type: ObservationType
  isLymphNode: boolean
  originTimepointId: string
  originTimepointCode?: string
  history: LesionHistoryPoint[]
  quotes?: { code: string; date: string; excerpts: (QuoteExcerpt | null)[] }[]
}
