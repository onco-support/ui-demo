import { z } from 'zod'

export function backendOrigin(value = 'https://74.152.67.216') {
  const url = new URL(value)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('HTTPS required')
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('Expected an API origin')
  return url.origin
}

const identity = z.strictObject({
  name: z.string().trim().min(1).max(500),
  organ: z.string().trim().min(1).max(200),
  type: z.enum(['target', 'nontarget', 'new']),
  isLymphNode: z.boolean()
})
const span = z.strictObject({
  startLine: z.int().positive(), startWord: z.int().min(1).max(5),
  endLine: z.int().positive(), endWord: z.int().min(1).max(5),
  text: z.string().max(100000)
}).refine(q => q.endLine > q.startLine || (q.endLine === q.startLine && q.endWord >= q.startWord))
const axis = z.number().min(0).max(10000).nullable()
const measurements = z.strictObject({
  shortAxis: axis,
  longAxis: axis,
  isPresent: z.boolean().nullable(),
  notEvaluated: z.boolean(),
  verificationStatus: z.literal('approved'),
  notes: z.string().max(50000),
  sourceSpans: z.array(span).max(1000).optional()
})
const operations: [string, RegExp, z.ZodType?][] = [
  ['GET', /^patients\/[\w-]+(?:\/treatments)?$/],
  ['GET', /^treatments\/[\w-]+(?:\/timepoints)?$/],
  ['GET', /^timepoints\/[\w-]+(?:\/summary)?$/],
  ['GET', /^reports\/[\w-]+(?:\/latest-extraction)?$/],
  ['POST', /^reports\/[\w-]+\/extract$/],
  ['POST', /^extraction-jobs\/[\w-]+\/cancel$/],
  ['POST', /^timepoints\/[\w-]+\/evaluate$/],
  ['PATCH', /^timepoints\/[\w-]+\/approve$/],
  ['PATCH', /^timepoints\/[\w-]+$/, z.strictObject({ unequivocalProgression: z.boolean() })],
  ['PATCH', /^lesions\/[\w-]+$/, identity.partial().refine(fields => Object.keys(fields).length > 0)],
  ['POST', /^timepoints\/[\w-]+\/lesions$/, measurements.extend(identity.shape)],
  ['PATCH', /^timepoints\/[\w-]+\/lesions\/[\w-]+$/, measurements],
  ['DELETE', /^timepoints\/[\w-]+\/lesions\/[\w-]+$/]
]

export async function clinicalRequest(request: Request, segments: string[]) {
  if (segments.some(s => !/^[\w-]{1,128}$/.test(s))) return null
  const path = segments.join('/')
  const query = new URL(request.url).searchParams
  const { method } = request
  if (method === 'GET' && path === 'dashboard/timepoints') {
    const page = query.get('page')
    if (query.size !== 2 || query.get('limit') !== '100' || !page || !/^[1-9]\d{0,6}$/.test(page)) return null
    return { method, path: `/api/v1/${path}?limit=100&page=${page}` }
  }
  if (query.size) return null
  const match = operations.find(([verb, pattern]) => method === verb && pattern.test(path))
  if (!match) return null
  const schema = match[2]
  const target = { method, path: `/api/v1/${path}` }
  if (!schema) return !request.body || request.headers.get('content-length') === '0' ? target : null
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null
  const size = Number(request.headers.get('content-length'))
  if (!Number.isSafeInteger(size) || size <= 0 || size > 1024 * 1024) return null
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return null
  const fields = parsed.data as Record<string, unknown>
  if (fields.notEvaluated && (fields.shortAxis !== null || fields.longAxis !== null || fields.isPresent !== null)) return null
  return { ...target, body: JSON.stringify(fields) }
}

export async function sendClinicalRequest(target: { method: string; path: string; body?: string }) {
  const { method, path, body } = target
  const response = await fetch(backendOrigin(process.env.ONCO_API_URL) + path, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
    body
  })
  if (response.status === 204) return new Response(null, { status: 204 })
  if (response.status >= 500 || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Backend unavailable')
  }
  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' }
  })
}
