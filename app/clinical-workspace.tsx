'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import useSWR from 'swr'
import { authClient, sessionExpiry } from '@/lib/auth-client'

const OncoSupport = dynamic(() => import('@/frontend/src/renderer/src/App'), { ssr: false })
const channelName = 'onco-session'

function leave() {
  document.body.hidden = true
  window.location.replace('/login')
}

export function ClinicalWorkspace({ expiresAt }: { expiresAt: number }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const { data } = useSWR('/api/auth/status', sessionExpiry, {
    fallbackData: expiresAt, refreshInterval: 60000, revalidateOnMount: false
  })

  useEffect(() => {
    if (!data) return leave()
    const expiry = window.setTimeout(leave, Math.max(0, data - Date.now()))
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelName) : null
    channel?.addEventListener('message', leave)
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      window.clearTimeout(expiry)
      channel?.close()
      window.removeEventListener('pageshow', restore)
    }
  }, [data])

  async function signOut() {
    setPending(true)
    setError(false)
    try {
      const { error } = await authClient.signOut()
      if (error) throw new Error()
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(channelName)
        channel.postMessage('logout')
        channel.close()
      }
      leave()
    } catch {
      setError(true)
      setPending(false)
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-surface-page text-text-primary">
      <header className="shrink-0 border-b border-brand-accent/25 bg-surface-card px-4 py-2 text-brand-dark">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="text-base font-semibold tracking-tight">Onco Support</span>
          <div className="flex items-center gap-3">
            {error && <span role="alert" className="text-status-error">Nie wylogowano. Spróbuj ponownie.</span>}
            <button type="button" onClick={signOut} disabled={pending} className="flex h-8 cursor-pointer items-center gap-2 font-medium text-brand-primary hover:text-brand-dark">
              <LogOut size={16} aria-hidden="true" /> Wyloguj się
            </button>
          </div>
        </div>
      </header>
      <div className="min-h-0 flex-1"><OncoSupport /></div>
    </div>
  )
}
