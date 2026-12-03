'use client'

/**
 * The bhusku account (Clerk) for the whole site, with the edU pack state
 * (EduProvider) that the nav, account page and app links share. The same
 * account and session work in every app on *.bhusku.com.
 */
import type { ReactNode } from 'react'
import { ClerkProvider } from '@clerk/react'
import { CLERK_PUBLISHABLE_KEY } from '@/lib/site'
import { EduProvider } from './EduGate'

export const clerkAppearance = {
  variables: {
    colorPrimary: '#7C6FE0',
    colorText: '#13111E',
    colorTextSecondary: '#4B5275',
    borderRadius: '10px',
    fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
  },
  elements: {
    card: { boxShadow: 'none', border: '1px solid #EFEBFF' },
    footer: { background: 'transparent' },
  },
}

export function AccountProvider({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      appearance={clerkAppearance}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/account"
      signUpFallbackRedirectUrl="/account"
      afterSignOutUrl="/"
    >
      <EduProvider>{children}</EduProvider>
    </ClerkProvider>
  )
}
