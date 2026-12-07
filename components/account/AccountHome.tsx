'use client'

/**
 * The signed-in bhusku home. A left menu (Home, Directory, Plan, Account),
 * and a home page that is about the person's own work: a greeting with the
 * apps a click away, what each app has waiting, the next setup step, the
 * directory at a glance, the plan in one line, and the latest activity.
 * Apps share this account's session, so "Open" lands signed in.
 */
import { Component, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useAuth, useClerk, useUser, UserProfile } from '@clerk/react'
import { BhuskuMark } from '@/components/Logo'
import { PRODUCTS, BRAND } from '@/lib/site'
import { EduPlan } from './EduPlan'
import { useEdu, type EduStatus } from './EduGate'
import { OwnerPanel } from './OwnerPanel'
import { DataPage, Pulse } from './data/DataPage'
import { APP_NAMES, KINDS, labelsOf, notSharedTotal, plural, type Overview } from './data/lib'

type Tab = 'home' | 'data' | 'plan' | 'owner' | 'settings'
type DirView = 'student' | 'staff' | 'apps' | 'sessions' | 'sharing'

// Each app's colour and glyph, so the apps are told apart at a glance.
const LOOK: Record<string, { color: string; soft: string; glyph: ReactNode; line: string }> = {
  schedU: {
    color: '#685DBC',
    soft: '#F1EEFF',
    line: 'Timetables, substitutions and workload',
    glyph: <path d="M5 7h14M5 7v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7M5 7V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v1M9 3v4M15 3v4M8.5 11h2M13.5 11h2M8.5 15h2" />,
  },
  formU: {
    color: '#0E9384',
    soft: '#E6F6F4',
    line: 'Forms, responses and approvals',
    glyph: <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM14 3v4h4M9 12h6M9 16h4" />,
  },
  revU: {
    color: '#C27803',
    soft: '#FEF6E7',
    line: 'Assessments, marks and progress reports',
    glyph: <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />,
  },
  execU: {
    color: '#2E6FD8',
    soft: '#EAF1FD',
    line: 'Daily work planning for teams',
    glyph: <path d="m5 7 2 2 3-3M5 14l2 2 3-3M13 8h6M13 15h6" />,
  },
  docU: {
    color: '#98A2B3',
    soft: '#F2F4F7',
    line: 'Documents, organised and under control',
    glyph: <path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />,
  },
}

function Icon({ children, size = 20, className = '' }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {children}
    </svg>
  )
}

const MENU_ICONS: Record<Tab, ReactNode> = {
  home: <path d="M4 11 12 4l8 7M6 9.5V19a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1V9.5" />,
  data: <path d="M4 6c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2ZM4 6v6c0 1.1 3.6 2 8 2s8-.9 8-2V6M4 12v6c0 1.1 3.6 2 8 2s8-.9 8-2v-6" />,
  plan: <path d="M12 3 4 7l8 4 8-4-8-4ZM4 12l8 4 8-4M4 17l8 4 8-4" />,
  owner: <path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z" />,
  settings: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />,
}

