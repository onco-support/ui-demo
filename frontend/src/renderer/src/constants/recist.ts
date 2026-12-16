/* RECIST 1.1 quantitative thresholds, lesion limits, and AI confidence threshold */
export const RECIST = {
  maxTargetLesions: 5,
  maxTargetPerOrgan: 2,
  tooSmallDefaultMm: 5,
  pdMinIncreasePercent: 20,
  pdMinAbsoluteIncreaseMm: 5,
  prMinDecreasePercent: 30,
  lowConfidenceThreshold: 0.75
} as const
