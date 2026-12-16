'use client'

import dynamic from 'next/dynamic'

const OncoSupport = dynamic(() => import('@/frontend/src/renderer/src/App'), { ssr: false })

export default function Page() {
  return <OncoSupport />
}
