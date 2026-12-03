'use client'

/**
 * The signed-in bhusku home: every app in one place, the plan, and account
 * settings. Apps share this account's session, so "Open" lands signed in.
 */
import { useState } from 'react'
import Link from 'next/link'
import { useAuth, useClerk, useUser, UserProfile, RedirectToSignIn } from '@clerk/react'
import { AccountProvider } from './AccountProvider'
import { BhuskuMark } from '@/components/Logo'
import { PRODUCTS, EDU_PACK, EDU_OFFER_YEARLY_PCT, EDU_OFFER_ENDS_LABEL } from '@/lib/site'

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

function Home() {
  const { isLoaded, isSignedIn } = useAuth()
  const { user } = useUser()
  const { signOut } = useClerk()
  const [tab, setTab] = useState<'apps' | 'settings'>('apps')

  if (!isLoaded) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-32">
        <BhuskuMark size={40} />
        <span className="text-[13px] font-semibold text-[#9A95BC]">Loading your account...</span>
      </div>
    )
  }
  if (!isSignedIn) return <RedirectToSignIn />

  const first = user?.firstName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'there'

  return (
    <div className="mx-auto max-w-[1080px] px-6 py-12 sm:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A95BC]">Your bhusku account</p>
          <h1 className="mt-2 text-[clamp(26px,3.5vw,34px)] font-extrabold tracking-[-0.7px] text-[#13111E]">Hello, {first}</h1>
          <p className="mt-1 text-[14px] text-[#4B5275]">{user?.primaryEmailAddress?.emailAddress}</p>
        </div>
        <div className="flex gap-2 rounded-[12px] border border-[#EFEBFF] bg-white p-1">
          {(['apps', 'settings'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-[9px] px-4 py-2 text-[13px] font-bold ${tab === t ? 'bg-[#13111E] text-white' : 'text-[#4B5275] hover:text-[#7C6FE0]'}`}
            >
              {t === 'apps' ? 'Apps' : 'Account settings'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'apps' ? (
        <>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map(p => (
              <div
                key={p.name}
                className={`flex flex-col rounded-[18px] border bg-white p-6 ${p.status === 'live' ? 'border-[#E8E4FF]' : 'border-dashed border-[#E0D9F5] bg-white/60'}`}
              >
                <div className="flex items-center gap-3">
                  <BhuskuMark size={38} />
                  <span className="text-[19px] font-black tracking-[-0.4px] text-[#13111E]">
                    {p.base}<span className="text-[#685DBC]">U</span>
                  </span>
                </div>
                <p className="mt-3 flex-1 text-[13.5px] leading-[1.65] text-[#4B5275]">{p.tagline}</p>
                {p.appHref ? (
                  <a href={p.appHref} className="mt-5 block no-underline">
                    <button className="w-full rounded-[10px] bg-[#13111E] px-4 py-2.5 text-[13.5px] font-bold text-white">Open {p.name}</button>
                  </a>
                ) : (
                  <span className="mt-5 block rounded-[10px] bg-[#FFF6E5] px-4 py-2.5 text-center text-[13px] font-bold text-[#B7791F]">Coming soon</span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-5 rounded-[20px] bg-[#13111E] p-7 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B3A9FF]">Your plan</p>
              <p className="mt-1.5 text-[18px] font-bold">Free plans in each app</p>
              <p className="mt-1 max-w-[520px] text-[13.5px] leading-[1.7] text-[#C4C0E8]">
                The ed<span className="text-[#B3A9FF]">U</span> pack unlocks every app on one subscription: {inr(EDU_PACK.offerYearlyINR)}/year
                (inaugural offer, {EDU_OFFER_YEARLY_PCT}% off, until {EDU_OFFER_ENDS_LABEL}) or {inr(EDU_PACK.offerMonthlyINR)}/month.
              </p>
            </div>
            <Link href="/#edu-pack" className="shrink-0 no-underline">
              <button className="rounded-[10px] bg-white px-5 py-3 text-[14px] font-bold text-[#13111E]">See the edU pack</button>
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-10 flex justify-center">
          <UserProfile routing="hash" />
        </div>
      )}

      <div className="mt-10 text-center">
        <button type="button" onClick={() => signOut({ redirectUrl: '/' })} className="text-[13px] font-semibold text-[#9A95BC] hover:text-[#7C6FE0]">
          Sign out of all bhusku apps
        </button>
      </div>
    </div>
  )
}

export function AccountHome() {
  return (
    <AccountProvider>
      <Home />
    </AccountProvider>
  )
}
