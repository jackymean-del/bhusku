'use client'

/**
 * Before an app opens, the account must have chosen: the 7-day free trial or
 * the edU pack. Once the trial is used (or a pack has lapsed) the choice is
 * the pack or the Free plan. Every "Open" on bhusku.com goes through openApp.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'
import { EDU_PACK } from '@/lib/site'

export type EduStatus = {
  active: boolean
  source?: 'team' | 'owner' | 'member' | 'trial'
  kind?: 'personal' | 'institution'
  institution?: string
  interval?: 'yearly' | 'monthly'
  status?: string
  offer?: boolean
  currentPeriodEnd?: string
  accessUntil?: string
  trialEnds?: string
  trialEnded?: string
  trialAvailable?: boolean
  manual?: boolean
  enabled?: boolean
  apps?: string[]
}

type Api = (path: string, init?: RequestInit) => Promise<any> // eslint-disable-line @typescript-eslint/no-explicit-any

type Ctx = {
  status: EduStatus | null
  refresh: () => Promise<void>
  api: Api
  openApp: (href: string, name: string) => void
}

const EduContext = createContext<Ctx | null>(null)

export function useEdu(): Ctx {
  const c = useContext(EduContext)
  if (!c) throw new Error('useEdu outside EduProvider')
  return c
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

export function EduProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, getToken } = useAuth()
  const [status, setStatus] = useState<EduStatus | null>(null)
  const [pending, setPending] = useState<{ href: string; name: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const api = useCallback<Api>(
    async (path, init) => {
      const token = await getToken()
      const res = await fetch(`/api/v1${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error || body?.message || 'Something went wrong. Please try again.')
      return body
    },
    [getToken],
  )

  const refresh = useCallback(async () => {
    try {
      setStatus(await api('/edu/status'))
    } catch {
      setStatus({ active: false })
    }
  }, [api])

  useEffect(() => {
    if (isSignedIn) refresh()
    else setStatus(null)
  }, [isSignedIn, refresh])

  const openApp = useCallback(
    (href: string, name: string) => {
      if (!isSignedIn) {
        window.location.href = `/sign-in`
        return
      }
      if (status?.active) {
        window.location.href = href
        return
      }
      setError('')
      setPending({ href, name })
    },
    [isSignedIn, status],
  )

  // Sent here by an app (bhusku.com/account?choose=schedU&next=...): ask at once.
  useEffect(() => {
    if (!status || status.active) return
    const q = new URLSearchParams(window.location.search)
    const next = q.get('next')
    if (next && /^https:\/\/([a-z0-9-]+\.)*bhusku\.com(\/|$)/.test(next)) setPending({ href: next, name: q.get('choose') || 'the app' })
  }, [status])

  const startTrial = async () => {
    if (!pending) return
    setBusy(true)
    setError('')
    try {
      await api('/edu/trial', { method: 'POST' })
      window.location.href = pending.href
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the trial.')
      setBusy(false)
      refresh()
    }
  }

  const goPay = () => {
    setPending(null)
    if (window.location.pathname !== '/account') {
      window.location.href = '/account#edu-plan'
      return
    }
    document.getElementById('edu-plan')?.scrollIntoView({ behavior: 'smooth' })
  }

  const firstTime = !!status?.trialAvailable

  return (
    <EduContext.Provider value={{ status, refresh, api, openApp }}>
      {children}
      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose how to continue"
          className="fixed inset-0 z-[500] grid place-items-center bg-[#13111E]/60 px-4"
          onClick={e => e.target === e.currentTarget && !busy && setPending(null)}
        >
          <div className="w-full max-w-[520px] rounded-[22px] bg-white p-7 shadow-2xl sm:p-8">
            <BhuskuMark size={40} />
            <h2 className="mt-4 text-[22px] font-extrabold tracking-[-0.5px] text-[#13111E]">
              {firstTime ? `Before you open ${pending.name}` : 'Your free trial has ended'}
            </h2>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-[#4B5275]">
              {firstTime
                ? 'Choose how to start. Either way every bhusku app opens with the same account.'
                : 'Take the edU pack to keep every feature, or carry on with the Free plan. Nothing you made is deleted.'}
            </p>
            <div className="mt-6 grid gap-3">
              {firstTime && (
                <button
                  type="button"
                  onClick={startTrial}
                  disabled={busy}
                  className="rounded-[14px] border-2 border-[#13111E] bg-[#13111E] px-5 py-4 text-left text-white disabled:opacity-60"
                >
                  <span className="block text-[15px] font-bold">{busy ? 'Starting your trial...' : 'Start 7-day free trial'}</span>
                  <span className="mt-0.5 block text-[13px] text-[#C4C0E8]">Every app at full features. No payment details.</span>
                </button>
              )}
              <button type="button" onClick={goPay} disabled={busy} className="rounded-[14px] border-2 border-[#E8E4FF] px-5 py-4 text-left hover:border-[#7C6FE0]">
                <span className="block text-[15px] font-bold text-[#13111E]">Get the edU pack</span>
                <span className="mt-0.5 block text-[13px] text-[#4B5275]">
                  {inr(EDU_PACK.offerYearlyINR)}/year or {inr(EDU_PACK.offerMonthlyINR)}/month (inaugural offer)
                </span>
              </button>
              {!firstTime && (
                <button
                  type="button"
                  onClick={() => (window.location.href = pending.href)}
                  className="rounded-[14px] border-2 border-[#F0EDFF] px-5 py-4 text-left hover:border-[#D9D3F5]"
                >
                  <span className="block text-[15px] font-bold text-[#13111E]">Continue with the Free plan</span>
                  <span className="mt-0.5 block text-[13px] text-[#4B5275]">The essentials of each app.</span>
                </button>
              )}
            </div>
            {error && <p className="mt-4 text-[13.5px] text-[#B4232C]">{error}</p>}
            <button type="button" onClick={() => setPending(null)} disabled={busy} className="mt-5 text-[13px] font-semibold text-[#9A95BC] hover:text-[#13111E]">
              Not now
            </button>
          </div>
        </div>
      )}
    </EduContext.Provider>
  )
}
