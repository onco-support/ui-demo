import test from 'node:test'
import assert from 'node:assert/strict'
import { orderByFirstQuote, reportIndex } from '../frontend/src/renderer/src/services/quotes.ts'
import { request } from '../frontend/src/renderer/src/services/http.ts'

test('5 words per virtual row, including mixed whitespace and repeated words', () => {
  const text = 'Ala ma\n\nkota i psa.\r\nAla ma dwa koty.'
  const index = reportIndex(text)
  const span = index.decode({ startLine: 1, startWord: 5, endLine: 2, endWord: 1 }, 'test')
  assert.equal(text.slice(span.startOffset, span.endOffset), 'psa.\r\nAla')
  assert.deepEqual(index.decode(index.encode(span), 'test'), span)
  assert.equal(index.decode({ startLine: 1, startWord: 6, endLine: 2, endWord: 1 }, 'test'), null)
  const partial = {
    startOffset: text.indexOf('koty'),
    endOffset: text.indexOf('koty') + 3,
    id: 'p'
  }
  assert.deepEqual(index.decode(index.encode(partial), 'p'), partial)
})

test('history keeps three words per side and exact emphasis even inside a token', () => {
  const text = 'Przed: w  segmencie\nVI 12mm, a w IV 14mm.'
  const index = reportIndex(text)
  const startOffset = text.indexOf('12')
  assert.deepEqual(index.context({ id: 'middle', startOffset, endOffset: startOffset + 2 }), {
    before: '… w  segmencie\nVI ', quote: '12', after: 'mm, a w IV …'
  })
  assert.deepEqual(index.context({ id: 'first', startOffset: 0, endOffset: 6 }), {
    before: '', quote: 'Przed:', after: ' w  segmencie\nVI …'
  })
  assert.deepEqual(index.context({ id: 'last', startOffset: text.indexOf('14'), endOffset: text.length }), {
    before: '… a w IV ', quote: '14mm.', after: ''
  })
})

test('study and summary keep sections, use the earliest mention, and place unquoted rows last', () => {
  const rows = [
    ['B', 'target', [17]], ['C', 'target', []], ['F', 'nontarget', []],
    ['E', 'nontarget', [31]], ['D', 'nontarget', [0]], ['A', 'target', [55, 10]]
  ].map(([lesionId, type, offsets]) => ({ lesionId, type, sourceSpans: offsets.map(startOffset => ({ startOffset })) }))
  for (const input of [rows, [...rows].reverse()]) {
    const result = orderByFirstQuote(input, rows)
    assert.equal(result.map(row => row.lesionId).join(''), 'ABCDEF')
    assert.equal(result[0].sourceSpans[0].startOffset, 55)
  }
  assert.equal(rows[0].lesionId, 'B')
})

test('both branch-24 validation envelopes reject the save with Polish errors', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch')
  for (const [status, message, pattern] of [
    [422, 'At most 2 target lesions per organ are allowed.', /maksymalnie 2/],
    [400, 'RECIST 1.1 allows a maximum of 2 target lesions per organ (X)', /maksymalnie 2/],
    [400, 'RECIST 1.1 allows a maximum of 5 target lesions at baseline', /maksymalnie 5/]
  ]) {
    mock.mock.mockImplementation(async () => Response.json({ error: { message } }, { status }))
    await assert.rejects(request('/timepoints/test/lesions', 'POST', {}), pattern)
  }
})
