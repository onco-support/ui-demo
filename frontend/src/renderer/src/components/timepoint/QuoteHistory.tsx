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
              tk.excerpts.map((excerpt, i) =>
                excerpt ? (
                  <blockquote key={i} className="mt-1 text-sm leading-normal wrap-anywhere text-text-muted">
                    {excerpt.before}<strong className="font-bold text-text-primary">{excerpt.quote}</strong>{excerpt.after}
                  </blockquote>
                ) : (
                  <p key={i} className="mt-1 text-text-muted">Nieprawidłowy zakres cytatu w API.</p>
                )
              )
            ) : (
              <p className="mt-1 text-text-muted">Brak cytatu</p>
            )}
          </li>
        ))}
      </ol>
    </details>
  )
}
