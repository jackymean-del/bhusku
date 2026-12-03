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
  p.plan === 'manual' ? 'Added by hand' : `${p.interval === 'monthly' ? 'Monthly' : 'Yearly'}${p.plan.endsWith('_offer') ? ', inaugural' : ''}`
const appsLabel = (apps: string[] | null) => (apps ? apps.map(a => APP_NAMES[a] || a).join(', ') : 'All apps')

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
      setError(e instanceof Error ? e.message : 'Could not add the pack.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={btnDark}>
        Add a pack
      </button>
    )
  }
  return (
    <div className="mt-3 rounded-[16px] border border-[#E8E4FF] bg-white p-5">
      <p className="text-[15px] font-bold text-[#13111E]">Add a pack</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="For">
          <select value={kind} onChange={e => setKind(e.target.value as 'institution' | 'personal')} className={input}>
            <option value="institution">An institution</option>
            <option value="personal">A person</option>
          </select>
        </Field>
        {kind === 'institution' && (
          <Field label="Institution">
            <input value={institution} onChange={e => setInstitution(e.target.value)} className={input} />
          </Field>
        )}
        <Field label={kind === 'institution' ? 'Admin email' : 'Email'}>
          <input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} className={input} />
        </Field>
        <Field label="Ends on (blank: no end)">
          <input type="date" value={endsOn} onChange={e => setEndsOn(e.target.value)} className={input} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Apps">
            <AppPicker value={apps} onChange={setApps} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Note">
            <input value={note} onChange={e => setNote(e.target.value)} className={input} />
          </Field>
        </div>
      </div>
      {error && <p className="mt-3 text-[13px] text-[#B4232C]">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={save} disabled={busy || apps.length === 0} className={btnDark}>
          {busy ? 'Adding...' : 'Add'}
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
      .catch(e => setMsg(e instanceof Error ? e.message : 'Could not load members.'))
  }, [api, id])
  useEffect(load, [load])

  const add = async () => {
    setBusy(true)
    setMsg('')
    try {
      const r = await api('/edu/owner/members', { method: 'POST', body: JSON.stringify({ id, emails }) })
      const parts = []
      if (r.added?.length) parts.push(`Added ${r.added.length}.`)
      if (r.invalid?.length) parts.push(`Not email addresses: ${r.invalid.join(', ')}.`)
      if (r.full?.length) parts.push(`Full (${r.max}): ${r.full.join(', ')} not added.`)
      setMsg(parts.join(' '))
      setEmails('')
      load()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not add.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async (email: string) => {
    if (!window.confirm(`Remove ${email} from this pack?`)) return
    await api('/edu/owner/members/remove', { method: 'POST', body: JSON.stringify({ id, email }) }).catch(() => {})
    load()
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A95BC]">
        Members ({members.length} of {max})
      </p>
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
        <input value={emails} onChange={e => setEmails(e.target.value)} placeholder="Emails, separated by commas" className={input} />
        <button type="button" onClick={add} disabled={busy || !emails.trim()} className={btnLight}>
          Add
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

  const update = async (change: Record<string, unknown>, done = 'Saved.') => {
    setBusy(true)
    setMsg('')
    try {
      await api('/edu/owner/pack', { method: 'POST', body: JSON.stringify({ id: pack.id, ...change }) })
      setMsg(done)
      onDone()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    const warning = manual
      ? 'Remove this pack and its members?'
      : 'Remove this paid pack? Access ends now and Razorpay stops billing. Payments already made are not refunded.'
    if (!window.confirm(warning)) return
    setBusy(true)
    try {
      await api('/edu/owner/pack/remove', { method: 'POST', body: JSON.stringify({ id: pack.id }) })
      onDone()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not remove.')
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 bg-[#FBFAFF] p-5 sm:grid-cols-2">
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <span className="text-[13px] font-bold text-[#13111E]">Access</span>
        <button type="button" disabled={busy} onClick={() => update({ enabled: !pack.enabled }, pack.enabled ? 'Switched off.' : 'Switched on.')} className={pack.enabled ? btnLight : btnDark}>
          {pack.enabled ? 'Switch off' : 'Switch on'}
        </button>
        <span className="text-[12.5px] text-[#6B6785]">{pack.enabled ? 'On' : 'Off'}</span>
      </div>

      <div className="sm:col-span-2">
        <Field label="Apps">
          <div className="flex flex-wrap items-center gap-3">
            <AppPicker value={apps} onChange={setApps} />
            <button type="button" disabled={busy || apps.length === 0} onClick={() => update({ apps })} className={btnLight}>
              Save apps
            </button>
          </div>
        </Field>
      </div>

      <Field label={pack.kind === 'institution' ? 'Admin email' : 'Email'}>
        <div className="flex gap-2">
          <input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder={manual ? '' : pack.email || 'The buyer'} className={input} />
          <button type="button" disabled={busy} onClick={() => update({ adminEmail })} className={btnLight}>
            Save
          </button>
        </div>
      </Field>

      {pack.kind === 'institution' && (
        <Field label="Institution">
          <div className="flex gap-2">
            <input value={institution} onChange={e => setInstitution(e.target.value)} className={input} />
            <button type="button" disabled={busy} onClick={() => update({ institution })} className={btnLight}>
              Save
            </button>
          </div>
        </Field>
      )}

      {manual && (
        <Field label="Ends on (blank: no end)">
          <div className="flex gap-2">
            <input type="date" value={endsOn} onChange={e => setEndsOn(e.target.value)} className={input} />
            <button type="button" disabled={busy} onClick={() => update({ endsOn })} className={btnLight}>
              Save
            </button>
          </div>
        </Field>
      )}

      <Field label="Note">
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
          Remove pack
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
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load the owner panel.'))
  }, [api])
  useEffect(load, [load])

  const endTrial = async (t: Trial) => {
    if (!window.confirm(`End the free trial of ${t.email || 'this account'} now?`)) return
    setTrialMsg('')
    try {
      await api('/edu/owner/trial/end', { method: 'POST', body: JSON.stringify({ id: t.id }) })
      load()
    } catch (e) {
      setTrialMsg(e instanceof Error ? e.message : 'Could not end the trial.')
    }
  }

  return (
    <div className="mt-10">
      <div className="rounded-[20px] bg-[#13111E] p-7 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[24px] font-black tracking-[-0.5px]">bhusku owner</span>
          <span className="rounded-full bg-[#16A34A]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#6EE7A0]">Full access</span>
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A95BC]">Owner consoles</p>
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
          <h2 className="mt-10 text-[18px] font-extrabold text-[#13111E]">edU pack</h2>
          <p className="mt-1 text-[13px] text-[#6B6785]">Inaugural offer: {data.offerOpen ? 'open' : 'closed'}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Figure label="Active packs" value={data.figures.activePacks} hint={`${data.figures.institutionPacks} institution, ${data.figures.personalPacks} personal`} />
            <Figure label="Monthly value" value={inr(data.figures.monthlyINR)} />
            <Figure label="Free trials" value={data.figures.trialsRunning} hint={`Running, ${data.figures.trialsEnded} ended`} />
            <Figure label="Institution members" value={data.figures.members} hint={`${data.figures.checkoutsOpen} unpaid checkouts (30 days)`} />
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] font-extrabold text-[#13111E]">Packs</h2>
          </div>
          <div className="mt-3">
            <AddPack api={api} onDone={load} />
          </div>
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">For</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Apps</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Members</th>
                  <th className="px-4 py-3">Renews or ends</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.packs.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-[#9A95BC]">No packs yet.</td>
                  </tr>
                )}
                {data.packs.map(p => {
                  const open = openId === p.id
                  const state = !p.enabled ? 'off' : p.active ? (p.plan === 'manual' ? 'active' : p.status) : p.status
                  return (
                    <PackRows key={p.id}>
                      <tr className="border-t border-[#F3F0FF]">
                        <td className="px-4 py-3 text-[#13111E]">{p.kind === 'institution' ? p.institution || 'Institution' : 'Personal'}</td>
                        <td className="px-4 py-3">{p.adminEmail || p.email || '-'}</td>
                        <td className="px-4 py-3">{planLabel(p)}</td>
                        <td className="px-4 py-3">{appsLabel(p.apps)}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.active && p.enabled ? 'bg-[#E7F8EE] text-[#15803D]' : 'bg-[#F3F0FF] text-[#6B6785]'}`}>{state}</span>
                        </td>
                        <td className="px-4 py-3">{p.kind === 'institution' ? p.members : '-'}</td>
                        <td className="px-4 py-3">{p.plan === 'manual' && !p.currentPeriodEnd ? 'No end' : day(p.currentPeriodEnd)}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => setOpenId(open ? '' : p.id)} className="text-[12.5px] font-bold text-[#7C6FE0]">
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

          <h2 className="mt-10 text-[18px] font-extrabold text-[#13111E]">Free trials</h2>
          {trialMsg && <p className="mt-2 text-[13px] text-[#B4232C]">{trialMsg}</p>}
          <div className="mt-3 overflow-x-auto rounded-[16px] border border-[#EFEBFF] bg-white">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead className="bg-[#F8F6FF] text-[11px] uppercase tracking-[0.08em] text-[#9A95BC]">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Ends</th>
                  <th className="px-4 py-3">Then</th>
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
                      <td className="px-4 py-3 text-[#13111E]">{t.email || '-'}</td>
                      <td className="px-4 py-3">{day(t.startedAt)}</td>
                      <td className="px-4 py-3">{day(t.endsAt)}</td>
                      <td className="px-4 py-3">{t.paid ? 'Bought the pack' : running ? 'Running' : 'Free plan'}</td>
                      <td className="px-4 py-3 text-right">
                        {running && (
                          <button type="button" onClick={() => endTrial(t)} className="text-[12.5px] font-bold text-[#B4232C]">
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
