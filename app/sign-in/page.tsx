import type { Metadata } from 'next'
import { AuthScreen } from '@/components/account/AuthScreen'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your bhusku account - one account for schedU, formU, revU, execU and more.',
  alternates: { canonical: '/sign-in' },
  robots: { index: false, follow: true },
}

export default function SignInPage() {
  return <AuthScreen mode="in" />
}
