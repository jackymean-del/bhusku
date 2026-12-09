import type { Metadata } from 'next'
import { AuthScreen } from '@/components/account/AuthScreen'

export const metadata: Metadata = {
  title: { absolute: 'Create your bhusku account' },
  description: 'Create a bhusku account - one account for schedU, formU, revU, execU and more.',
  alternates: { canonical: '/sign-up' },
}

export default function SignUpPage() {
  return <AuthScreen mode="up" />
}
