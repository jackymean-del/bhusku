'use client'

/** Where Google and single sign-on send people back: Clerk finishes signing in here, then moves on. */
import { AuthenticateWithRedirectCallback } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'

export function SsoCallback() {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAF9F5]">
      <BhuskuMark size={40} animate />
      <span className="text-[13px] font-semibold text-[#9A95BC]">Signing you in...</span>
      <AuthenticateWithRedirectCallback signInFallbackRedirectUrl="/account" signUpFallbackRedirectUrl="/account" signInUrl="/sign-in" signUpUrl="/sign-up" />
    </div>
  )
}
