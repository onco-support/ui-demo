import { useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '../ui/Button'

const fields = [
  ['Target', ['CR', 'PR', 'SD', 'PD', 'NE']],
  ['Non-target', ['CR', 'Non-CR / Non-PD', 'PD', 'NE']],
  ['Nowe zmiany', ['Tak', 'Nie', 'NE']],
  ['Ocena ogólna', ['CR', 'PR', 'SD', 'PD', 'NE', 'Non-CR / Non-PD']]
] as const

export function DoctorAssessment() {
  const [values, setValues] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  async function copy() {
    const text = fields.map(([name]) => `${name}: ${values[name] || 'nie podano'}`).join('\n')
    try {
      await navigator.clipboard.writeText(`Ocena lekarza\n${text}`)
      setMessage('Skopiowano ocenę.')
    } catch {
      setMessage('Brak dostępu do schowka. Skopiuj wartości ręcznie.')
    }
  }
  return (
    <fieldset className="rounded-lg border border-brand-accent/30 p-3 text-xs">
      <legend className="px-1 font-semibold">Ocena lekarza</legend>
      <div className="grid grid-cols-2 gap-2">
        {fields.map(([name, options]) => (
          <label key={name} className="flex min-w-0 flex-col gap-1 text-text-muted">
            {name}
            <select
              value={values[name] || ''}
              onChange={(e) => {
                setValues({ ...values, [name]: e.target.value })
                setMessage('')
              }}
              className="h-8 w-full rounded-md border border-brand-accent/40 bg-surface-card px-1 text-sm text-text-primary"
            >
              <option value="">Wybierz</option>
              {options.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="my-2 leading-relaxed text-text-muted">
        Ocena nie jest zapisywana. Zapis wymaga poprawki backendu. Nie zmienia wyniku kalkulatora.
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={!Object.values(values).some(Boolean)}
        onClick={copy}
      >
        <Copy size={16} aria-hidden="true" /> Kopiuj ocenę
      </Button>
      <span role="status" className="ml-2">
        {message}
      </span>
    </fieldset>
  )
}
