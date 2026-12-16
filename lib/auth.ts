import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { APIError, createAuthEndpoint } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'
import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { z } from 'zod'

const lifetime = 30 * 60
const login = 'admin'
const password = process.env.ONCO_ADMIN_PASSWORD
const secret = process.env.BETTER_AUTH_SECRET
const baseURL = process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.V0_RUNTIME_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : undefined))

const trustedOrigins = [
  ...(process.env.NODE_ENV === 'development'
    ? [
        'http://localhost:3000',
        process.env.V0_RUNTIME_URL,
        process.env.V0_DEV_APP_URL,
        // This workspace currently provides the exact build origin only via its preview registration.
        process.env.V0_BUILD_URL ?? 'https://frontend-z-ui-demo-875f99b36172eb04.v0.build',
        process.env.V0_SANDBOX_URL
      ]
    : []),
  ...(process.env.NODE_ENV === 'production'
    ? [
        process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
        process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      ]
    : [])
].filter((url): url is string => Boolean(url)).map(url => new URL(url).origin)

export function trustedRequest(headers: Headers) {
  const origin = headers.get('origin')
  return Boolean(origin && (trustedOrigins.includes(origin) || (baseURL && new URL(baseURL).origin === origin)))
}

export const authConfigured = Boolean(
  secret && secret.trim().length >= 32 && password?.trim() && password.length <= 256 && secret !== password
)
export const clinicalAccessEnabled = authConfigured && (password?.trim().length ?? 0) >= 12

// Changing the configured credential invalidates previously issued stateless sessions.
const version = authConfigured
  ? createHmac('sha256', secret!).update('onco-admin:').update(password!).digest('base64url')
  : undefined
let passwordHash: Promise<string> | undefined
const signInAdmin = createAuthEndpoint('/sign-in/admin', {
  method: 'POST',
  body: z.strictObject({ login: z.string().trim().min(1).max(64), password: z.string().min(1).max(256) })
}, async (ctx) => {
  if (!authConfigured || !password) throw new APIError('SERVICE_UNAVAILABLE')
  passwordHash ??= hashPassword(password)
  const valid = await verifyPassword({ hash: await passwordHash, password: ctx.body.password })
  if (!valid || ctx.body.login !== login) throw new APIError('UNAUTHORIZED')

  const now = new Date()
  const user = { id: login, name: login, email: 'admin@onco.invalid', emailVerified: false, createdAt: now, updatedAt: now }
  await setSessionCookie(ctx, {
    user,
    session: {
      id: randomUUID(), userId: user.id, token: randomUUID(), createdAt: now, updatedAt: now,
      expiresAt: new Date(now.getTime() + lifetime * 1000)
    }
  }, false)
  return ctx.json({ success: true })
})

export const auth = betterAuth({
  baseURL,
  trustedOrigins,
  plugins: [{ id: 'onco-admin', endpoints: { signInAdmin } }],
  rateLimit: {
    enabled: true,
    customRules: { '/sign-in/admin': { window: 60, max: 5 } }
  },
  session: {
    expiresIn: lifetime,
    disableSessionRefresh: true,
    cookieCache: { enabled: true, strategy: 'jwe', maxAge: lifetime, refreshCache: false, version }
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Cross-site preview iframes need both attributes on every session cookie.
          defaultCookieAttributes: { sameSite: 'none' as const, secure: true }
        }
      }
    : {})
})

export async function adminSession(headers: Headers) {
  if (!authConfigured) return null
  const data = await auth.api.getSession({ headers })
  if (data?.user.id !== login || data.session.userId !== login || data.session.expiresAt.getTime() <= Date.now()) return null
  return data.session
}
