'use client'

/**
 * The bhusku owner panel: how the edU pack is doing across every app, and
 * the way into each app's own owner console. Only bhusku's own team sees it
 * (the server checks again).
 */
import { useEffect, useState } from 'react'
import { useEdu } from './EduGate'

type Figures = {
  activePacks: number
  institutionPacks: number
  personalPacks: number
  members: number
  trialsRunning: number
  trialsEnded: number
  monthlyINR: number
  checkoutsOpen: number
}
type Pack = {
  email: string
  kind: string
  institution: string
  plan: string
  interval: string
  status: string
  active: boolean
  members: number
  currentPeriodEnd: string | null
  createdAt: string
}
type Trial = { email: string; startedAt: string; endsAt: string; paid: boolean }
type Overview = { figures: Figures; offerOpen: boolean; packs: Pack[]; trials: Trial[] }

const CONSOLES = [
  { name: 'schedU', href: 'https://app.schedu.bhusku.com/owner' },
  { name: 'formU', href: 'https://formu.bhusku.com/owner' },
  { name: 'revU', href: 'https://app.revu.bhusku.com/owner' },
  { name: 'execU', href: 'https://app.execu.bhusku.com/', note: 'Owner tab' },
]

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'
const planLabel = (p: Pack) => `${p.interval === 'monthly' ? 'Monthly' : 'Yearly'}${p.plan.endsWith('_offer') ? ', inaugural' : ''}`

function Figure({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-[16px] border border-[#EFEBFF] bg-white p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A95BC]">{label}</p>
      <p className="mt-2 text-[26px] font-black tracking-[-0.5px] text-[#13111E]">{value}</p>
      {hint && <p className="mt-1 text-[12.5px] text-[#6B6785]">{hint}</p>}
    </div>
  )
}

export function OwnerPanel() {
  const { api } = useEdu()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/edu/owner')
      .then(setData)
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load the owner panel.'))
  }, [api])

  return (
    <div className="mt-10">
      <div className="rounded-[20px] bg-[#13111E] p-7 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">bhusku owner</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Every feature</span>
        </div>
        <p className="mt-3 text-[14.5px] leading-[1.7] text-[#C4C0E8]">Every app opens with every feature for you. Each app&apos;s own owner console:</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {CONSOLES.map(c => (
            <a key={c.name} href={c.href} className="rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-semibold text-white no-underline hover:bg-white/20">
              {c.name} owner console{c.note ? ` (${c.note})` : ''}
            </a>
          ))}
        </div>
      </div>

      {error && <p className="mt-6 rounded-[12px] bg-[#FDECEC] p-4 text-[13.5px] text-[#B4232C]">{error}</p>}
      {!data && !error && <p className="mt-6 text-[13.5px] text-[#9A95BC]">Loading the figures...</p>}

      {data && (
        <>
          <h2 className="mt-10 text-[18px] font-extrabold text-[#13111E]">edU pack</h2>
          <p className="mt-1 text-[13px] text-[#6B6785]">
            Inaugural offer {data.offerOpen ? 'open' : 'closed'}. Monthly value counts paying packs, yearly ones as a twelfth.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Figure label="Active packs" value={data.figures.activePacks} hint={`${data.figures.institutionPacks} institution, ${data.figures.personalPacks} personal`} />
            <Figure label="Monthly value" value={inr(data.figures.monthlyINR)} />
            <Figure label="Free trials" value={data.figures.trialsRunning} hint={`running; ${data.figures.trialsEnded} ended`} />
            <Figure label="Institution members" value={data.figures.members} hint={`${data.figures.checkoutsOpen} checkouts left unpaid (30 days)`} />
          </div>

          <h2 className="mt-10 text-[18px] font-extrabold text-[#13111E]">Packs</h2>
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">Bought by</th>
                  <th className="px-4 py-3">For</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Members</th>
                  <th className="px-4 py-3">Renews or ends</th>
                  <th className="px-4 py-3">Since</th>
                </tr>
              </thead>
              <tbody>
                {data.packs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-[#9A95BC]">No packs bought yet.</td>
                  </tr>
                )}
                {data.packs.map((p, i) => (
                  <tr key={i} className="border-t border-[#F3F0FF]">
                    <td className="px-4 py-3 text-[#13111E]">{p.email || 'not in schedU yet'}</td>
                    <td className="px-4 py-3">{p.kind === 'institution' ? p.institution || 'Institution' : 'Personal'}</td>
                    <td className="px-4 py-3">{planLabel(p)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.active ? 'bg-[#E7F8EE] text-[#15803D]' : 'bg-[#F3F0FF] text-[#6B6785]'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">{p.kind === 'institution' ? p.members : '-'}</td>
                    <td className="px-4 py-3">{day(p.currentPeriodEnd)}</td>
                    <td className="px-4 py-3">{day(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 text-[18px] font-extrabold text-[#13111E]">Free trials</h2>
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Ends</th>
                  <th className="px-4 py-3">Then</th>
                </tr>
              </thead>
              <tbody>
                {data.trials.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-[#9A95BC]">No trials started yet.</td>
                  </tr>
                )}
                {data.trials.map((t, i) => (
                  <tr key={i} className="border-t border-[#F3F0FF]">
                    <td className="px-4 py-3 text-[#13111E]">{t.email || 'not in schedU yet'}</td>
                    <td className="px-4 py-3">{day(t.startedAt)}</td>
                    <td className="px-4 py-3">{day(t.endsAt)}</td>
                    <td className="px-4 py-3">{t.paid ? 'Bought the pack' : new Date(t.endsAt) > new Date() ? 'Running' : 'Free plan'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
