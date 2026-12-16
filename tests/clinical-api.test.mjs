import assert from 'node:assert/strict'
import test from 'node:test'
import { backendOrigin, clinicalRequest, sendClinicalRequest } from '../lib/clinical-api.ts'

const prepare = (path, method = 'GET', data) => {
  const body = data === undefined ? undefined : JSON.stringify(data)
  return clinicalRequest(new Request('https://example.org/api/v1/' + path, {
    method, body,
    headers: body ? { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)) } : {}
  }), path.split('?')[0].split('/'))
}

test('remote connections use HTTPS, with an exception only for local loopback', () => {
  assert.equal(backendOrigin(), 'https://74.152.67.216')
  assert.equal(backendOrigin('http://127.0.0.1:8014/'), 'http://127.0.0.1:8014')
  for (const url of ['http://74.152.67.216', 'https://example.org/other', 'http://localhost.example.org', 'https://a:b@example.org']) {
    assert.throws(() => backendOrigin(url))
  }
})

test('limits requests to operations and arguments used by the clinical UI', async () => {
  assert.ok(await prepare('dashboard/timepoints?limit=100&page=2'))
  assert.ok(await prepare('timepoints/t1/summary'))
  assert.ok(await prepare('timepoints/t1/approve', 'PATCH'))
  assert.ok(await prepare('reports/r1/extract', 'POST'))
  assert.ok(await prepare('timepoints/t1/lesions/l2', 'DELETE'))
  assert.equal(await prepare('patients/p1', 'DELETE'), null)
  assert.equal(await prepare('dashboard/timepoints?limit=100&page=2&extra=1'), null)
  assert.equal(await prepare('reports/a/b'), null)
  assert.equal(await prepare('reports/..'), null)
  assert.equal(await prepare('reports/r1/extract', 'POST', { other: true }), null)
  assert.ok(await prepare('timepoints/t1', 'PATCH', { unequivocalProgression: true }))
  assert.equal(await prepare('timepoints/t1', 'PATCH', { unequivocalProgression: true, status: 'approved' }), null)
})

test('preserves quote coordinates and rejects invalid measurements and extra writable fields', async () => {
  const body = { name: 'Test', organ: 'Test', type: 'target', isLymphNode: false,
    longAxis: 12, shortAxis: null, isPresent: null, notEvaluated: false, verificationStatus: 'approved', notes: '',
    sourceSpans: [{ startLine: 1, endLine: 1, startWord: 1, endWord: 2, text: 'test 12' }] }
  const send = (overrides) => prepare('timepoints/t1/lesions', 'POST', { ...body, ...overrides })
  assert.deepEqual(JSON.parse((await send({})).body), body)
  for (const invalid of [{ patientId: 'p2' }, { longAxis: -1 }, { notEvaluated: true },
    { sourceSpans: [{ ...body.sourceSpans[0], endWord: 6 }] }]) assert.equal(await send(invalid), null)
})

test('forwards only an approved path and payload, without browser credentials or upstream cookies', async t => {
  const target = await prepare('lesions/l1', 'PATCH', { organ: 'Test' })
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, '/api/v1/lesions/l1')
    assert.equal(options.method, 'PATCH')
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    assert.deepEqual(options.headers, { Accept: 'application/json', 'Content-Type': 'application/json' })
    assert.deepEqual(JSON.parse(options.body), { organ: 'Test' })
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': 'ignored=true' } })
  })
  const response = await sendClinicalRequest(target)
  assert.equal(response.headers.has('set-cookie'), false)
  assert.match(response.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await response.json(), { ok: true })
})
