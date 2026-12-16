import { useLayoutEffect, useRef, useState } from 'react'
import { Copy, Pencil, RotateCcw } from 'lucide-react'
import { TEXTS } from '../../constants/texts'
import { Button } from '../ui/Button'
import type { RecistEvaluation } from '../../types/timepoint'

const labels = TEXTS.summary.recistCard.evaluations

type Decision = { evaluation: RecistEvaluation; note: string }
export type Override =
  | { mode: 'editing'; previous?: Decision }
  | { mode: 'applied'; decision: Decision }

interface Props {
  value: Override | null
  onChange: (value: Override | null) => void
  disabled: boolean
}

function AssessmentForm({ previous, onChange }: Pick<Props, 'onChange'> & { previous?: Decision }) {
  const [evaluation, setEvaluation] = useState<RecistEvaluation | ''>(previous?.evaluation ?? '')
  const [note, setNote] = useState(previous?.note ?? '')
  const valid = Boolean(evaluation && note.trim())
  const form = useRef<HTMLFormElement>(null)
  useLayoutEffect(() => {
    form.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <form
      ref={form}
      className="flex scroll-mb-6 flex-col gap-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!evaluation || !valid) return
        onChange({ mode: 'applied', decision: { evaluation, note: note.trim() } })
      }}
    >
      <label className="flex flex-col gap-1 font-medium">
        Ocena ogólna
        <select
          autoFocus
          required
          value={evaluation}
          onChange={(e) => setEvaluation(e.target.value as RecistEvaluation | '')}
          className="h-9 rounded-md border border-brand-accent/50 bg-surface-card px-2 text-sm font-normal text-text-primary"
        >
          <option value="">Wybierz ocenę</option>
          {Object.entries(labels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-medium">
        Notatka lekarza (wymagana)
        <textarea
          required
          aria-describedby="override-warning"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Uzasadnij zmianę oceny"
          className="min-h-18 resize-y rounded-md border border-brand-accent/50 bg-surface-card p-2 text-sm font-normal text-text-primary"
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={() => onChange(previous ? { mode: 'applied', decision: previous } : null)}>
          Anuluj
        </Button>
        <Button type="submit" size="sm" disabled={!valid}>Zastosuj ocenę</Button>
      </div>
    </form>
  )
}

function CopyDecision({ decision }: { decision: Decision }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(`Ocena ogólna lekarza: ${labels[decision.evaluation]}\nNotatka lekarza: ${decision.note}`)
      setMessage('Skopiowano ocenę i notatkę.')
    } catch {
      setMessage('Brak dostępu do schowka. Zaznacz i skopiuj tekst ręcznie.')
    }
  }
  return (
    <>
      <Button type="button" size="sm" fullWidth onClick={copy}>
        <Copy size={16} aria-hidden="true" /> Kopiuj ocenę i notatkę
      </Button>
      <p role="status" className="text-text-muted empty:hidden">{message}</p>
    </>
  )
}

export function DoctorAssessment({ value, onChange, disabled }: Props) {
  if (!value) {
    return (
      <Button type="button" size="sm" fullWidth variant="secondary" disabled={disabled} onClick={() => onChange({ mode: 'editing' })}>
        <Pencil size={16} aria-hidden="true" /> Nadpisz wynik kalkulatora
      </Button>
    )
  }
  return (
    <section aria-label="Ocena lekarza" className="rounded-lg border border-brand-accent/40 p-3 text-xs">
      <div className="flex flex-col gap-2.5">
        <h3 className="text-sm font-semibold">Ocena lekarza</h3>
        {value.mode === 'editing' && (
          <p className="text-sm leading-normal text-text-muted">
            Aby zmienić wynik kalkulatora, wpisz uzasadnienie w notatce.
          </p>
        )}
        <p id="override-warning" className="text-sm leading-normal text-status-error">
          Backend nie obsługuje jeszcze zapisu oceny lekarza ani notatki. Obie znikną po odświeżeniu lub opuszczeniu podsumowania.
        </p>
        {value.mode === 'editing' ? (
          <AssessmentForm previous={value.previous} onChange={onChange} />
        ) : (
          <>
            <div role="status" className="text-sm">
              <strong>Ocena końcowa: {labels[value.decision.evaluation]}</strong>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{value.decision.note}</p>
            </div>
            <CopyDecision decision={value.decision} />
            <div className="flex flex-wrap justify-between gap-1">
              <Button type="button" size="sm" variant="secondary" onClick={() => onChange({ mode: 'editing', previous: value.decision })}>
                <Pencil size={16} aria-hidden="true" /> Edytuj
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
                <RotateCcw size={16} aria-hidden="true" /> Cofnij nadpisanie
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
