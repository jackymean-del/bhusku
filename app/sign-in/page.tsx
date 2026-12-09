import type { Metadata } from 'next'
import { AuthScreen } from '@/components/account/AuthScreen'

export const metadata: Metadata = {
  title: { absolute: 'Sign in to bhusku' },
  description: 'Sign in to your bhusku account - one account for schedU, formU, revU, execU and more.',
  alternates: { canonical: '/sign-in' },
}

export default function SignInPage() {
  return <AuthScreen mode="in" />
}
