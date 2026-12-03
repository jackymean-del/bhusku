import type { Metadata } from 'next'
import { AuthScreen } from '@/components/account/AuthScreen'

export const metadata: Metadata = {
  title: 'Create your account',
  description: 'Create a bhusku account - one account for schedU, formU, revU, execU and more.',
  alternates: { canonical: '/sign-up' },
  robots: { index: false, follow: true },
}

export default function SignUpPage() {
  return <AuthScreen mode="up" />
}
