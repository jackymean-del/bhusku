import type { Metadata } from 'next'
import { SsoCallback } from '@/components/account/SsoCallback'

export const metadata: Metadata = { title: 'Signing you in', robots: { index: false, follow: false } }

export default function SsoCallbackPage() {
  return <SsoCallback />
}
