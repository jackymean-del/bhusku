'use client'

/**
 * The right end of the nav, as the big app suites do it: an apps grid that
 * opens every bhusku app, then either "Sign in" or the account's avatar
 * (manage account, your apps and plan, sign out).
 */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth, useClerk, useUser } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'
import { BRAND, PRODUCTS } from '@/lib/site'
import { useEdu } from './EduGate'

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

/** The account's avatar and its menu: bhusku's own, with no Clerk screens. */
function AvatarMenu({ team }: { team: boolean }) {
  const { user } = useUser()
  const { signOut } = useClerk()
  const [open, setOpen] = useState(false)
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
  const name = user?.fullName || user?.firstName || ''
  const email = user?.primaryEmailAddress?.emailAddress || ''
  const initials = (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'
  const item = 'flex w-full items-center rounded-[10px] px-3 py-2 text-left text-[13.5px] font-semibold text-[#13111E] no-underline hover:bg-[#F6F4FF]'
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Your account"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#8879EC,#6F62D9)] text-[13px] font-bold text-white ring-2 ring-white transition-shadow hover:ring-[#E4DFFA]"
      >
        {user?.hasImage ? <img src={user.imageUrl} alt="" className="h-full w-full object-cover" /> : initials}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-[210] w-[260px] rounded-[16px] border border-[#EFEBFF] bg-white p-2 shadow-[0_20px_60px_-20px_rgba(19,17,30,0.35)]">
          <div className="px-3 pb-3 pt-2">
            <p className="truncate text-[14px] font-bold text-[#13111E]">{name || 'Your account'}</p>
            {email && <p className="truncate text-[12.5px] text-[#8A86A8]">{email}</p>}
          </div>
          <div className="border-t border-[#F1EEFA] pt-1.5">
            <Link href="/account" onClick={() => setOpen(false)} className={item}>Your apps</Link>
            <Link href="/account?tab=settings" onClick={() => setOpen(false)} className={item}>Account settings</Link>
            {team && <Link href="/account?tab=owner" onClick={() => setOpen(false)} className={item}>Owner panel</Link>}
          </div>
          <div className="mt-1.5 border-t border-[#F1EEFA] pt-1.5">
            <button type="button" onClick={() => void signOut({ redirectUrl: '/' })} className={`${item} text-[#6B6785]`}>
              Sign out
            </button>
          </div>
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
        <AvatarMenu team={team} />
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
  return (
    <a href={pill.href} className="mr-3 hidden no-underline sm:block">
      <span className="block whitespace-nowrap rounded-full bg-[#13111E] px-[18px] py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#2A2640]">{pill.label}</span>
    </a>
  )
}

const NAV = [
  { label: 'Products', href: '/#products' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/contact' },
]

/**
 * The nav's links, for visitors. Signed in, the search takes their place.
 * Laid out in the bar only where they fit; on narrower windows they fold into
 * a small menu, so they never run into the name.
 */
export function NavLinks() {
  const { isLoaded, isSignedIn } = useAuth()
  const [open, setOpen] = useState(false)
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
  if (!isLoaded || isSignedIn) return null
  return (
    <>
      <div className="mr-6 hidden items-center gap-7 lg:flex">
        {NAV.map(l => (
          <Link key={l.label} href={l.href} className="whitespace-nowrap text-sm font-medium text-[#4B5275] no-underline transition-colors hover:text-[#7C6FE0]">
            {l.label}
          </Link>
        ))}
      </div>
      <div ref={ref} className="relative mr-2 lg:hidden">
        <button
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
          className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${open ? 'bg-[#F1EEFF]' : 'hover:bg-[#F6F4FF]'}`}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M2 5h14M2 13h14" stroke="#13111E" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        {open && (
          <div className="absolute right-0 top-12 z-[210] w-[220px] rounded-[16px] border border-[#EFEBFF] bg-white p-2 shadow-[0_20px_60px_-20px_rgba(19,17,30,0.35)]">
            {NAV.map(l => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block rounded-[10px] px-3 py-2.5 text-[14px] font-semibold text-[#13111E] no-underline hover:bg-[#F6F4FF]"
              >
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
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

type Spot = { label: string; hint: string; href: string; app?: string; words?: string }

const ACCOUNT_SPOTS: Spot[] = [
  { label: 'Home', hint: 'Your bhusku home', href: '/account', words: 'start dashboard' },
  { label: 'Directory', hint: 'Students and staff, kept once', href: '/account?tab=data', words: 'students staff people records import' },
  { label: 'Plan', hint: 'Your edU pack and billing', href: '/account?tab=plan', words: 'edu pack price billing upgrade trial invoice' },
  { label: 'Account', hint: 'Name, email, password and sign-in', href: '/account?tab=settings', words: 'profile password security email settings manage' },
]
const PAGE_SPOTS: Spot[] = [
  { label: 'Help and contact', hint: BRAND.email, href: '/contact', words: 'support question write email' },
  { label: 'Terms', hint: 'Terms of use', href: '/terms', words: 'legal' },
  { label: 'Privacy', hint: 'How your data is kept', href: '/privacy', words: 'legal data' },
  { label: 'Refunds', hint: 'Payments and refunds', href: '/refunds', words: 'legal money cancel' },
]

/**
 * The search in the middle of the nav: every app and every page of the
 * account, found by typing. "/" or Ctrl K puts the cursor in it.
 */
export function NavSearch() {
  const { isLoaded, isSignedIn } = useAuth()
  const { openApp } = useEdu()
  const router = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        input.current?.focus()
        setOpen(true)
      }
    }
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', key)
    document.addEventListener('mousedown', away)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('mousedown', away)
    }
  }, [])

  if (!isLoaded || !isSignedIn) return <div className="flex-1" />

  const apps: Spot[] = PRODUCTS.filter(p => p.appHref).map(p => ({ label: p.name, hint: p.tagline || 'Open', href: p.appHref!, app: p.name, words: p.base }))
  const all = [...apps, ...ACCOUNT_SPOTS, ...PAGE_SPOTS]
  const term = q.trim().toLowerCase()
  const found = term ? all.filter(s => `${s.label} ${s.hint} ${s.words || ''}`.toLowerCase().includes(term)) : [...apps, ...ACCOUNT_SPOTS]
  const pick = (s: Spot) => {
    setOpen(false)
    setQ('')
    input.current?.blur()
    if (s.app) openApp(s.href, s.app)
    else router.push(s.href)
  }

  return (
    <div className="flex flex-1 justify-center px-4">
      <div ref={box} className="relative hidden w-full max-w-[460px] md:block">
        <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B6785]" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={input}
          value={q}
          onChange={e => {
            setQ(e.target.value)
            setAt(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt(i => Math.min(i + 1, found.length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(i => Math.max(i - 1, 0)) }
            else if (e.key === 'Enter' && found[at]) { e.preventDefault(); pick(found[at]) }
            else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
          }}
          placeholder="Search bhusku"
          aria-label="Search bhusku"
          className="h-10 w-full rounded-full border border-[#DCD7EE] bg-white pl-11 pr-14 text-[14px] text-[#13111E] outline-none transition-colors placeholder:text-[#8A86A8] hover:border-[#BDB5E6] focus:border-[#7C6FE0]"
        />
        <kbd className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-[6px] border border-[#E4DFFA] px-1.5 text-[11px] font-semibold text-[#9A95BC]">/</kbd>
        {open && (
          <div className="absolute left-0 right-0 top-12 z-[210] overflow-hidden rounded-[16px] border border-[#EFEBFF] bg-white py-2 shadow-[0_20px_60px_-20px_rgba(19,17,30,0.35)]">
            {found.length ? (
              found.map((s, i) => (
                <button
                  key={s.label}
                  type="button"
                  onMouseEnter={() => setAt(i)}
                  onClick={() => pick(s)}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left ${i === at ? 'bg-[#F6F4FF]' : ''}`}
                >
                  {s.app ? <BhuskuMark size={26} /> : <span className="grid h-[26px] w-[26px] place-items-center rounded-[8px] bg-[#F1EEFF] text-[12px] font-bold text-[#685DBC]">{s.label[0]}</span>}
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-bold text-[#13111E]">{s.label}</span>
                    <span className="block truncate text-[12px] text-[#8A86A8]">{s.hint}</span>
                  </span>
                  {s.app && <span className="ml-auto text-[11px] font-semibold text-[#9A95BC]">Open</span>}
                </button>
              ))
            ) : (
              <p className="px-4 py-3 text-[13px] text-[#8A86A8]">Nothing called that. Try an app name, directory or plan.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** Help, as a round icon beside the account, with a rule before it. Signed in only. */
export function NavHelp() {
  const { isLoaded, isSignedIn } = useAuth()
  const path = usePathname()
  if (!isLoaded || !isSignedIn) return null
  return (
    <>
      <span className="mr-2 hidden h-7 w-px bg-[#E4DFFA] sm:block" aria-hidden="true" />
      <Link
        href="/contact"
        aria-label="Help"
        title="Help"
        className={`mr-1 grid h-10 w-10 place-items-center rounded-full no-underline transition-colors hover:bg-[#F6F4FF] ${path === '/contact' ? 'bg-[#F1EEFF]' : ''}`}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#13111E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.2M12 17h.01" />
        </svg>
      </Link>
    </>
  )
}
