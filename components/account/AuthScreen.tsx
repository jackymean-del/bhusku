'use client'

/**
 * bhusku sign-in / sign-up: one account for every app. The form is on the
 * left; the right side shows what the account opens. The form is bhusku's
 * own (BhuskuAuthForm), the same one every app uses.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BhuskuMark } from '@/components/Logo'
import { PRODUCTS } from '@/lib/site'
import { BhuskuAuthForm } from './BhuskuAuthForm'

function AppsPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-[#13111E] p-12 text-white lg:flex lg:flex-col lg:justify-center">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#7C6FE0]/35 blur-3xl" />
      <div className="relative max-w-[440px]">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B3A9FF]">One bhusku account</p>
        <h2 className="mt-3 text-[34px] font-extrabold leading-[1.1] tracking-[-0.8px]">
          Sign in once. <span className="text-[#B3A9FF]">Every app is ready.</span>
        </h2>
        <p className="mt-4 text-[15px] leading-[1.75] text-[#C4C0E8]">
          The same sign-in opens schedU, formU, revU, execU and each new app as it launches.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          {PRODUCTS.map(p => (
            <div key={p.name} className={`rounded-[14px] px-4 py-3 ${p.status === 'live' ? 'bg-white/[0.08]' : 'border border-dashed border-white/20'}`}>
              <div className="leading-tight">
                <div className="text-[17px] font-black tracking-[-0.5px]">{p.base}<span className="text-[#B3A9FF]">U</span></div>
                <div className={`text-[10.5px] font-semibold uppercase tracking-wide ${p.status === 'live' ? 'text-[#6EE7A0]' : 'text-[#E8B54A]'}`}>
                  {p.status === 'live' ? 'Live' : 'Coming soon'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * What the link brings: an email to fill in (?email=, from a welcome email),
 * and where to go once signed in (?redirect_url=, only a bhusku address).
 */
function useLinkParams(): { email: string; home: string } | null {
  const [v, setV] = useState<{ email: string; home: string } | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const email = q.get('email') || ''
    let home = '/account'
    try {
      const u = new URL(q.get('redirect_url') || '', window.location.origin)
      if (u.protocol === 'https:' && (u.hostname === 'bhusku.com' || u.hostname.endsWith('.bhusku.com'))) home = u.href
      else if (u.origin === window.location.origin && u.pathname !== window.location.pathname) home = u.pathname + u.search + u.hash
    } catch {
      /* no usable address: the account home */
    }
    setV({ email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '', home })
  }, [])
  return v
}

function Form({ mode }: { mode: 'in' | 'up' }) {
  const link = useLinkParams()
  // Wait for the link, so the form starts with its email filled in.
  if (!link) return null
  const keep = link.home === '/account' ? '' : `?redirect_url=${encodeURIComponent(link.home)}`
  return <BhuskuAuthForm mode={mode} home={link.home} initialEmail={link.email} signInHref={`/sign-in${keep}`} signUpHref={`/sign-up${keep}`} />
}

export function AuthScreen({ mode }: { mode: 'in' | 'up' }) {
  return (
      <div className="grid min-h-screen bg-[#FAF9F5] lg:grid-cols-2">
        <div className="flex flex-col px-6 py-8 sm:px-12">
          <Link href="/" className="flex items-center gap-2.5 no-underline">
            <BhuskuMark size={32} />
            <span className="text-[19px] font-extrabold tracking-[-0.4px] text-[#13111E]">bhusku</span>
          </Link>
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10">
            <div className="text-center">
              <h1 className="text-[26px] font-extrabold tracking-[-0.6px] text-[#13111E]">
                {mode === 'up' ? 'Create your bhusku account' : 'Sign in to bhusku'}
              </h1>
              <p className="mt-1.5 text-[14px] text-[#4B5275]">One account for schedU, formU, revU, execU and more.</p>
            </div>
            <Form mode={mode} />
          </div>
          <p className="text-center text-[12px] text-[#9A95BC]">
            By continuing you agree to our <Link href="/terms" className="text-[#7C6FE0] no-underline">Terms</Link> and{' '}
            <Link href="/privacy" className="text-[#7C6FE0] no-underline">Privacy Policy</Link>.
          </p>
        </div>
        <AppsPanel />
      </div>
  )
}
