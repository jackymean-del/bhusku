'use client'

/**
 * "Sign in", or "Your account" once this browser is signed in to the bhusku
 * account. Clerk keeps a readable __client_uat cookie on bhusku.com (0 when
 * signed out, the sign-in time when signed in), so the marketing pages can
 * tell without loading Clerk itself.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'

export function signedInByCookie(cookie: string): boolean {
  return cookie
    .split(';')
    .map(c => c.trim())
    .some(c => {
      const [name, value] = c.split('=')
      return name.startsWith('__client_uat') && !!value && value !== '0'
    })
}

export function NavAccountLink({ className }: { className: string }) {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    try {
      setSignedIn(signedInByCookie(document.cookie))
    } catch {
      /* stays "Sign in" */
    }
  }, [])
  return signedIn ? (
    <Link href="/account" className={className}>Your account</Link>
  ) : (
    <Link href="/sign-in" className={className}>Sign in</Link>
  )
}
