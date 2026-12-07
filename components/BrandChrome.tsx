/**
 * Shared chrome for the bhusku parent-brand site - sticky nav + footer.
 * bhusku now carries the family Fader U mark (the U-that-also-reads-as-b),
 * paired with the typographic wordmark. Footer carries the legal/policy links
 * Razorpay onboarding requires.
 */
import type { ReactNode } from 'react'
import Link from 'next/link'
import { BhuskuMark } from '@/components/Logo'
import { AppsMenu, NavAccount, NavHelp, NavLinks, NavPill, NavSearch } from '@/components/account/NavAccount'
import { BRAND, PRODUCTS } from '@/lib/site'

const COLUMNS: { title: string; links: { label: string; href: string; soon?: boolean }[] }[] = [
  {
    title: 'Apps',
    links: PRODUCTS.map(p => ({ label: p.name, href: p.href || '', soon: !p.href })),
  },
  {
    title: 'Support',
    links: [
      { label: 'Help and contact', href: '/contact' },
      { label: BRAND.email, href: `mailto:${BRAND.email}` },
      { label: 'Delivery', href: '/delivery' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { label: 'Manage your account', href: '/account?tab=settings' },
      { label: 'Your apps', href: '/account' },
      { label: 'Directory', href: '/account?tab=data' },
      { label: 'edU pack and plan', href: '/account?tab=plan' },
    ],
  },
  {
    title: 'bhusku',
    links: [
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Refunds', href: '/refunds' },
    ],
  },
]

const linkClass = 'text-[13.5px] text-[#4B5275] no-underline transition-colors hover:text-[#13111E] hover:underline'

export function BrandChrome({ children, footer = true, bg = 'bg-white' }: { children: ReactNode; footer?: boolean; bg?: string }) {
  return (
    <div className={`flex min-h-screen flex-col ${bg} text-[#13111E]`}>
      {/* Nav: apps and the name on the left, search in the middle, the plan,
          help and the account on the right. */}
      <nav className="sticky top-0 z-[200] flex h-[60px] items-center border-b border-[#F0EDFF] bg-white/95 px-3 backdrop-blur-sm sm:px-6">
        <AppsMenu />
        <Link href="/" aria-label="bhusku home" className="bm-hover ml-2 flex shrink-0 items-center gap-2.5 no-underline">
          <BhuskuMark size={32} animate />
          <span className="text-[20px] font-extrabold lowercase tracking-[-0.5px] text-[#13111E]">bhusku</span>
        </Link>
        <NavSearch />
        <NavLinks />
        <NavPill />
        <NavHelp />
        <NavAccount />
      </nav>

      <div className="flex-1">{children}</div>

      {footer && (
        <footer className="px-3 pb-3 pt-10 sm:px-6 sm:pb-6">
          <div className="mx-auto max-w-[1320px] rounded-[24px] border border-[#ECE8FA] bg-[#FAF9F5] px-7 py-10 sm:px-12">
            <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-4">
              {COLUMNS.map(c => (
                <div key={c.title}>
                  <p className="text-[15px] font-extrabold text-[#13111E]">{c.title}</p>
                  <ul className="mt-4 space-y-2.5">
                    {c.links.map(l => (
                      <li key={l.label}>
                        {l.soon ? (
                          <span className="text-[13.5px] text-[#9A95BC]">{l.label} <span className="text-[11px]">(soon)</span></span>
                        ) : l.href.startsWith('/') ? (
                          <Link href={l.href} className={linkClass}>{l.label}</Link>
                        ) : (
                          <a href={l.href} className={linkClass}>{l.label}</a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-10 flex flex-col gap-3 border-t border-[#ECE6DC] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <BhuskuMark size={26} />
                <span className="text-[18px] font-extrabold lowercase tracking-[-0.4px] text-[#13111E]">bhusku</span>
              </div>
              <p className="text-[12px] text-[#9A95BC]">© {new Date().getFullYear()} bhusku · Sambalpur, Odisha, India</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}
