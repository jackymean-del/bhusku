'use client'

/**
 * The bhusku owner panel: edU pack figures, and managing every pack - add one
 * by hand, choose its apps, switch it on or off, name its admin, manage its
 * members, remove it - and the free trials. Only bhusku's own team sees it
 * (the server checks every action again).
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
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
  id: string
  email: string
  adminEmail: string
  apps: string[] | null
  enabled: boolean
  note: string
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
type Trial = { id: string; email: string; startedAt: string; endsAt: string; paid: boolean }
type Overview = { figures: Figures; offerOpen: boolean; packs: Pack[]; trials: Trial[]; apps: string[]; maxMembers: number }

const CONSOLES = [
  { name: 'schedU', href: 'https://app.schedu.bhusku.com/owner' },
  { name: 'formU', href: 'https://formu.bhusku.com/owner' },
  { name: 'revU', href: 'https://app.revu.bhusku.com/owner' },
  { name: 'execU', href: 'https://app.execu.bhusku.com/' },
]
const APP_KEYS = ['schedu', 'formu', 'revu', 'execu']
const APP_NAMES: Record<string, string> = { schedu: 'schedU', formu: 'formU', revu: 'revU', execu: 'execU' }

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'
/** A hand-made pack's end (stored as the start of the next day) as YYYY-MM-DD for the date input. */
const endInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() - 86400000)
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}
const planLabel = (p: Pack) =>
  p.plan === 'manual' ? 'Complimentary' : `${p.interval === 'monthly' ? 'Monthly' : 'Annual'}${p.plan.endsWith('_offer') ? ' (launch offer)' : ''}`
