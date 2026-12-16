import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { adminSession } from '@/lib/auth'
import { ClinicalWorkspace } from './clinical-workspace'

export default async function Page() {
  const session = await adminSession(await headers())
  if (!session) redirect('/login')
  return <ClinicalWorkspace expiresAt={session.expiresAt.getTime()} />
}
