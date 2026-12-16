import type { Patient } from '../types/patient'
import type {
  AiJobStatus,
  Observation,
  ObservationType,
  VerificationStatus
} from '../types/observation'
import type {
  DashboardFilterStatus,
  DashboardTimepoint,
  RadiologyReportMeta,
  TimepointBundle,
  TimepointStatus,
  TimepointSummaryItem,
  TreatmentOption
} from '../types/timepoint'
import { RECIST } from '../constants/recist'
import { id, request } from './http'
import { orderByFirstQuote, reportIndex, type Quote } from './quotes'

export type DashboardStatusCounts = Record<DashboardFilterStatus, number>
type Row = {
  id: string
  treatmentId: string
  reportId: string
  patientId: string
  patientName: string
  date: string
  status: TimepointStatus
  recistEvaluation: string | null
  updatedAt: string
}
type Page = { items: Row[]; statusCounts: Record<TimepointStatus, number>; totalItems: number }
export async function fetchDashboardData() {
  const page = (n: number) => request<Page>(`/dashboard/timepoints?limit=100&page=${n}`)
  const { items, statusCounts, totalItems } = await page(1)
  for (let n = 2; n <= Math.ceil(totalItems / 100); n++) items.push(...(await page(n)).items)
  const studies = [...new Map(items.map((r) => [r.id, r])).values()]
  const codes = new Map<string, string>()
  const counts = new Map<string, number>()
  for (const study of [...studies].sort((a, b) => a.date.localeCompare(b.date))) {
    const index = counts.get(study.treatmentId) ?? 0
    codes.set(study.id, `TK${index}`)
    counts.set(study.treatmentId, index + 1)
  }
  const timepoints: DashboardTimepoint[] = studies.map((r) => ({
    id: r.id,
    reportId: r.reportId,
    code: codes.get(r.id)!,
    assessmentDate: r.date,
    status: r.status,
    patient: { id: r.patientId, firstName: r.patientName },
    summary:
      r.recistEvaluation && !['computing', 'queued', 'error'].includes(r.status)
        ? `RECIST 1.1: ${r.recistEvaluation.replace('NON_CR_PD', 'Non-CR / Non-PD')}`
        : '',
    updatedAt: new Date(r.updatedAt).toLocaleString('pl-PL', {
      dateStyle: 'short',
      timeStyle: 'short'
    })
  }))
  return {
    timepoints,
    statusCounts: { ...statusCounts, computing: statusCounts.computing + statusCounts.queued },
    syncedAt: new Date()
  }
}

export interface Measurement {
  shortAxis: number | null
  longAxis: number | null
  notEvaluated: boolean
  isPresent: boolean | null
}
export interface Assessment extends Measurement {
  lesionId: string
  name: string
  organ: string
  type: ObservationType
  isLymphNode: boolean
  verificationStatus: VerificationStatus
  notes: string | null
  sourceSpans: Quote[]
}
interface Study {
  id: string
  treatmentId: string
  reportId: string
  date: string
  status: TimepointStatus
  createdAt: string
  diameterSum: number | null
  nadirSumToDate: number | null
  lesionAssessments: Assessment[]
  unequivocalProgression: boolean
}
interface Treatment extends TreatmentOption {
  patientId: string
  baselineTimepointId: string | null
  lesions: { id: string; firstSeenTimepointId: string }[]
}
export const studyPath = (key: string) => `/timepoints/${id(key)}`
export async function timeline(treatmentId: string) {
  const { items } = await request<{ items: Study[] }>(`/treatments/${id(treatmentId)}/timepoints`)
  return items.sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
  )
}
export async function fetchTreatmentDefaultTimepointId(key: string) {
  const studies = await timeline(key)
  return studies.find((t) => t.status === 'action_required')?.id ?? studies.at(-1)?.id
}
const aiStatus: Record<TimepointStatus, AiJobStatus> = {
  queued: 'queued',
  computing: 'processing',
  error: 'failed',
  action_required: 'completed',
  approved: 'completed'
}
export const axis = (a: Measurement, node: boolean) =>
  a.notEvaluated ? null : node ? a.shortAxis : a.longAxis
const presence = (a: Measurement) =>
  a.notEvaluated || a.isPresent === null ? 'not_evaluated' : a.isPresent ? 'present' : 'absent'

