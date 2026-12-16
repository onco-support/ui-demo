import { toNextJsHandler } from 'better-auth/next-js'
import { adminSession, auth, authConfigured, trustedRequest } from '@/lib/auth'

const handlers = toNextJsHandler(auth)

export async function POST(request: Request) {
  const { pathname } = new URL(request.url)
  if (pathname !== '/api/auth/sign-in/admin' && pathname !== '/api/auth/sign-out') {
    return new Response(null, { status: 404 })
  }
  if (!trustedRequest(request.headers)) return new Response(null, { status: 403 })
  if (!authConfigured) return new Response(null, { status: 503 })
  if (pathname === '/api/auth/sign-in/admin') {
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
      return new Response(null, { status: 415 })
    }
    if (Number(request.headers.get('content-length')) > 4096) return new Response(null, { status: 413 })
  }
  return handlers.POST(request)
}

export async function GET(request: Request) {
  if (new URL(request.url).pathname !== '/api/auth/status') return new Response(null, { status: 404 })
  const session = await adminSession(request.headers)
  return Response.json({ expiresAt: session?.expiresAt.getTime() ?? null })
}