const MENU_NAMES: Record<Tab, string> = { home: 'Home', data: 'Directory', plan: 'Plan', owner: 'Owner panel', settings: 'Account' }

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const day = (s?: string) => (s ? new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

/** The plan, in one line and one button. */
function planLine(s: EduStatus | null): { title: string; note: string; action?: string; good: boolean } {
  if (!s) return { title: 'Loading your plan...', note: '', good: true }
  if (s.active && s.source === 'team') return { title: 'Owner account', note: 'Every product, unlocked.', good: true }
  if (s.active && s.source === 'member') return { title: 'edU pack', note: `Included through ${s.institution || 'your institution'}.`, good: true }
  if (s.active && s.source === 'owner') {
    const cancelled = s.status === 'cancelled' || s.status === 'completed'
    return {
      title: 'edU pack',
      note: cancelled ? `Unlocked until ${day(s.accessUntil)}.` : s.currentPeriodEnd ? `${s.manual ? 'Until' : 'Renews on'} ${day(s.currentPeriodEnd)}.` : 'Active.',
      good: !cancelled,
    }
  }
  if (s.source === 'trial' && s.trialEnds) {
    const left = Math.max(1, Math.ceil((new Date(s.trialEnds).getTime() - Date.now()) / 86400000))
    return { title: 'Free trial', note: `${left} ${left === 1 ? 'day' : 'days'} left, every app at full features.`, action: 'Keep everything unlocked', good: true }
  }
  return { title: 'Free plan', note: s.trialAvailable ? 'Try every app free for 7 days.' : 'The edU pack unlocks every feature.', action: s.trialAvailable ? 'Start free trial' : 'See the edU pack', good: false }
}

type Entry = { actor: string; app: string; action: string; detail: string; at: string }
const ACTIONS: Record<string, string> = { import: 'Uploaded', update: 'Changed a record', delete: 'Deleted', session: 'Session', move: 'Moved', level: 'Class', section: 'Section', shuffle: 'Reshuffled', renumber: 'Renumbered rolls', access: 'App access', manager: 'Data managers', settings: 'Settings' }

function ago(at: string) {
  const m = Math.round((Date.now() - new Date(at).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d < 7 ? `${d} d ago` : day(at)
}

// The hero's picture: the directory at the centre, the apps around it, and
// records travelling both ways along the links. Pure SVG, drawn on load.
const HUB = { x: 177, y: 95 }
const ART_APPS = [
  { name: 'schedU', x: 48, y: 46 },
  { name: 'formU', x: 290, y: 32 },
  { name: 'revU', x: 70, y: 158 },
  { name: 'execU', x: 300, y: 146 },
]
const DUST = [
  { x: 120, y: 18 }, { x: 236, y: 172 }, { x: 16, y: 108 }, { x: 330, y: 88 }, { x: 150, y: 168 }, { x: 246, y: 58 }, { x: 104, y: 98 },
]
const DUST_LINKS: [number, number][] = [[0, 5], [5, 3], [2, 6], [6, 4], [4, 1], [1, 3], [0, 6]]

function HeroArt() {
  return (
    <div className="relative hidden h-[190px] w-[340px] shrink-0 md:block" aria-hidden="true">
      <svg viewBox="0 0 340 190" className="absolute inset-0 h-full w-full overflow-visible">
        {DUST_LINKS.map(([a, b], i) => (
          <line key={'d' + i} className="net-line" x1={DUST[a].x} y1={DUST[a].y} x2={DUST[b].x} y2={DUST[b].y} stroke="#B3A9FF" strokeOpacity={0.18} strokeWidth={1} pathLength={1} style={{ animationDelay: `${i * 60}ms` }} />
        ))}
        {DUST.map((d, i) => (
          <circle key={'n' + i} className="net-node" cx={d.x} cy={d.y} r={2.2} fill="#B3A9FF" fillOpacity={0.5} style={{ animationDelay: `${400 + i * 50}ms` }} />
        ))}
        {ART_APPS.map((a, i) => (
          <line key={a.name} className="net-line" x1={HUB.x} y1={HUB.y} x2={a.x} y2={a.y} stroke={LOOK[a.name].color} strokeOpacity={0.75} strokeWidth={1.6} strokeDasharray="1" pathLength={1} style={{ animationDelay: `${300 + i * 120}ms` }} />
        ))}
        <circle cx={HUB.x} cy={HUB.y} r={44} fill="#7C6FE0" fillOpacity={0.12} className="net-node pulse" />
        <g className="motion-reduce:hidden">
          {ART_APPS.map((a, i) => {
            const out = `M${HUB.x},${HUB.y} L${a.x},${a.y}`
            const back = `M${a.x},${a.y} L${HUB.x},${HUB.y}`
            return (
              <g key={a.name}>
                <circle r={2.6} fill="#FFFFFF">
                  <animateMotion dur="2.8s" begin={`${1.4 + i * 0.5}s`} repeatCount="indefinite" path={out} />
                </circle>
                <circle r={2.6} fill="#F5B83D">
                  <animateMotion dur="2.8s" begin={`${2.8 + i * 0.5}s`} repeatCount="indefinite" path={back} />
                </circle>
              </g>
            )
          })}
        </g>
      </svg>
      {ART_APPS.map((a, i) => {
        const look = LOOK[a.name]
        return (
          <span
            key={a.name}
            className="net-node absolute grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[12px] text-white shadow-[0_8px_20px_-6px_rgba(0,0,0,0.5)] ring-1 ring-white/20"
            style={{ left: `${(a.x / 340) * 100}%`, top: `${(a.y / 190) * 100}%`, background: look.color, animationDelay: `${700 + i * 120}ms` }}
          >
            <Icon size={20}>{look.glyph}</Icon>
          </span>
        )
      })}
      <span
        className="net-node absolute grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[18px] bg-white shadow-[0_12px_32px_-8px_rgba(124,111,224,0.8)]"
        style={{ left: `${(HUB.x / 340) * 100}%`, top: `${(HUB.y / 190) * 100}%`, animationDelay: '200ms' }}
      >
        <BhuskuMark size={40} />
      </span>
    </div>
  )
}

const card = 'rounded-[18px] border border-[#ECE8FA] bg-white'
const RECENT_KEY = 'bhusku.recentApp'

function HomeView({ first, dir, dirError, entries, go }: {
  first: string
  dir: Overview | null
  dirError: string
  entries: Entry[] | null
  go: (t: Tab, view?: DirView) => void
}) {
  const { openApp, status } = useEdu()
  const [recent, setRecent] = useState('')
  useEffect(() => setRecent(localStorage.getItem(RECENT_KEY) || ''), [])
  const open = (name: string, href: string) => {
    localStorage.setItem(RECENT_KEY, name)
    setRecent(name)
    openApp(href, name)
  }
  const live = PRODUCTS.filter(p => p.appHref)
  const soon = PRODUCTS.filter(p => !p.appHref)
  const ordered = recent ? [...live].sort((a, b) => (a.name === recent ? -1 : b.name === recent ? 1 : 0)) : live
  const plan = planLine(status)
  const canDir = !!dir && dir.role !== 'member'
  const labels = dir ? labelsOf(dir.org) : null
  const waiting = canDir ? notSharedTotal(dir!) : 0

  // Records an app holds that the directory does not, by app.
  const waitingIn = (name: string) => {
    const key = Object.keys(APP_NAMES).find(k => APP_NAMES[k] === name)
    const s = key && canDir ? dir!.fromApps?.[key] : undefined
    return KINDS.reduce((n, k) => n + (s?.status?.[k]?.notShared || 0), 0)
  }

  // The setup path, for an administrator. It steps aside once it is done.
  const steps = canDir
    ? [
        { done: (dir!.sessions?.length || 0) > 0, label: `Create your first ${labels!.session.toLowerCase()}`, act: () => go('data', 'sessions') },
        { done: (dir!.counts?.student || 0) > 0, label: `Add ${labels!.student.toLowerCase()}`, act: () => go('data', 'student') },
        { done: (dir!.counts?.staff || 0) > 0, label: `Add ${labels!.staff.toLowerCase()}`, act: () => go('data', 'staff') },
        {
          done: Object.values(dir!.access || {}).some(a => Object.values(a || {}).some(f => (f?.length || 0) > 0)),
          label: 'Choose what each app may read',
          act: () => go('data', 'sharing'),
        },
        { done: !!recent, label: 'Open your first app', act: () => open(live[0].name, live[0].appHref!) },
      ]
    : []
  const doneCount = steps.filter(s => s.done).length
  const next = steps.find(s => !s.done)

  return (
    <>
      {/* Greeting and launcher */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#16123A] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[340px] w-[340px] rounded-full bg-[#7C6FE0] opacity-50 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-[300px] w-[300px] rounded-full bg-[#D4920E] opacity-25 blur-[100px]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="relative flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#C9C2FF]">{dir?.org.name || 'Your bhusku account'}</p>
            <h1 className="mt-1.5 text-[clamp(28px,4vw,40px)] font-extrabold leading-[1.1] tracking-[-0.9px]">
              {greeting()}, {first}
            </h1>
            <p className="mt-2 max-w-[460px] text-[14.5px] leading-[1.6] text-[#C4C0E8]">
              {next ? `Next: ${next.label.toLowerCase()}.` : waiting > 0 ? `${waiting} new ${waiting === 1 ? 'record is' : 'records are'} waiting in your apps.` : 'Everything is in place. Pick up where you left off.'}
            </p>
            <button
              type="button"
              onClick={() => go('plan')}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[12.5px] font-bold backdrop-blur hover:bg-white/15"
            >
              <span className={`h-2 w-2 rounded-full ${plan.good ? 'bg-[#4ADE80]' : 'bg-[#FBBF24]'}`} />
              {plan.title}
            </button>
          </div>
          <HeroArt />
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ordered.map(p => {
            const look = LOOK[p.name]
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => open(p.name, p.appHref!)}
                className="group flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.07] p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.12]"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white shadow-lg" style={{ background: look.color }}>
                  <Icon size={22}>{look.glyph}</Icon>
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-black tracking-[-0.3px]">
                    {p.base}<span className="text-[#B3A9FF]">U</span>
                  </span>
                  <span className="block truncate text-[11.5px] font-semibold text-[#A9A3D6]">{p.name === recent ? 'Jump back in' : 'Open'} →</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Setup path */}
          {next && (
            <section className={`${card} p-6`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-extrabold tracking-[-0.3px] text-[#13111E]">Get set up</h2>
                <span className="text-[12.5px] font-bold text-[#8A86A8]">{doneCount} of {steps.length}</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#F1EEFF]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#7C6FE0] to-[#D4920E] transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
              </div>
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {steps.map((s, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={s.act}
                      disabled={s.done}
                      className={`flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[13.5px] font-semibold ${s.done ? 'text-[#9A95BC]' : s === next ? 'bg-[#F6F4FF] text-[#13111E] ring-1 ring-[#D9D3F5]' : 'text-[#4B5275] hover:bg-[#FAF9FF]'}`}
                    >
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${s.done ? 'bg-[#DCFCE7] text-[#16A34A]' : 'border border-[#D9D3F5] text-[#8A86A8]'}`}>
                        {s.done ? '✓' : i + 1}
                      </span>
                      <span className={s.done ? 'line-through' : ''}>{s.label}</span>
                      {s === next && <span className="ml-auto text-[#685DBC]">→</span>}
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Apps */}
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-[16px] font-extrabold tracking-[-0.3px] text-[#13111E]">Your apps</h2>
              <span className="text-[12px] font-semibold text-[#9A95BC]">One account signs in to all of them</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {live.map(p => {
                const look = LOOK[p.name]
                const w = waitingIn(p.name)
                return (
                  <div key={p.name} className={`${card} group relative flex flex-col overflow-hidden p-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(60,40,140,0.35)]`}>
                    <div className="absolute inset-x-0 top-0 h-1" style={{ background: look.color }} />
                    <div className="flex items-start gap-3.5">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px]" style={{ background: look.soft, color: look.color }}>
                        <Icon size={24}>{look.glyph}</Icon>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[18px] font-black tracking-[-0.4px] text-[#13111E]">
                          {p.base}<span style={{ color: look.color }}>U</span>
                          {p.name === recent && <span className="ml-2 align-middle text-[10.5px] font-bold uppercase tracking-wide text-[#9A95BC]">Last used</span>}
                        </p>
                        <p className="mt-0.5 text-[13px] leading-[1.5] text-[#4B5275]">{look.line}</p>
                      </div>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      {w > 0 ? (
                        <button type="button" onClick={() => go('data', 'apps')} className="flex items-center text-[12.5px] font-bold text-[#B54708] hover:underline">
                          To share with the directory
                          <Pulse n={w} />
                        </button>
                      ) : (
                        <span className="text-[12.5px] font-semibold text-[#9A95BC]">{canDir && dir!.fromApps?.[p.name.toLowerCase()] ? 'In sync with your directory' : 'Ready'}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => open(p.name, p.appHref!)}
                        className="rounded-[10px] px-4 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
                        style={{ background: look.color }}
                      >
                        Open
                      </button>
                    </div>
                  </div>
                )
              })}
              {soon.map(p => {
                const look = LOOK[p.name] || LOOK.docU
                return (
                  <div key={p.name} className="flex items-center gap-3.5 rounded-[18px] border border-dashed border-[#E0D9F5] bg-white/60 p-5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px]" style={{ background: look.soft, color: look.color }}>
                      <Icon size={24}>{look.glyph}</Icon>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[18px] font-black tracking-[-0.4px] text-[#13111E]">
                        {p.base}<span className="text-[#9A95BC]">U</span>
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#8A86A8]">{look.line}</p>
                    </div>
                    <span className="ml-auto shrink-0 rounded-full bg-[#FFF6E5] px-2.5 py-1 text-[11px] font-bold text-[#B7791F]">Coming soon</span>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {/* Directory at a glance */}
          <section className={`${card} p-5`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold text-[#13111E]">Directory</h2>
              {canDir && (
                <button type="button" onClick={() => go('data')} className="text-[12.5px] font-bold text-[#685DBC] hover:underline">
                  Open →
                </button>
              )}
            </div>
            {canDir ? (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { n: dir!.counts?.student || 0, label: labels!.student, view: 'student' as DirView },
                    { n: dir!.counts?.staff || 0, label: labels!.staff, view: 'staff' as DirView },
                    { n: (dir!.levels || []).length, label: plural(labels!.level), view: undefined },
                  ].map(x => (
                    <button key={x.label} type="button" onClick={() => go('data', x.view)} className="rounded-[12px] bg-[#FAF9FF] px-2 py-3 text-center hover:bg-[#F3F0FF]">
                      <span className="block text-[22px] font-extrabold tracking-[-0.5px] text-[#13111E]">{x.n.toLocaleString('en-IN')}</span>
                      <span className="block truncate text-[11.5px] font-semibold text-[#8A86A8]">{x.label}</span>
                    </button>
                  ))}
                </div>
                {waiting > 0 && (
                  <button type="button" onClick={() => go('data', 'apps')} className="mt-3 flex w-full items-center justify-between rounded-[12px] border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2.5 text-[12.5px] font-bold text-[#93370D]">
                    New in your apps
                    <Pulse n={waiting} />
                  </button>
                )}
              </>
            ) : (
              <p className="mt-2 text-[13px] leading-[1.6] text-[#4B5275]">
                {dir?.role === 'member'
                  ? `${dir.org.name || 'Your organization'}'s records are managed by its administrator.`
                  : dirError
                    ? 'Your student and staff records, kept once and used by every app.'
                    : 'Loading...'}
              </p>
            )}
          </section>

          {/* Plan */}
          <section className={`${card} p-5`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold text-[#13111E]">Plan</h2>
              <button type="button" onClick={() => go('plan')} className="text-[12.5px] font-bold text-[#685DBC] hover:underline">
                Details →
              </button>
            </div>
            <p className="mt-3 flex items-center gap-2 text-[17px] font-extrabold text-[#13111E]">
              <span className={`h-2 w-2 rounded-full ${plan.good ? 'bg-[#16A34A]' : 'bg-[#F79009]'}`} />
              {plan.title}
            </p>
            <p className="mt-1 text-[13px] text-[#4B5275]">{plan.note}</p>
            {plan.action && (
              <button type="button" onClick={() => go('plan')} className="mt-4 w-full rounded-[10px] bg-[#13111E] px-4 py-2.5 text-[13px] font-bold text-white">
                {plan.action}
              </button>
            )}
          </section>

          {/* Recent activity */}
          {canDir && (
            <section className={`${card} p-5`}>
              <h2 className="text-[15px] font-extrabold text-[#13111E]">Recent activity</h2>
              {!entries ? (
                <p className="mt-3 text-[13px] text-[#9A95BC]">Loading...</p>
              ) : entries.length === 0 ? (
                <p className="mt-3 text-[13px] text-[#8A86A8]">Nothing yet. Changes from bhusku.com and your apps show here.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {entries.map((e, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: LOOK[APP_NAMES[e.app]]?.color || '#685DBC' }} />
                      <div className="min-w-0 text-[12.5px] leading-[1.5]">
                        <p className="truncate text-[#13111E]">
                          <b>{ACTIONS[e.action] || e.action}</b> <span className="text-[#4B5275]">{e.detail}</span>
                        </p>
                        <p className="text-[#9A95BC]">
                          {e.app === 'bhusku' ? 'bhusku.com' : APP_NAMES[e.app] || e.app} · {ago(e.at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Help */}
          <section className="rounded-[18px] bg-gradient-to-br from-[#F6F4FF] to-[#FFF8EC] p-5">
            <h2 className="text-[15px] font-extrabold text-[#13111E]">Need a hand?</h2>
            <p className="mt-1 text-[13px] leading-[1.6] text-[#4B5275]">Write to us and a person replies, usually the same day.</p>
            <a href={`mailto:${BRAND.email}`} className="mt-3 inline-block text-[13px] font-bold text-[#685DBC] no-underline hover:underline">
              {BRAND.email}
            </a>
          </section>
        </aside>
      </div>
    </>
  )
}

function Home() {
  const { isLoaded, isSignedIn } = useAuth()
  const { user } = useUser()
  const { signOut } = useClerk()
  const { status, api } = useEdu()
  const [tab, setTab] = useState<Tab>('home')
  const [dirView, setDirView] = useState<DirView | undefined>()
  const [dir, setDir] = useState<Overview | null>(null)
  const [dirError, setDirError] = useState('')
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const team = status?.source === 'team'

  // bhusku.com/account?tab=owner|data|plan opens that page; #edu-plan the plan.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('tab')
    if (team && want === 'owner') setTab('owner')
    else if (want === 'data') setTab('data')
    else if (want === 'plan' || window.location.hash === '#edu-plan') setTab('plan')
  }, [team])

  // The home page's directory summary and latest activity, fetched on each visit to Home.
  useEffect(() => {
    if (!isSignedIn || tab !== 'home') return
    let live = true
    api('/dir')
      .then((d: Overview) => {
        if (!live) return
        setDir(d)
        if (d.role !== 'member') {
          api('/dir/audit')
            .then(r => live && setEntries((r.entries as Entry[]).filter(e => e.action !== 'read').slice(0, 5)))
            .catch(() => live && setEntries([]))
        }
      })
      .catch(e => live && setDirError(e instanceof Error ? e.message : 'no directory'))
    return () => {
      live = false
    }
  }, [api, isSignedIn, tab])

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
  const tabs: Tab[] = team ? ['home', 'data', 'plan', 'owner', 'settings'] : ['home', 'data', 'plan', 'settings']
  const waiting = dir && dir.role !== 'member' ? notSharedTotal(dir) : 0
  const go = (t: Tab, view?: DirView) => {
    setDirView(view)
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto flex max-w-[1320px] gap-8 px-4 py-6 sm:px-6 lg:py-8">
      {/* Left menu */}
      <nav className="sticky top-[82px] hidden h-[calc(100vh-110px)] w-[200px] shrink-0 flex-col lg:flex">
        <div className="space-y-1">
          {tabs.map(t => (
            <button
              key={t}
              type="button"
              onClick={() => go(t)}
              className={`flex w-full items-center gap-3 rounded-[12px] px-3.5 py-2.5 text-[14px] font-bold transition-colors ${tab === t ? 'bg-white text-[#13111E] shadow-[0_1px_0_#ECE8FA,0_6px_18px_-10px_rgba(60,40,140,0.35)]' : 'text-[#6B6785] hover:bg-white/70 hover:text-[#13111E]'}`}
            >
              <Icon className={tab === t ? 'text-[#685DBC]' : ''}>{MENU_ICONS[t]}</Icon>
              {MENU_NAMES[t]}
              {t === 'data' && waiting > 0 && <Pulse n={waiting} />}
            </button>
          ))}
        </div>
        <div className="mt-auto space-y-1 border-t border-[#ECE8FA] pt-4">
          <a href={`mailto:${BRAND.email}`} className="flex items-center gap-3 rounded-[12px] px-3.5 py-2 text-[13px] font-semibold text-[#6B6785] no-underline hover:text-[#13111E]">
            <Icon size={18}><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.2M12 17h.01" /></Icon>
            Help
          </a>
          <button type="button" onClick={() => signOut({ redirectUrl: '/' })} className="flex w-full items-center gap-3 rounded-[12px] px-3.5 py-2 text-[13px] font-semibold text-[#6B6785] hover:text-[#13111E]">
            <Icon size={18}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></Icon>
            Sign out
          </button>
        </div>
      </nav>

      <main className="min-w-0 flex-1">
        {/* Phone and tablet menu */}
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
          {tabs.map(t => (
            <button
              key={t}
              type="button"
              onClick={() => go(t)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold ${tab === t ? 'bg-[#13111E] text-white' : 'border border-[#E4DFFA] bg-white text-[#4B5275]'}`}
            >
              <Icon size={16}>{MENU_ICONS[t]}</Icon>
              {MENU_NAMES[t]}
            </button>
          ))}
        </div>

        {tab === 'home' ? (
          <HomeView first={first} dir={dir} dirError={dirError} entries={entries} go={go} />
        ) : tab === 'data' ? (
          <div className="-mt-10">
            <DataPage key={dirView || 'all'} initialView={dirView} />
          </div>
        ) : tab === 'plan' ? (
          <div className="-mt-8">
            <EduPlan />
          </div>
        ) : tab === 'owner' && team ? (
          <OwnerPanel />
        ) : (
          <div className="flex justify-center">
            <UserProfile routing="hash" />
          </div>
        )}

        <div className="mt-10 text-center lg:hidden">
          <button type="button" onClick={() => signOut({ redirectUrl: '/' })} className="text-[13px] font-semibold text-[#9A95BC] hover:text-[#7C6FE0]">
            Sign out of all bhusku apps
          </button>
        </div>
      </main>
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
