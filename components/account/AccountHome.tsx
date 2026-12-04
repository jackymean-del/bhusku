'use client'

/**
 * The signed-in bhusku home: every app in one place, the plan, and account
 * settings. Apps share this account's session, so "Open" lands signed in.
 */
import { Component, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useAuth, useClerk, useUser, UserProfile } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'
import { PRODUCTS } from '@/lib/site'
import { EduPlan } from './EduPlan'
import { useEdu } from './EduGate'
import { OwnerPanel } from './OwnerPanel'
import { DataPage } from './data/DataPage'

function Home() {
  const { isLoaded, isSignedIn } = useAuth()
  const { user } = useUser()
  const { signOut } = useClerk()
  const { openApp, status } = useEdu()
  const [tab, setTab] = useState<'apps' | 'data' | 'owner' | 'settings'>('apps')
  const team = status?.source === 'team'
  // bhusku.com/account?tab=owner opens the owner panel straight away; ?tab=data the directory.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('tab')
    if (team && want === 'owner') setTab('owner')
    if (want === 'data') setTab('data')
  }, [team])

  if (!isLoaded) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-32">
        <BhuskuMark size={40} />
        <span className="text-[13px] font-semibold text-[#9A95BC]">Loading your account...</span>
      </div>
    )
  }
  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-[460px] px-6 py-24 text-center">
        <BhuskuMark size={44} />
        <h1 className="mt-5 text-[24px] font-extrabold tracking-[-0.5px] text-[#13111E]">Sign in to see your apps</h1>
        <p className="mt-2 text-[14px] text-[#4B5275]">One bhusku account opens schedU, formU, revU, execU and your edU pack.</p>
        <Link href="/sign-in" className="mt-6 inline-block rounded-[10px] bg-[#13111E] px-6 py-3 text-[14px] font-bold text-white no-underline">
          Sign in
        </Link>
      </div>
    )
  }

  const first = user?.firstName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'there'

  return (
    <div className="mx-auto max-w-[1080px] px-6 py-12 sm:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A95BC]">Your bhusku account</p>
          <h1 className="mt-2 text-[clamp(26px,3.5vw,34px)] font-extrabold tracking-[-0.7px] text-[#13111E]">Hello, {first}</h1>
        </div>
        <div className="flex gap-2 rounded-[12px] border border-[#EFEBFF] bg-white p-1">
          {(team ? (['apps', 'data', 'owner', 'settings'] as const) : (['apps', 'data', 'settings'] as const)).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-[9px] px-4 py-2 text-[13px] font-bold ${tab === t ? 'bg-[#13111E] text-white' : 'text-[#4B5275] hover:text-[#7C6FE0]'}`}
            >
              {t === 'apps' ? 'Apps' : t === 'data' ? 'Directory' : t === 'owner' ? 'Owner panel' : 'Account settings'}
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
                  <button
                    type="button"
                    onClick={() => openApp(p.appHref!, p.name)}
                    className="mt-5 w-full rounded-[10px] bg-[#13111E] px-4 py-2.5 text-[13.5px] font-bold text-white"
                  >
                    Open {p.name}
                  </button>
                ) : (
                  <span className="mt-5 block rounded-[10px] bg-[#FFF6E5] px-4 py-2.5 text-center text-[13px] font-bold text-[#B7791F]">Coming soon</span>
                )}
              </div>
            ))}
          </div>

          <EduPlan />
        </>
      ) : tab === 'data' ? (
        <DataPage />
      ) : tab === 'owner' && team ? (
        <OwnerPanel />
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

// If anything on the page fails, say so instead of leaving it blank.
class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' }
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-[520px] px-6 py-24 text-center">
        <h1 className="text-[22px] font-extrabold text-[#13111E]">This page did not load properly</h1>
        <p className="mt-2 text-[14px] text-[#4B5275]">Please refresh. If it keeps happening, write to hello@bhusku.com with this note:</p>
        <code className="mt-4 block rounded-[10px] bg-white p-3 text-[12px] text-[#9A4B4B]">{this.state.error}</code>
      </div>
    )
  }
}

export function AccountHome() {
  return (
    <Boundary>
      <Home />
    </Boundary>
  )
}