export async function indexedReport(study: Study) {
  const report = await request<RadiologyReportMeta & { timepointId: string }>(
    `/reports/${id(study.reportId)}`
  )
  if (report.timepointId !== study.id) throw new Error('Opis nie odpowiada badaniu.')
  return { ...report, index: reportIndex(report.sourceText) }
}

export async function fetchTimepointBundle(key: string): Promise<TimepointBundle> {
  const ref = await request<Study>(studyPath(key))
  const [treatment, studies] = await Promise.all([
    request<Treatment>(`/treatments/${id(ref.treatmentId)}`),
    timeline(ref.treatmentId)
  ])
  const idx = studies.findIndex((t) => t.id === key)
  if (idx < 0) throw new Error('Nie znaleziono badania w tej linii leczenia.')
  const active = studies[idx]
  const patientPath = `/patients/${id(treatment.patientId)}`
  const [patient, options, reports] = await Promise.all([
    request<Patient>(patientPath),
    request<{ items: TreatmentOption[] }>(`${patientPath}/treatments`),
    Promise.all(
      studies.map(async (t) => {
        if (t.id !== key && !t.lesionAssessments.some((a) => a.sourceSpans.length)) return null
        return indexedReport(t)
      })
    )
  ])
  const report = reports[idx]!
  const nadir = studies
    .slice(0, idx + 1)
    .find((t) => t.diameterSum !== null && t.diameterSum === active.nadirSumToDate)
  const timepoints: TimepointSummaryItem[] = studies.map((t, i) => ({
    id: t.id,
    code: `TK${i}`,
    reportId: t.reportId,
    date: t.date,
    status: t.status,
    aiJobStatus:
      t.status === 'queued' && t.lesionAssessments.length ? 'completed' : aiStatus[t.status],
    isBaseline: t.id === (treatment.baselineTimepointId ?? studies[0].id),
    isCurrent: i === idx,
    isPrevious: i === idx - 1,
    isNadir: t.id === nadir?.id,
    unequivocalProgression: t.unequivocalProgression
  }))
  const observations = active.lesionAssessments.map((a, i): Observation => {
    const lesion = treatment.lesions.find((l) => l.id === a.lesionId)
    if (!lesion) throw new Error('Brak powiązania obserwacji ze zmianą.')
    const history: Observation['history'] = []
    const quotes: NonNullable<Observation['quotes']> = []
    const sourceSpans: Observation['sourceSpans'] = []
    studies.forEach((t, j) => {
      const point = t.lesionAssessments.find((m) => m.lesionId === a.lesionId)
      if (!point) return
      const tk = timepoints[j]
      if (j <= idx)
        history.push({
          timepointId: t.id,
          date: t.date,
          diameterMm: axis(point, a.isLymphNode) ?? undefined,
          nontargetStatus: presence(point),
          role: tk.isCurrent
            ? 'current'
            : tk.isBaseline
              ? 'baseline'
              : tk.isNadir
                ? 'nadir'
                : tk.isPrevious
                  ? 'previous'
                  : undefined
        })
      const index = reports[j]?.index
      const excerpts = point.sourceSpans.map((q, k) => {
        const span = index?.decode(q, `${a.lesionId}:${j}:${k}`)
        if (!index || !span) return null
        // Branch 24 sends main_quote first. Never promote a side quote if decoding the main one fails.
        if (j === idx) sourceSpans.push({ ...span, isMain: k === 0 })
        return index.context(span)
      })
      quotes.push({ date: t.date, code: tk.code, excerpts })
    })
    return {
      id: a.lesionId,
      lesionId: a.lesionId,
      timepointId: key,
      displayIndex: i + 1,
      originTimepointId: lesion.firstSeenTimepointId,
      originTimepointCode: timepoints.find((t) => t.id === lesion.firstSeenTimepointId)?.code,
      name: a.name,
      organ: a.organ,
      type: a.type,
      isLymphNode: a.isLymphNode,
      verificationStatus: a.verificationStatus,
      longAxisMm: a.longAxis,
      shortAxisMm: a.shortAxis,
      tooSmallToMeasure: false,
      notEvaluated: a.notEvaluated,
      nontargetStatus: presence(a),
      notes: a.notes ?? '',
      sourceSpans,
      quotes,
      history
    }
  })
  return {
    patient,
    treatments: options.items,
    selectedTreatmentId: treatment.id,
    timepoints,
    activeTimepoint: timepoints[idx],
    observations: orderByFirstQuote(observations, observations),
    reportMeta: {
      id: report.id,
      title: report.title || timepoints[idx].code,
      radiologist: report.radiologist || '—',
      date: report.date,
      sourceText: report.sourceText
    }
  }
}

