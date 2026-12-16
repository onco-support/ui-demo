import Image from 'next/image'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { adminSession } from '@/lib/auth'
import logo from '@/frontend/src/renderer/src/assets/logo.svg'
import microscopy from '@/frontend/src/renderer/src/assets/microscopy.webp'
import { LoginForm } from './login-form'

export const metadata = { title: 'Logowanie – Onco Support' }

export default async function LoginPage() {
  if (await adminSession(await headers())) redirect('/')
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-surface-page px-5 py-8 text-text-primary">
      <Image src={microscopy} alt="" fill priority className="-z-10 object-cover object-[78%_center] sm:object-center" />
      <section aria-labelledby="login-title" className="w-full max-w-[424px] rounded-3xl border border-surface-card bg-surface-card/95 px-6 py-8 shadow-[0_18px_65px_-16px_color-mix(in_srgb,var(--color-brand-primary)_36%,transparent)] sm:px-10 sm:py-10">
        <div className="flex flex-col gap-7">
          <div className="flex flex-col items-center gap-5 text-center">
            <Image src={logo} alt="Onco Support" width={120} height={68} priority />
            <div className="flex flex-col gap-1.5">
              <h1 id="login-title" className="text-3xl font-semibold tracking-tight">Logowanie</h1>
              <p className="text-pretty text-[15px] text-text-muted">Zaloguj się, aby przejść do panelu badań.</p>
            </div>
          </div>
          <LoginForm />
          <div className="flex items-center justify-center gap-2 text-sm text-text-muted">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>Dostęp tylko dla osób uprawnionych</span>
          </div>
        </div>
      </section>
    </main>
  )
}