const appsLabel = (apps: string[] | null) => (apps ? apps.map(a => APP_NAMES[a] || a).join(', ') : 'All products')
const STATUS: Record<string, { label: string; tone: 'green' | 'amber' | 'grey' | 'red' }> = {
  active: { label: 'Active', tone: 'green' },
  authenticated: { label: 'Active', tone: 'green' },
  pending: { label: 'Payment due', tone: 'amber' },
  halted: { label: 'Payment failed', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'grey' },
  completed: { label: 'Ended', tone: 'grey' },
  expired: { label: 'Expired', tone: 'grey' },
  disabled: { label: 'Disabled', tone: 'red' },
}
const TONES = {
  green: 'bg-[#ECFDF3] text-[#027A48] before:bg-[#12B76A]',
  amber: 'bg-[#FFFAEB] text-[#B54708] before:bg-[#F79009]',
  red: 'bg-[#FEF3F2] text-[#B42318] before:bg-[#F04438]',
  grey: 'bg-[#F2F4F7] text-[#344054] before:bg-[#98A2B3]',
}
function StatusBadge({ pack }: { pack: Pack }) {
  const key = !pack.enabled ? 'disabled' : pack.active ? 'active' : pack.status
  const s = STATUS[key] ?? { label: key.charAt(0).toUpperCase() + key.slice(1), tone: 'grey' as const }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-semibold before:h-1.5 before:w-1.5 before:rounded-full before:content-[''] ${TONES[s.tone]}`}>
      {s.label}
    </span>
  )
}

const input = 'w-full rounded-[10px] border border-[#E8E4FF] bg-white px-3 py-2 text-[13.5px] text-[#13111E] outline-none focus:border-[#7C6FE0]'
const btnDark = 'rounded-[10px] bg-[#13111E] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50'
const btnLight = 'rounded-[10px] border border-[#E8E4FF] bg-white px-4 py-2 text-[13px] font-bold text-[#13111E] hover:border-[#7C6FE0] disabled:opacity-50'
const btnDanger = 'rounded-[10px] border border-[#F5C2C2] bg-white px-4 py-2 text-[13px] font-bold text-[#B4232C] hover:bg-[#FDECEC] disabled:opacity-50'

function Figure({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-[16px] border border-[#EFEBFF] bg-white p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A95BC]">{label}</p>
      <p className="mt-2 text-[26px] font-black tracking-[-0.5px] text-[#13111E]">{value}</p>
      {hint && <p className="mt-1 text-[12.5px] text-[#6B6785]">{hint}</p>}
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A95BC]">{label}</span>
      {children}
    </label>
  )
}

function AppPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {APP_KEYS.map(k => {
        const on = value.includes(k)
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter(v => v !== k) : APP_KEYS.filter(a => a === k || value.includes(a)))}
            className={`rounded-full border px-3 py-1.5 text-[12.5px] font-bold ${on ? 'border-[#7C6FE0] bg-[#F1EEFF] text-[#13111E]' : 'border-[#E8E4FF] bg-white text-[#9A95BC]'}`}
          >
            {APP_NAMES[k]}
          </button>
        )
      })}
    </div>
  )
}

type Api = ReturnType<typeof useEdu>['api']

function AddPack({ api, onDone }: { api: Api; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<'institution' | 'personal'>('institution')
  const [institution, setInstitution] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [apps, setApps] = useState<string[]>(APP_KEYS)
  const [endsOn, setEndsOn] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await api('/edu/owner/grant', { method: 'POST', body: JSON.stringify({ kind, institution, adminEmail, apps, endsOn, note }) })
      setOpen(false)
      setInstitution('')
      setAdminEmail('')
      setApps(APP_KEYS)
      setEndsOn('')
      setNote('')
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The subscription could not be created.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={btnDark}>
        New subscription
      </button>
    )
  }
  return (
    <div className="mt-3 rounded-[16px] border border-[#E8E4FF] bg-white p-5">
      <p className="text-[15px] font-bold text-[#13111E]">New subscription</p>
      <p className="mt-1 text-[13px] text-[#6B6785]">Complimentary access, without payment. A welcome email is sent to the administrator.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <select value={kind} onChange={e => setKind(e.target.value as 'institution' | 'personal')} className={input}>
            <option value="institution">Organization</option>
            <option value="personal">Individual</option>
          </select>
        </Field>
        {kind === 'institution' && (
          <Field label="Organization name">
            <input value={institution} onChange={e => setInstitution(e.target.value)} className={input} />
          </Field>
        )}
        <Field label={kind === 'institution' ? 'Administrator email' : 'Email'}>
          <input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} className={input} />
        </Field>
        <Field label="Expiry date (optional)">
          <input type="date" value={endsOn} onChange={e => setEndsOn(e.target.value)} className={input} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Products">
            <AppPicker value={apps} onChange={setApps} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Internal note (optional)">
            <input value={note} onChange={e => setNote(e.target.value)} className={input} />
          </Field>
        </div>
      </div>
      {error && <p className="mt-3 text-[13px] text-[#B4232C]">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={save} disabled={busy || apps.length === 0} className={btnDark}>
          {busy ? 'Creating...' : 'Create subscription'}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy} className={btnLight}>
          Cancel
        </button>
      </div>
    </div>
  )
}

function Members({ api, id, max }: { api: Api; id: string; max: number }) {
  const [members, setMembers] = useState<{ email: string }[]>([])
  const [emails, setEmails] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api(`/edu/owner/members?id=${encodeURIComponent(id)}`)
      .then(r => setMembers(r.members || []))
      .catch(e => setMsg(e instanceof Error ? e.message : 'Users could not be loaded.'))
  }, [api, id])
  useEffect(load, [load])

  const add = async () => {
    setBusy(true)
    setMsg('')
    try {
      const r = await api('/edu/owner/members', { method: 'POST', body: JSON.stringify({ id, emails }) })
      const parts = []
      if (r.added?.length) parts.push(`${r.added.length} ${r.added.length === 1 ? 'user' : 'users'} added.`)
      if (r.invalid?.length) parts.push(`Invalid email: ${r.invalid.join(', ')}.`)
      if (r.full?.length) parts.push(`User limit (${r.max}) reached: ${r.full.join(', ')} not added.`)
      setMsg(parts.join(' '))
      setEmails('')
      load()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Users could not be added.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async (email: string) => {
    if (!window.confirm(`Remove ${email} from this subscription? They will lose access immediately.`)) return
    await api('/edu/owner/members/remove', { method: 'POST', body: JSON.stringify({ id, email }) }).catch(() => {})
    load()
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A95BC]">
        Users ({members.length} of {max})
      </p>
      <p className="mt-1 text-[12.5px] text-[#9A95BC]">Each new user receives a welcome email.</p>
      {members.length > 0 && (
        <ul className="mt-2 divide-y divide-[#F3F0FF] rounded-[10px] border border-[#EFEBFF]">
          {members.map(m => (
            <li key={m.email} className="flex items-center justify-between px-3 py-2 text-[13px]">
              <span className="text-[#13111E]">{m.email}</span>
              <button type="button" onClick={() => remove(m.email)} className="text-[12.5px] font-semibold text-[#B4232C]">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex gap-2">
        <input value={emails} onChange={e => setEmails(e.target.value)} placeholder="Email addresses, separated by commas" className={input} />
        <button type="button" onClick={add} disabled={busy || !emails.trim()} className={btnLight}>
          Add users
        </button>
      </div>
      {msg && <p className="mt-2 text-[12.5px] text-[#6B6785]">{msg}</p>}
    </div>
  )
}

function ManagePack({ api, pack, max, onDone }: { api: Api; pack: Pack; max: number; onDone: () => void }) {
  const manual = pack.plan === 'manual'
  const [apps, setApps] = useState<string[]>(pack.apps ?? APP_KEYS)
  const [adminEmail, setAdminEmail] = useState(pack.adminEmail)
  const [institution, setInstitution] = useState(pack.institution)
  const [endsOn, setEndsOn] = useState(manual ? endInput(pack.currentPeriodEnd) : '')
  const [note, setNote] = useState(pack.note)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const update = async (change: Record<string, unknown>, done = 'Changes saved.') => {
    setBusy(true)
    setMsg('')
    try {
      await api('/edu/owner/pack', { method: 'POST', body: JSON.stringify({ id: pack.id, ...change }) })
      setMsg(done)
      onDone()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Changes could not be saved.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    const warning = manual
      ? 'Delete this subscription? All users will lose access immediately. This cannot be undone.'
      : 'Cancel this subscription? Access ends immediately and billing stops. Payments already made are non-refundable. This cannot be undone.'
    if (!window.confirm(warning)) return
    setBusy(true)
    try {
      await api('/edu/owner/pack/remove', { method: 'POST', body: JSON.stringify({ id: pack.id }) })
      onDone()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'The subscription could not be removed.')
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 bg-[#FBFAFF] p-5 sm:grid-cols-2">
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <span className="text-[13px] font-bold text-[#13111E]">Access</span>
        <button
          type="button"
          role="switch"
          aria-checked={pack.enabled}
          aria-label="Access"
          disabled={busy}
          onClick={() => update({ enabled: !pack.enabled }, pack.enabled ? 'Subscription disabled.' : 'Subscription enabled.')}
          className={`relative h-6 w-11 rounded-full transition-colors disabled:opacity-50 ${pack.enabled ? 'bg-[#12B76A]' : 'bg-[#D0D5DD]'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${pack.enabled ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
        <span className="text-[13px] text-[#6B6785]">{pack.enabled ? 'Enabled' : 'Disabled'}</span>
      </div>

      <div className="sm:col-span-2">
        <Field label="Products">
          <div className="flex flex-wrap items-center gap-3">
            <AppPicker value={apps} onChange={setApps} />
            <button type="button" disabled={busy || apps.length === 0} onClick={() => update({ apps })} className={btnLight}>
              Save
            </button>
          </div>
        </Field>
      </div>

      <Field label={pack.kind === 'institution' ? 'Administrator email' : 'Email'}>
        <div className="flex gap-2">
          <input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder={manual ? '' : pack.email || 'Purchaser'} className={input} />
          <button type="button" disabled={busy} onClick={() => update({ adminEmail })} className={btnLight}>
            Save
          </button>
        </div>
      </Field>

      {pack.kind === 'institution' && (
        <Field label="Organization name">
          <div className="flex gap-2">
            <input value={institution} onChange={e => setInstitution(e.target.value)} className={input} />
            <button type="button" disabled={busy} onClick={() => update({ institution })} className={btnLight}>
              Save
            </button>
          </div>
        </Field>
      )}

      {manual && (
        <Field label="Expiry date">
          <div className="flex gap-2">
            <input type="date" value={endsOn} onChange={e => setEndsOn(e.target.value)} className={input} />
            <button type="button" disabled={busy} onClick={() => update({ endsOn })} className={btnLight}>
              Save
            </button>
          </div>
        </Field>
      )}

      <Field label="Internal note">
        <div className="flex gap-2">
          <input value={note} onChange={e => setNote(e.target.value)} className={input} />
          <button type="button" disabled={busy} onClick={() => update({ note })} className={btnLight}>
            Save
          </button>
        </div>
      </Field>

      {pack.kind === 'institution' && <Members api={api} id={pack.id} max={max} />}

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="button" disabled={busy} onClick={remove} className={btnDanger}>
          {manual ? 'Delete subscription' : 'Cancel subscription'}
        </button>
        {msg && <span className="text-[12.5px] text-[#6B6785]">{msg}</span>}
      </div>
    </div>
  )
}

export function OwnerPanel() {
  const { api } = useEdu()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState('')
  const [trialMsg, setTrialMsg] = useState('')

  const load = useCallback(() => {
    api('/edu/owner')
      .then(d => {
        setData(d)
        setError('')
      })
      .catch(e => setError(e instanceof Error ? e.message : 'The owner panel could not be loaded.'))
  }, [api])
  useEffect(load, [load])

  const endTrial = async (t: Trial) => {
    if (!window.confirm(`End the trial for ${t.email || 'this account'} now? The account moves to the Free plan.`)) return
    setTrialMsg('')
    try {
      await api('/edu/owner/trial/end', { method: 'POST', body: JSON.stringify({ id: t.id }) })
      load()
    } catch (e) {
      setTrialMsg(e instanceof Error ? e.message : 'The trial could not be ended.')
    }
  }

  return (
    <div className="mt-10">
      <div className="rounded-[20px] bg-[#13111E] p-7 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">Owner panel</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Owner</span>
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A95BC]">Product consoles</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CONSOLES.map(c => (
            <a key={c.name} href={c.href} className="rounded-full bg-white/10 px-4 py-2 text-[13.5px] font-semibold text-white no-underline hover:bg-white/20">
              {c.name}
            </a>
          ))}
        </div>
      </div>

      {error && <p className="mt-6 rounded-[12px] bg-[#FDECEC] p-4 text-[13.5px] text-[#B4232C]">{error}</p>}
      {!data && !error && <p className="mt-6 text-[13.5px] text-[#9A95BC]">Loading...</p>}

      {data && (
        <>
          <div className="mt-10 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-extrabold text-[#13111E]">Overview</h2>
            <p className="text-[13px] text-[#6B6785]">Launch offer: {data.offerOpen ? 'Active' : 'Ended'}</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Figure label="Active subscriptions" value={data.figures.activePacks} hint={`${data.figures.institutionPacks} organization, ${data.figures.personalPacks} individual`} />
            <Figure label="Monthly recurring revenue" value={inr(data.figures.monthlyINR)} hint="Paid subscriptions" />
            <Figure label="Active trials" value={data.figures.trialsRunning} hint={`${data.figures.trialsEnded} expired`} />
            <Figure label="Organization users" value={data.figures.members} hint={`${data.figures.checkoutsOpen} abandoned checkouts (30 days)`} />
          </div>

          <div className="mt-10">
            <h2 className="text-[18px] font-extrabold text-[#13111E]">Subscriptions</h2>
            <p className="mt-1 text-[13px] text-[#6B6785]">edU pack subscriptions across all organizations and individuals.</p>
          </div>
          <div className="mt-4">
            <AddPack api={api} onDone={load} />
          </div>
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Renewal / expiry</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.packs.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-[#9A95BC]">No subscriptions yet.</td>
                  </tr>
                )}
                {data.packs.map(p => {
                  const open = openId === p.id
                  return (
                    <PackRows key={p.id}>
                      <tr className={`border-t border-[#F3F0FF] ${open ? 'bg-[#FBFAFF]' : 'hover:bg-[#FCFBFF]'}`}>
                        <td className="px-4 py-3">
                          <span className="block font-semibold text-[#13111E]">{p.kind === 'institution' ? p.institution || 'Organization' : p.adminEmail || p.email || 'Individual'}</span>
                          <span className="block text-[12px] text-[#9A95BC]">{p.kind === 'institution' ? 'Organization' : 'Individual'}</span>
                        </td>
                        <td className="px-4 py-3">{p.adminEmail || p.email || '-'}</td>
                        <td className="px-4 py-3">{planLabel(p)}</td>
                        <td className="px-4 py-3">{appsLabel(p.apps)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge pack={p} />
                        </td>
                        <td className="px-4 py-3">{p.kind === 'institution' ? p.members : '-'}</td>
                        <td className="px-4 py-3">{p.plan === 'manual' && !p.currentPeriodEnd ? 'No expiry' : day(p.currentPeriodEnd)}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? '' : p.id)} className="rounded-[8px] border border-[#E8E4FF] px-3 py-1.5 text-[12.5px] font-bold text-[#13111E] hover:border-[#7C6FE0]">
                            {open ? 'Close' : 'Manage'}
                          </button>
                        </td>
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan={8} className="p-0">
                            <ManagePack api={api} pack={p} max={data.maxMembers} onDone={load} />
                          </td>
                        </tr>
                      )}
                    </PackRows>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-10">
            <h2 className="text-[18px] font-extrabold text-[#13111E]">Trials</h2>
            <p className="mt-1 text-[13px] text-[#6B6785]">7-day trials of the edU pack.</p>
          </div>
          {trialMsg && <p className="mt-2 text-[13px] text-[#B4232C]">{trialMsg}</p>}
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Start date</th>
                  <th className="px-4 py-3">End date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.trials.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-[#9A95BC]">No trials yet.</td>
                  </tr>
                )}
                {data.trials.map(t => {
                  const running = new Date(t.endsAt) > new Date()
                  return (
                    <tr key={t.id} className="border-t border-[#F3F0FF]">
                      <td className="px-4 py-3 font-semibold text-[#13111E]">{t.email || '-'}</td>
                      <td className="px-4 py-3">{day(t.startedAt)}</td>
                      <td className="px-4 py-3">{day(t.endsAt)}</td>
                      <td className="px-4 py-3">{t.paid ? 'Converted' : running ? 'Active' : 'Expired'}</td>
                      <td className="px-4 py-3 text-right">
                        {running && (
                          <button type="button" onClick={() => endTrial(t)} className="rounded-[8px] border border-[#F5C2C2] px-3 py-1.5 text-[12.5px] font-bold text-[#B4232C] hover:bg-[#FDECEC]">
                            End trial
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function PackRows({ children }: { children: ReactNode }) {
  return <>{children}</>
}