export const evaluate = (key: string) => request(`${studyPath(key)}/evaluate`, 'POST')
async function reloadAfterChange(key: string) {
  try {
    await evaluate(key)
    return await fetchTimepointBundle(key)
  } catch {
    throw new Error(
      'Zmiana zapisana. Nie udało się odświeżyć obliczeń. Odśwież stronę przed dalszą pracą.'
    )
  }
}
export async function saveTimepointObservation(
  bundle: TimepointBundle,
  draft: Observation,
  creating: boolean
) {
  const key = bundle.activeTimepoint.id
  const path = `${studyPath(key)}/lesions`
  const index = reportIndex(bundle.reportMeta.sourceText)
  const binary =
    draft.type === 'nontarget' || (draft.type === 'new' && draft.originTimepointId !== key)
  const ne = binary
    ? draft.nontargetStatus === 'not_evaluated'
    : draft.type === 'target' && draft.notEvaluated
  const small = draft.type === 'target' && draft.tooSmallToMeasure
  const fields = {
    shortAxis: ne
      ? null
      : small && draft.isLymphNode
        ? RECIST.tooSmallDefaultMm
        : draft.shortAxisMm,
    longAxis: ne ? null : small && !draft.isLymphNode ? RECIST.tooSmallDefaultMm : draft.longAxisMm,
    isPresent:
      ne || draft.type === 'target' ? null : !binary || draft.nontargetStatus === 'present',
    notEvaluated: ne,
    verificationStatus: 'approved',
    notes: draft.notes,
    sourceSpans: draft.sourceSpans.map(index.encode)
  }
  const identity = {
    name: draft.name,
    organ: draft.organ,
    type: draft.type,
    isLymphNode: draft.isLymphNode
  }
  let saved: Assessment
  if (creating) saved = await request<Assessment>(path, 'POST', { ...identity, ...fields })
  else {
    const original = bundle.observations.find((o) => o.lesionId === draft.lesionId)
    if (!original) throw new Error('Nie znaleziono obserwacji.')
    const changes = Object.fromEntries(
      Object.entries(identity).filter(([k, v]) => original[k as keyof typeof identity] !== v)
    )
    const changed = Object.keys(changes).length > 0
    if (changed) await request(`/lesions/${id(draft.lesionId)}`, 'PATCH', changes)
    try {
      const spansChanged =
        JSON.stringify(original.sourceSpans) !== JSON.stringify(draft.sourceSpans)
      saved = await request<Assessment>(`${path}/${id(draft.lesionId)}`, 'PATCH', {
        ...fields,
        sourceSpans: spansChanged ? fields.sourceSpans : undefined
      })
    } catch (err) {
      if (changed)
        throw new Error(
          'Zmieniono dane zmiany, ale nie potwierdzono zapisu pomiaru. Sprawdź po odświeżeniu.'
        )
      throw err
    }
  }
  return { bundle: await reloadAfterChange(key), savedId: saved.lesionId }
}
export async function deleteTimepointObservation(key: string, lesionId: string) {
  await request(`${studyPath(key)}/lesions/${id(lesionId)}`, 'DELETE')
  return reloadAfterChange(key)
}
export async function updateTimepointUnequivocalProgression(key: string, value: boolean) {
  await request(studyPath(key), 'PATCH', { unequivocalProgression: value })
  return reloadAfterChange(key)
}
export async function extraction(study: TimepointSummaryItem, cancel: boolean) {
  const path = `/reports/${id(study.reportId)}`
  if (cancel) {
    const job = await request<{ id: string; status: string }>(`${path}/latest-extraction`)
    if (!['queued', 'processing'].includes(job.status))
      throw new Error('Brak aktywnej analizy. Odśwież badanie.')
    await request(`/extraction-jobs/${id(job.id)}/cancel`, 'POST')
  } else await request(`${path}/extract`, 'POST')
  return fetchTimepointBundle(study.id)
}
