'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react'
import { authClient, sessionExpiry } from '@/lib/auth-client'

const field = 'h-12 w-full rounded-xl border border-brand-accent/50 bg-surface-card pl-11 pr-3 text-base text-text-primary transition-colors placeholder:text-text-muted/80 focus:border-brand-primary focus:ring-2 focus:ring-brand-accent/25 focus:outline-none'

export function LoginForm() {
  const [ready, setReady] = useState(false)
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => setReady(true), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    setShow(false)
    try {
      const { error } = await authClient.$fetch('/sign-in/admin', {
        method: 'POST',
        body: { login: form.get('login'), password: form.get('password') }
      })
      if (error) {
        if (error.status === 429) setError('Zbyt wiele prób. Spróbuj ponownie za minutę.')
        else if (error.status === 401 || error.status === 400) setError('Nieprawidłowy login lub hasło.')
        else setError('Logowanie jest chwilowo niedostępne. Spróbuj ponownie później.')
      } else if (!(await sessionExpiry())) {
        setError('Przeglądarka nie zapisała sesji. Otwórz stronę w osobnej karcie i zezwól na pliki cookie.')
      } else {
        window.location.replace('/' + window.location.hash)
        return
      }
    } catch {
      setError('Nie udało się połączyć z serwerem. Spróbuj ponownie.')
    }
    setPending(false)
  }

  return (
    <form action="/api/auth/sign-in/admin" method="post" onSubmit={submit} className="flex flex-col gap-5" aria-busy={pending}>
      <div className="flex flex-col gap-2">
        <label className="font-semibold" htmlFor="login">Login</label>
        <div className="relative flex items-center">
          <UserRound size={19} strokeWidth={1.75} className="pointer-events-none absolute left-4 text-text-muted" aria-hidden="true" />
          <input id="login" name="login" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Wpisz login" className={field} required maxLength={64} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="font-semibold" htmlFor="password">Hasło</label>
        <div className="relative flex items-center">
          <LockKeyhole size={18} strokeWidth={1.75} className="pointer-events-none absolute left-4 text-text-muted" aria-hidden="true" />
          <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Wpisz hasło" className={`${field} pe-12`} required maxLength={256} />
          <button type="button" className="absolute right-1 flex size-10 cursor-pointer items-center justify-center rounded-lg text-text-muted hover:bg-surface-page hover:text-brand-dark" onClick={() => setShow(!show)} aria-label={show ? 'Ukryj hasło' : 'Pokaż hasło'}>
            {show ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-status-error">{error}</p>}
      <button type="submit" disabled={!ready || pending} className="flex h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-brand-primary-strong text-base font-semibold text-surface-card transition-colors hover:bg-brand-dark disabled:cursor-wait">
        {pending ? <>Logowanie… <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /></> : <>Zaloguj się <ArrowRight size={19} aria-hidden="true" /></>}
      </button>
    </form>
  )
}
