import { axis, evaluate, indexedReport, studyPath, timeline, type Measurement, type Assessment } from './api'
import { orderByFirstQuote } from './quotes'
import { request } from './http'
import type { TimepointSummaryBundle as Summary, SummaryBlockingIssue } from '../types/timepoint'

type ApiSummary = {
  patient: Summary['patient']
  treatment: Summary['treatment'] & {
    baselineApproved: boolean
    baselineTimepointId: string | null
  }
  timepoint: Omit<Summary['timepoint'], 'code'>
  recist: Omit<Summary['recist'], 'headline' | 'rationale'>
  targetMetrics: {
    baselineSum: number | null
    nadirSum: number | null
    currentSum: number | null
    targetCount: number
    evaluatedTargetCount: number
  }
  lesions: (Pick<Assessment, 'lesionId' | 'name' | 'organ' | 'type' | 'isLymphNode'> & {
    firstSeenTimepointId: string
    baseline: Measurement | null
    atNadir: Measurement | null
    previous: Measurement | null
    current: Measurement & Pick<Assessment, 'notes' | 'verificationStatus'>
  })[]
}
function change(now: number | null, ref: number | null) {
  if (now === null || ref === null) return null
  const delta = now - ref
  const mm = `${delta > 0 ? '+' : ''}${delta} mm`
  return ref
    ? `${mm} (${(delta / ref).toLocaleString('pl-PL', { style: 'percent', maximumFractionDigits: 1 })})`
    : mm
}
export async function fetchTimepointSummary(key: string): Promise<Summary> {
  const {
    patient,
    treatment,
    timepoint,
    recist,
    targetMetrics: m,
    lesions
  } = await request<ApiSummary>(`${studyPath(key)}/summary`)
  const studies = await timeline(treatment.id)
  const i = studies.findIndex((t) => t.id === key)
  if (i < 0) throw new Error('Nie znaleziono badania.')
  const active = studies[i]
  const { index } = await indexedReport(active)
  const positions = active.lesionAssessments.map(({ lesionId, sourceSpans }) => ({
    lesionId,
    sourceSpans: sourceSpans.flatMap((q) => index.decode(q, lesionId) ?? [])
  }))
  const baseline = studies.find((t) => t.id === treatment.baselineTimepointId)
  const nadir = studies
    .slice(0, i + 1)
    .find((t) => t.diameterSum !== null && t.diameterSum === m.nadirSum)
  const blockingIssues: SummaryBlockingIssue[] = []
  if (timepoint.status !== 'approved') {
    if (timepoint.status === 'computing' || !lesions.length)
      blockingIssues.push({ id: 'empty', message: 'Najpierw zweryfikuj obserwacje.' })
    if (!timepoint.isBaseline && !treatment.baselineApproved)
      blockingIssues.push({ id: 'baseline', message: 'Najpierw zatwierdź badanie wyjściowe.' })
    if (!timepoint.isBaseline && !recist.overallEvaluation)
      blockingIssues.push({ id: 'evaluation', message: 'Brak wyniku kalkulatora RECIST.' })
    for (const l of lesions)
      if (l.current.verificationStatus !== 'approved')
        blockingIssues.push({
          id: l.lesionId,
          message: `${l.name} – wymaga weryfikacji.`,
          observationId: l.lesionId
        })
  }
  const isBaseline = timepoint.isBaseline
  return {
    patient,
    treatment,
    timepoint: { ...timepoint, code: `TK${i}` },
    blockingIssues,
    canConfirm: !blockingIssues.length && timepoint.status !== 'approved',
    sld: {
      baselineMm: m.baselineSum,
      baselineDate: baseline?.date ?? null,
      nadirMm: m.nadirSum,
      nadirDate: nadir?.date ?? null,
      previousMm: studies[i - 1]?.diameterSum ?? null,
      currentMm: m.currentSum,
      targetCount: m.targetCount,
      evaluatedTargetCount: m.evaluatedTargetCount,
      changeFromBaselineLabel: isBaseline ? null : change(m.currentSum, m.baselineSum),
      changeFromNadirLabel: isBaseline ? null : change(m.currentSum, m.nadirSum)
    },
    recist: {
      ...recist,
      headline: isBaseline ? 'Badanie wyjściowe' : 'Ocena kalkulatora',
      rationale: isBaseline
        ? 'Punkt odniesienia dla kolejnych badań.'
        : 'Wynik RECIST 1.1 z API na podstawie zapisanych obserwacji.'
    },
    lesions: orderByFirstQuote(lesions, positions).map((l) => {
      function display(v: Measurement | null) {
        if (!v) return null
        if (v.notEvaluated) return 'NE'
        if (l.type !== 'target' && v.isPresent === false) return 'Nieobecna'
        const mm = axis(v, l.isLymphNode)
        if (l.type !== 'nontarget' && mm !== null) return `${mm} mm`
        return v.isPresent ? 'Obecna' : null
      }
      const origin = studies.findIndex((t) => t.id === l.firstSeenTimepointId)
      return {
        lesionId: l.lesionId,
        originTimepointId: l.firstSeenTimepointId,
        originTimepointCode: origin >= 0 ? `TK${origin}` : null,
        currentObservationId: l.lesionId,
        name: l.name,
        organ: l.organ,
        type: l.type,
        isLymphNode: l.isLymphNode,
        baselineDisplay: display(l.baseline),
        nadirDisplay: display(l.atNadir),
        previousDisplay: display(l.previous),
        currentDisplay: display(l.current),
        assessmentLabel:
          l.current.verificationStatus !== 'approved'
            ? 'Do weryfikacji'
            : l.current.notEvaluated
              ? 'NE'
              : isBaseline
                ? 'Baseline'
                : l.type === 'target' && l.previous
                  ? (change(axis(l.current, l.isLymphNode), axis(l.previous, l.isLymphNode)) ?? '—')
                  : (display(l.current) ?? '—'),
        assessmentTone: 'neutral',
        missingInCurrent: false,
        notes: l.current.notes ?? ''
      }
    })
  }
}
export async function confirmTimepointSummary(shown: Summary) {
  const key = shown.timepoint.id
  await evaluate(key)
  const latest = await fetchTimepointSummary(key)
  if (!latest.canConfirm || JSON.stringify(latest) !== JSON.stringify(shown))
    throw new Error('Dane uległy zmianie. Odśwież i sprawdź wynik przed zatwierdzeniem.')
  await request(`${studyPath(key)}/approve`, 'PATCH')
  return fetchTimepointSummary(key)
}
