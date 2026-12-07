'use client'

/**
 * The right end of the nav, as the big app suites do it: an apps grid that
 * opens every bhusku app, then either "Sign in" or the account's avatar
 * (manage account, your apps and plan, sign out).
 */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth, UserButton } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'
import { PRODUCTS } from '@/lib/site'
import { useEdu } from './EduGate'
import { MyAppsButton } from './MyAppsButton'

/** The apps grid. Sits at the left of the nav, before the wordmark. */
export function AppsMenu({ align = 'left' }: { align?: 'left' | 'right' } = {}) {
  const [open, setOpen] = useState(false)
  const { openApp } = useEdu()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="bhusku apps"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${open ? 'bg-[#F1EEFF]' : 'hover:bg-[#F6F4FF]'}`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          {[3, 10, 17].flatMap(y => [3, 10, 17].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#13111E" />))}
        </svg>
      </button>
      {open && (
        <div className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} top-12 z-[210] w-[320px] rounded-[18px] border border-[#EFEBFF] bg-white p-4 shadow-[0_20px_60px_-20px_rgba(19,17,30,0.35)]`}>
          <div className="grid grid-cols-3 gap-1">
            {PRODUCTS.map(p => {
              const tile = (
                <>
                  <BhuskuMark size={36} />
                  <span className="mt-1.5 text-[13px] font-bold text-[#13111E]">
                    {p.base}<span className="text-[#685DBC]">U</span>
                  </span>
                  {p.status === 'soon' && <span className="text-[9.5px] font-bold uppercase tracking-wide text-[#B7791F]">Soon</span>}
                </>
              )
              return p.appHref ? (
                <a
                  key={p.name}
                  href={p.appHref}
                  onClick={e => {
                    e.preventDefault()
                    setOpen(false)
                    openApp(p.appHref!, p.name)
                  }}
                  className="flex flex-col items-center rounded-[12px] px-2 py-3 no-underline hover:bg-[#F6F4FF]"
                >
                  {tile}
                </a>
              ) : (
                <div key={p.name} className="flex flex-col items-center rounded-[12px] px-2 py-3 opacity-60">
                  {tile}
                </div>
              )
            })}
          </div>
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="mt-3 block rounded-[10px] bg-[#FAF9F5] px-4 py-2.5 text-center text-[13px] font-bold text-[#13111E] no-underline hover:bg-[#F1EEFF]"
          >
            All apps and your plan
          </Link>
        </div>
      )}
    </div>
  )
}

export function NavAccount() {
  const { isLoaded, isSignedIn } = useAuth()
  const team = useEdu().status?.source === 'team'
  return (
    <div className="flex items-center gap-2">
      {!isLoaded ? (
        <span className="h-9 w-9 rounded-full bg-[#F1EEFF]" aria-hidden="true" />
      ) : isSignedIn ? (
        <UserButton key={team ? 'team' : 'user'} appearance={{ elements: { avatarBox: { width: 36, height: 36 } } }}>
          {team ? (
            <UserButton.MenuItems>
              <UserButton.Link label="Owner panel" href="/account?tab=owner" labelIcon={<span style={{ fontSize: 14, lineHeight: 1 }}>★</span>} />
              <UserButton.Link label="My apps and plan" href="/account" labelIcon={<span style={{ fontSize: 14, lineHeight: 1 }}>▦</span>} />
            </UserButton.MenuItems>
          ) : (
            <UserButton.MenuItems>
              <UserButton.Link label="My apps and plan" href="/account" labelIcon={<span style={{ fontSize: 14, lineHeight: 1 }}>▦</span>} />
            </UserButton.MenuItems>
          )}
        </UserButton>
      ) : (
        <Link
          href="/sign-in"
          className="whitespace-nowrap rounded-full border border-[#D9D3F5] px-4 py-2 text-[13px] font-bold text-[#13111E] no-underline transition-colors hover:border-[#7C6FE0] hover:text-[#7C6FE0]"
        >
          Sign in
        </Link>
      )}
    </div>
  )
}

/**
 * The nav's dark pill, by plan: the owner panel for bhusku's own team, the
 * person's apps once the edU pack is active (bought or through an
 * organization), the plan during a trial, and the edU pack otherwise.
 */
export function NavPill() {
  const { status } = useEdu()
  const { isSignedIn } = useAuth()
  const pill =
    status?.source === 'team'
      ? { href: '/account?tab=owner', label: 'Owner panel' }
      : status?.active && (status.source === 'owner' || status.source === 'member')
        ? { href: '/account', label: 'My apps' }
        : status?.source === 'trial'
          ? { href: '/account#edu-plan', label: 'Upgrade to edU pack' }
          : { href: isSignedIn ? '/account#edu-plan' : '/#edu-pack', label: 'Get edU pack' }
  // Signed in: the same "My apps" button as in every app, and the plan pill
  // beside it when it says something else.
  const showPill = !isSignedIn || pill.label !== 'My apps'
  return (
    <>
      {isSignedIn && (
        <span className="mr-2">
          <MyAppsButton href="/account" />
        </span>
      )}
      {showPill && (
        <a href={pill.href} className="mr-3 hidden no-underline sm:block">
          <span className="block rounded-full bg-[#13111E] px-[18px] py-2 text-[13px] font-semibold text-white">{pill.label}</span>
        </a>
      )}
    </>
  )
}

const NAV = [
  { label: 'Products', href: '/#products' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/contact' },
]

/** The nav's links. Signed in, the product tour and prices step aside. */
export function NavLinks() {
  const { isSignedIn } = useAuth()
  const links = isSignedIn ? NAV.filter(l => l.label === 'Contact') : NAV
  return (
    <div className="mr-6 hidden items-center gap-7 sm:flex">
      {links.map(l => (
        <Link key={l.label} href={l.href} className="whitespace-nowrap text-sm font-medium text-[#4B5275] no-underline transition-colors hover:text-[#7C6FE0]">
          {l.label}
        </Link>
      ))}
    </div>
  )
}

/**
 * Someone signed in has no use for the front page and its prices: send them
 * to their own home. The cookie check runs before the page paints; this is
 * the sure check once the account has loaded.
 */
export const HOME_REDIRECT_SCRIPT =
  "if(/(?:^|; )__client_uat(?:_[^=]*)?=[1-9]/.test(document.cookie))location.replace('/account')"

export function SignedInToAccount() {
  const { isLoaded, isSignedIn } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace('/account')
  }, [isLoaded, isSignedIn, router])
  return null
}
