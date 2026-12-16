import type { Observation } from '../../types/observation'

export function QuoteHistory({ observation }: { observation: Observation }) {
  const quotes = observation.quotes
  if (!quotes?.length) return null
  return (
    <details className="rounded-lg border border-brand-accent/25 bg-surface-page/50 text-xs">
      <summary className="cursor-pointer p-3 font-semibold text-brand-primary">
        Historia cytatów ({quotes.length} TK)
      </summary>
      <ol className="max-h-60 divide-y divide-brand-accent/20 overflow-y-auto px-3 custom-scrollbar">
        {quotes.map((tk) => (
          <li key={tk.code} className="py-2">
            <div className="font-medium text-text-muted">
              {tk.code} · <time dateTime={tk.date}>{tk.date}</time>
            </div>
            {tk.excerpts.length ? (
              tk.excerpts.map((text, i) => (
                <blockquote
                  key={i}
                  className="mt-1 text-sm leading-snug wrap-anywhere text-text-primary"
                >
                  {text}
                </blockquote>
              ))
            ) : (
              <p className="mt-1 text-text-muted">Brak cytatu</p>
            )}
          </li>
        ))}
      </ol>
    </details>
  )
}
