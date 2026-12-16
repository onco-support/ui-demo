import type { ObservationType, SourceSpan } from '../types/observation'

export function orderByFirstQuote<T extends { lesionId: string; type: ObservationType }>(
  rows: T[],
  observations: { lesionId: string; sourceSpans: Pick<SourceSpan, 'startOffset'>[] }[]
): T[] {
  const starts = new Map<string, number>()
  for (const { lesionId, sourceSpans } of observations) {
    for (const { startOffset } of sourceSpans) {
      starts.set(lesionId, Math.min(starts.get(lesionId) ?? Infinity, startOffset))
    }
  }
  const section = { target: 0, nontarget: 1, new: 2 }
  return [...rows].sort((a, b) => {
    if (a.type !== b.type) return section[a.type] - section[b.type]
    if (a.type === 'new') return 0
    const left = starts.get(a.lesionId) ?? Infinity
    const right = starts.get(b.lesionId) ?? Infinity
    return left === right ? a.lesionId.localeCompare(b.lesionId) : left - right
  })
}

export type Quote = {
  startLine: number
  startWord: number
  endLine: number
  endWord: number
  text?: string | null
}

// Branch 24: ai.display splits the entire report into virtual five-word lines, 1-based inclusive.
const width = 5
export function reportIndex(text: string) {
  const words = Array.from(text.matchAll(/\S+/gu), (m) => ({
    start: m.index,
    end: m.index + m[0].length
  }))
  function decode(q: Quote, id: string): SourceSpan | null {
    if ([q.startWord, q.endWord].some((x) => x < 1 || x > width)) return null
    const start = words[(q.startLine - 1) * width + q.startWord - 1]
    const end = words[(q.endLine - 1) * width + q.endWord - 1]
    if (!start || !end || end.end <= start.start) return null
    const excerpt = text.slice(start.start, end.end)
    const local = q.text ? excerpt.indexOf(q.text) : -1
    if (q.text && !q.text.trim()) return null
    if (q.text && local >= 0 && excerpt.lastIndexOf(q.text) === local) {
      const startOffset = start.start + local
      return { id, startOffset, endOffset: startOffset + q.text.length }
    }
    return { id, startOffset: start.start, endOffset: end.end }
  }
  function wordRange(span: SourceSpan) {
    const first = words.findIndex((w) => w.end > span.startOffset)
    let last = first
    while (last >= 0 && words[last + 1]?.start < span.endOffset) last++
    if (first < 0 || words[first].start >= span.endOffset)
      throw new Error('Zaznacz co najmniej jedno słowo opisu.')
    return { first, last }
  }
  function context(span: SourceSpan) {
    const { first, last } = wordRange(span)
    const start = Math.max(0, first - 3)
    const end = Math.min(words.length - 1, last + 3)
    return {
      before: (start > 0 ? '… ' : '') + text.slice(words[start].start, span.startOffset),
      quote: text.slice(span.startOffset, span.endOffset),
      after: text.slice(span.endOffset, words[end].end) + (end < words.length - 1 ? ' …' : '')
    }
  }
  function encode(span: SourceSpan): Quote {
    const { first, last } = wordRange(span)
    return {
      startLine: Math.floor(first / width) + 1,
      startWord: (first % width) + 1,
      endLine: Math.floor(last / width) + 1,
      endWord: (last % width) + 1,
      text: text.slice(span.startOffset, span.endOffset).trim()
    }
  }
  return { decode, encode, context }
}
