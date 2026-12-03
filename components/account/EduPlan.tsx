'use client'

/**
 * The edU pack on the account page: buy it (Razorpay, opened here with the
 * bhusku name), see it, or cancel it. Prices come from the backend
 * (/api/edu/config), which also decides whether the inaugural offer is still
 * open; the site's own numbers are only shown until that answers.
 */
import { useCallback, useEffect, useState } from 'react'
import { useUser } from '@clerk/react'
import { useEdu, type EduStatus } from './EduGate'
import { EDU_PACK, EDU_OFFER_ENDS_LABEL } from '@/lib/site'

type Config = {
  enabled: boolean
  keyId: string
  offerOpen: boolean
  offerEnds: string
  yearly: { amount: number; regular: number }
  monthly: { amount: number; regular: number }
}

type Status = EduStatus

type RazorpayOptions = Record<string, unknown>
declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => { open: () => void; on: (e: string, f: (r: unknown) => void) => void }
  }
}

const FALLBACK: Config = {
  enabled: false,
  keyId: '',
  offerOpen: true,
  offerEnds: EDU_PACK.offerEnds,
  yearly: { amount: EDU_PACK.offerYearlyINR, regular: EDU_PACK.yearlyINR },
  monthly: { amount: EDU_PACK.offerMonthlyINR, regular: EDU_PACK.monthlyINR },
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
const pct = (regular: number, amount: number) => Math.floor(((regular - amount) / regular) * 100)
const date = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : ''

function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true)
  return new Promise(resolve => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

export function EduPlan() {
  const { user } = useUser()
  const [config, setConfig] = useState<Config>(FALLBACK)
  const { status, refresh, api } = useEdu()
  const [interval, setInterval_] = useState<'yearly' | 'monthly'>('yearly')
  const [kind, setKind] = useState<'personal' | 'institution'>('institution')
  const [institution, setInstitution] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/edu/config')
      .then(r => (r.ok ? r.json() : null))
      .then(c => c && setConfig(c))
      .catch(() => {})
  }, [])

  // After paying, Razorpay tells the backend by webhook; wait for it.
  const waitForActive = async () => {
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 2000))
      const s: Status = await api('/edu/status').catch(() => ({ active: false }))
      if (s.active && s.source === 'owner') {
        await refresh()
        setMessage('')
        return
      }
    }
    setMessage('Payment received. Your edU pack will show here within a few minutes; refresh the page if it does not.')
  }

  const buy = async () => {
    setMessage('')
    if (kind === 'institution' && !institution.trim()) {
      setMessage('Please give the institution’s name.')
      return
    }
    setBusy(true)
    try {
      const [ok, sub] = await Promise.all([
        loadCheckout(),
        api('/edu/subscribe', { method: 'POST', body: JSON.stringify({ interval, kind, institution: institution.trim() }) }),
      ])
      if (!ok || !window.Razorpay) throw new Error('Razorpay could not load. Please check your connection and try again.')
      const label = `edU pack - ${interval === 'yearly' ? 'Yearly' : 'Monthly'}${sub.offer ? ' (inaugural offer)' : ''}`
      const rzp = new window.Razorpay({
        key: sub.keyId,
        subscription_id: sub.subscriptionId,
        name: 'bhusku',
        description: label,
        prefill: { name: user?.fullName || '', email: user?.primaryEmailAddress?.emailAddress || '' },
        notes: { institution: institution.trim() },
        theme: { color: '#7C6FE0' },
        handler: () => {
          setMessage('Payment received. Switching on your edU pack...')
          waitForActive()
        },
        modal: { ondismiss: () => setBusy(false) },
      })
      rzp.on('payment.failed', () => setMessage('The payment did not go through. You have not been charged; please try again.'))
      rzp.open()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  const cancel = async () => {
    if (!window.confirm('Cancel the edU pack? It stays until the end of this billing period, and for 7 days after it.')) return
    setBusy(true)
    try {
      const r = await api('/edu/cancel', { method: 'POST' })
      setMessage(r.message || 'Cancelled.')
      await refresh()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not cancel. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const shell = 'mt-8 scroll-mt-24 rounded-[20px] bg-[#13111E] p-7 text-white sm:p-8'
  const eduWord = (
    <>
      ed<span className="text-[#B3A9FF]">U</span> pack
    </>
  )

  if (status === null) {
    return <div id="edu-plan" className={`${shell} text-[14px] text-[#C4C0E8]`}>Loading your plan...</div>
  }

  if (status.active && status.source === 'team') {
    const consoles = [
      { name: 'schedU', href: 'https://app.schedu.bhusku.com/owner' },
      { name: 'formU', href: 'https://formu.bhusku.com/owner' },
      { name: 'revU', href: 'https://app.revu.bhusku.com/owner' },
      { name: 'execU', href: 'https://app.execu.bhusku.com/' },
    ]
    return (
      <div id="edu-plan" className={shell}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">bhusku owner</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Every feature</span>
        </div>
        <p className="mt-3 text-[14.5px] leading-[1.7] text-[#C4C0E8]">
          You run bhusku, so every app opens with every feature and nothing to pay. The owner consoles:
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {consoles.map(c => (
            <a key={c.name} href={c.href} className="rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-semibold text-white no-underline hover:bg-white/20">
              {c.name} owner console
            </a>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-[#9A95BC]">In execU the console is the Owner tab.</p>
      </div>
    )
  }

  if (status.active && status.source === 'member') {
    return (
      <div id="edu-plan" className={shell}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">{eduWord}</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Active</span>
        </div>
        <p className="mt-3 text-[14.5px] leading-[1.7] text-[#C4C0E8]">
          Included through {status.institution ? <strong className="text-white">{status.institution}</strong> : 'your institution'}.
          Every bhusku app is unlocked for you; your institution manages the pack.
        </p>
      </div>
    )
  }

  if (status.active && status.source !== 'trial') {
    const cancelled = status.status === 'cancelled' || status.status === 'completed'
    return (
      <div id="edu-plan" className={shell}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">{eduWord}</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Active</span>
          {status.offer && <span className="rounded-full bg-[#D4920E] px-2.5 py-0.5 text-[11px] font-bold text-[#13111E]">Inaugural price</span>}
        </div>
        <p className="mt-3 text-[14.5px] leading-[1.7] text-[#C4C0E8]">
          {status.kind === 'institution' && status.institution ? <>For <strong className="text-white">{status.institution}</strong>. </> : 'Personal pack. '}
          Billed {status.interval === 'monthly' ? 'monthly' : 'yearly'}.{' '}
          {cancelled
            ? `Cancelled: every app stays unlocked until ${date(status.accessUntil)}.`
            : status.currentPeriodEnd
              ? `Renews on ${date(status.currentPeriodEnd)}.`
              : ''}
        </p>
        {message && <p className="mt-3 text-[13.5px] text-[#E8B54A]">{message}</p>}
        {!cancelled && (
          <button type="button" onClick={cancel} disabled={busy} className="mt-5 text-[13px] font-semibold text-[#9A95BC] hover:text-white disabled:opacity-50">
            Cancel the edU pack
          </button>
        )}
        {status.kind === 'institution' && <Members api={api} />}
      </div>
    )
  }

  const plans = (['yearly', 'monthly'] as const).map(iv => {
    const p = config[iv]
    const offer = config.offerOpen && p.amount < p.regular
    return { iv, amount: p.amount, regular: p.regular, offer, off: offer ? pct(p.regular, p.amount) : 0 }
  })
  const chosen = plans.find(p => p.iv === interval)!

  const startTrial = async () => {
    setBusy(true)
    setMessage('')
    try {
      await api('/edu/trial', { method: 'POST' })
      await refresh()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not start the trial.')
    } finally {
      setBusy(false)
    }
  }

  const trialDaysLeft = status.trialEnds ? Math.max(1, Math.ceil((new Date(status.trialEnds).getTime() - Date.now()) / 86400000)) : 0

  return (
    <div id="edu-plan" className={shell}>
      {status.source === 'trial' && (
        <div className="mb-6 rounded-[14px] border border-[#6EE7A0]/30 bg-[#16A34A]/15 px-5 py-4">
          <p className="text-[15px] font-bold text-[#6EE7A0]">
            Free trial: {trialDaysLeft} {trialDaysLeft === 1 ? 'day' : 'days'} left
          </p>
          <p className="mt-1 text-[13.5px] leading-[1.65] text-[#C4C0E8]">
            Every bhusku app is unlocked at full features until {date(status.trialEnds)}. After that you move to the Free plan,
            with nothing deleted, unless you take the edU pack below.
          </p>
        </div>
      )}
      {status.trialAvailable && (
        <div className="mb-6 flex flex-col gap-3 rounded-[14px] border border-[#6EE7A0]/30 bg-[#16A34A]/15 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[15px] font-bold text-[#6EE7A0]">Try everything free for 7 days</p>
            <p className="mt-1 text-[13.5px] leading-[1.65] text-[#C4C0E8]">Every bhusku app at full features. No payment details.</p>
          </div>
          <button type="button" onClick={startTrial} disabled={busy} className="shrink-0 rounded-[10px] bg-[#6EE7A0] px-5 py-2.5 text-[14px] font-bold text-[#13111E] disabled:opacity-60">
            Start free trial
          </button>
        </div>
      )}
      {status.trialEnded && (
        <div className="mb-6 rounded-[14px] border border-white/10 bg-white/[0.05] px-5 py-4">
          <p className="text-[15px] font-bold">You are on the Free plan</p>
          <p className="mt-1 text-[13.5px] leading-[1.65] text-[#C4C0E8]">
            Your free trial ended on {date(status.trialEnded)}. Your work is all still here; take the edU pack to unlock every feature again.
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[24px] font-black tracking-[-0.5px]">Get the {eduWord}</span>
        {config.offerOpen && (
          <span className="rounded-full bg-[#D4920E] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#13111E]">
            Inaugural offer until {EDU_OFFER_ENDS_LABEL}
          </span>
        )}
      </div>
      <p className="mt-2 max-w-[620px] text-[14px] leading-[1.7] text-[#C4C0E8]">
        Every bhusku app on one subscription, and each new app as it launches at no extra cost.
      </p>

      <div className="mt-6 flex gap-2 rounded-[12px] bg-white/[0.06] p-1 sm:w-max">
        {(['institution', 'personal'] as const).map(k => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`flex-1 rounded-[9px] px-4 py-2 text-[13px] font-bold sm:flex-none ${kind === k ? 'bg-white text-[#13111E]' : 'text-[#C4C0E8] hover:text-white'}`}
          >
            {k === 'institution' ? 'For an institution' : 'For myself'}
          </button>
        ))}
      </div>
      {kind === 'institution' && (
        <input
          value={institution}
          onChange={e => setInstitution(e.target.value)}
          maxLength={120}
          placeholder="Institution name"
          className="mt-4 w-full max-w-[420px] rounded-[10px] border border-white/15 bg-white/[0.06] px-4 py-3 text-[14px] text-white placeholder:text-[#9A95BC] focus:border-[#B3A9FF] focus:outline-none"
        />
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {plans.map(p => (
          <button
            key={p.iv}
            type="button"
            onClick={() => setInterval_(p.iv)}
            className={`rounded-[16px] border p-5 text-left transition-colors ${interval === p.iv ? 'border-[#B3A9FF] bg-white/[0.09]' : 'border-white/10 hover:border-white/25'}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#B3A9FF]">{p.iv === 'yearly' ? 'Yearly' : 'Monthly'}</span>
              {p.offer && <span className="rounded-full bg-[#16A34A]/20 px-2 py-0.5 text-[11px] font-bold text-[#6EE7A0]">{p.off}% off</span>}
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-[28px] font-black tracking-[-0.6px]">{inr(p.amount)}</span>
              <span className="text-[13px] text-[#C4C0E8]">/{p.iv === 'yearly' ? 'year' : 'month'}</span>
              {p.offer && <s className="text-[13px] text-[#9A95BC]">{inr(p.regular)}</s>}
            </div>
          </button>
        ))}
      </div>

      {message && <p className="mt-4 text-[13.5px] text-[#E8B54A]">{message}</p>}

      {config.enabled ? (
        <button
          type="button"
          onClick={buy}
          disabled={busy}
          className="mt-6 w-full rounded-[10px] bg-white px-6 py-[13px] text-[14px] font-bold text-[#13111E] disabled:opacity-60 sm:w-auto"
        >
          {busy ? 'Opening Razorpay...' : `Pay ${inr(chosen.amount)} with Razorpay`}
        </button>
      ) : (
        <p className="mt-6 text-[13.5px] font-semibold text-[#E8B54A]">Payments open very soon. Write to hello@bhusku.com to be told first.</p>
      )}
      <p className="mt-3 text-[12px] leading-[1.6] text-[#9A95BC]">
        Renews automatically at this price until you cancel. UPI, cards and netbanking via Razorpay. Payments are non-refundable; see our{' '}
        <a href="/refunds" className="text-[#B3A9FF] no-underline">Refund Policy</a>.
      </p>
    </div>
  )
}

type Api = (path: string, init?: RequestInit) => Promise<any> // eslint-disable-line @typescript-eslint/no-explicit-any

/** The people an institution's pack covers, added by email. */
function Members({ api }: { api: Api }) {
  const [members, setMembers] = useState<{ email: string }[]>([])
  const [max, setMax] = useState(0)
  const [input, setInput] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const r = await api('/edu/members')
      setMembers(r.members || [])
      setMax(r.max || 0)
    } catch {
      /* shown as an empty list */
    }
  }, [api])

  useEffect(() => {
    load()
  }, [load])

  const add = async () => {
    if (!input.trim()) return
    setBusy(true)
    setNote('')
    try {
      const r = await api('/edu/members', { method: 'POST', body: JSON.stringify({ emails: input }) })
      const parts = []
      if (r.added?.length) parts.push(`Added ${r.added.length}.`)
      if (r.invalid?.length) parts.push(`Not email addresses: ${r.invalid.join(', ')}.`)
      if (r.full?.length) parts.push(`The pack is full (${r.max} members): ${r.full.join(', ')} not added.`)
      if (!parts.length) parts.push('Already on the pack.')
      setNote(parts.join(' '))
      setInput('')
      await load()
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not add. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (email: string) => {
    if (!window.confirm(`Remove ${email} from the edU pack?`)) return
    await api('/edu/members/remove', { method: 'POST', body: JSON.stringify({ email }) }).catch(() => {})
    await load()
  }

  return (
    <div className="mt-7 border-t border-white/10 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[16px] font-bold">Members</h3>
        <span className="text-[12px] text-[#9A95BC]">
          {members.length}
          {max ? ` of ${max}` : ''} added
        </span>
      </div>
      <p className="mt-1 text-[13px] leading-[1.65] text-[#C4C0E8]">
        Add your staff by email. When they sign in to any bhusku app with that email, every app is unlocked for them.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          rows={2}
          placeholder="teacher@school.org, another@school.org"
          className="min-h-[46px] flex-1 rounded-[10px] border border-white/15 bg-white/[0.06] px-4 py-3 text-[14px] text-white placeholder:text-[#9A95BC] focus:border-[#B3A9FF] focus:outline-none"
        />
        <button
          type="button"
          onClick={add}
          disabled={busy || !input.trim()}
          className="rounded-[10px] bg-white px-5 py-3 text-[14px] font-bold text-[#13111E] disabled:opacity-50"
        >
          {busy ? 'Adding...' : 'Add'}
        </button>
      </div>
      {note && <p className="mt-2 text-[13px] text-[#E8B54A]">{note}</p>}
      {members.length > 0 && (
        <ul className="mt-4 divide-y divide-white/10 rounded-[12px] border border-white/10">
          {members.map(m => (
            <li key={m.email} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
              <span className="truncate">{m.email}</span>
              <button type="button" onClick={() => remove(m.email)} className="shrink-0 text-[12.5px] font-semibold text-[#9A95BC] hover:text-white">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
