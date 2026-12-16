import { ChevronLeft, ChevronRight, Unlink2 } from 'lucide-react'
import type { SourceSpan } from '../../types/observation'

interface QuoteControlsProps {
  spans: SourceSpan[]
  active: SourceSpan | undefined
  editing: boolean
  onFocus: (id: string) => void
  onRemove: (id: string) => void
}

const arrowClass = 'flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-brand-accent/20'

export function QuoteControls({ spans, active, editing, onFocus, onRemove }: QuoteControlsProps) {
  if (!editing && spans.length < 2) return null
  const index = active ? spans.indexOf(active) : -1
  const move = (step: number) => onFocus(spans[(index + step + spans.length) % spans.length].id)
  return (
    <div className="shrink-0 border-b border-brand-accent/20 bg-surface-page/60 px-2 py-1.5 text-xs text-brand-primary-strong">
      {!active ? (
        <p>Zaznacz tekst i kliknij +, aby przypiąć cytat.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-1" role="group" aria-label="Cytaty wybranej zmiany">
          <div className="flex items-center">
            {spans.length > 1 && (
              <button type="button" aria-label="Poprzedni cytat" className={arrowClass} onClick={() => move(-1)}>
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="h-7 cursor-pointer rounded-md px-1 font-medium hover:underline"
              title="Przewiń do cytatu"
              aria-live="polite"
              onClick={() => onFocus(active.id)}
            >
              {active.isMain ? 'Główny' : 'Dodatkowy'} {index + 1}/{spans.length}
            </button>
            {spans.length > 1 && (
              <button type="button" aria-label="Następny cytat" className={arrowClass} onClick={() => move(1)}>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {editing && (
            <button
              type="button"
              aria-label={`Odepnij cytat ${index + 1} z ${spans.length}`}
              className="flex h-7 cursor-pointer items-center gap-1 rounded-md hover:text-status-error"
              onClick={() => onRemove(active.id)}
            >
              <Unlink2 size={16} aria-hidden="true" /> Odepnij
            </button>
          )}
        </div>
      )}
    </div>
  )
}
