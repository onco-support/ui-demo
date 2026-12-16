'use client'

import { createAuthClient } from 'better-auth/react'

export const authClient = createAuthClient()

export async function sessionExpiry() {
  const { data } = await authClient.$fetch<{ expiresAt: number | null }>('/status', { cache: 'no-store' })
  return data?.expiresAt ?? null
}
