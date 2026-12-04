'use client'

/**
 * What each bhusku app may read from the directory, field by field; who may
 * manage it; and what the organization calls its levels and sections.
 */
import { useState } from 'react'
import { useDir } from './DataPage'
import { APP_NAMES, fieldLabel, KINDS, labelsOf, ui, type Kind, type Labels } from './lib'

export function Sharing() {
  const { data } = useDir()
  const admin = data.role === 'admin'
  return (
    <div className="space-y-6">
      <div className={`${ui.card} p-5`}>
        <h3 className="text-[15px] font-extrabold text-[#13111E]">What each app can read</h3>
        <p className="mt-1 max-w-[720px] text-[13px] leading-[1.6] text-[#4B5275]">
          Each app reads only the fields ticked here, and only when you or a data manager is signed in to it. ID number and name are always included so an app can tell people apart. Fields marked personal are more sensitive: give them only to apps that need them.
        </p>
        <div className="mt-4 space-y-3">
          {Object.keys(APP_NAMES).map(app => <AppAccess key={app} app={app} disabled={!admin} />)}
        </div>
        {!admin && <p className="mt-3 text-[12.5px] text-[#8A86A8]">Only the administrator can change these.</p>}
      </div>
      {admin && <Managers />}
      {admin && <Naming />}
    </div>
  )
}

function AppAccess({ app, disabled }: { app: string; disabled: boolean }) {
  const { data, labels, api, reload } = useDir()
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('student')
  const current = data.access?.[app] || ({ student: [], staff: [] } as Record<Kind, string[]>)
  const [draft, setDraft] = useState<Record<Kind, string[]>>(current)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const catalogue = (data.catalogue || []).filter(f => f.kinds.includes(kind))
  const summary = (k: Kind) => (current[k].length ? `${current[k].length} fields` : 'No access')
  const changed = JSON.stringify(draft[kind]) !== JSON.stringify(current[kind])

  const toggle = (key: string) =>
    setDraft(d => {
      if (key === 'ref_no' || key === 'full_name') return d
      const has = d[kind].includes(key)
      const next = has ? d[kind].filter(k => k !== key) : [...d[kind], key, ...(d[kind].length ? [] : ['ref_no', 'full_name'])]
      return { ...d, [kind]: next }
    })

  const save = async (fields: string[]) => {
    setBusy(true)
    setError('')
    try {
      const r = await api('/dir/access', { method: 'PUT', body: JSON.stringify({ app, kind, fields }) })
      setDraft(d => ({ ...d, [kind]: r.fields }))
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-[12px] border border-[#EFEBFF]">
      <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="text-[14px] font-extrabold text-[#13111E]">{APP_NAMES[app]}</span>
        <span className="text-[12.5px] text-[#8A86A8]">
          {labels.student}: {summary('student')} · {labels.staff}: {summary('staff')} <span className="ml-2 text-[#685DBC]">{open ? 'Close' : 'Change'}</span>
        </span>
      </button>
      {open && (
        <div className="border-t border-[#EFEBFF] px-4 py-4">
          <div className="flex gap-1">
            {KINDS.map(k => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-[8px] px-3 py-1.5 text-[12.5px] font-bold ${kind === k ? 'bg-[#13111E] text-white' : 'text-[#4B5275] hover:bg-[#F5F3FF]'}`}>
                {k === 'student' ? labels.student : labels.staff}
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {catalogue.map(f => {
              const always = f.key === 'ref_no' || f.key === 'full_name'
              return (
                <label key={f.key} className={`flex items-center gap-2 text-[13px] ${always ? 'text-[#9A95BC]' : 'text-[#13111E]'}`}>
                  <input type="checkbox" disabled={disabled || always || busy} checked={always ? draft[kind].length > 0 : draft[kind].includes(f.key)} onChange={() => toggle(f.key)} />
                  {fieldLabel(f, labels)}
                  {f.sensitive && <span className="rounded-full bg-[#FFF4ED] px-1.5 text-[10.5px] font-bold text-[#B54708]">personal</span>}
                </label>
              )
            })}
          </div>
          {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
          {!disabled && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={ui.primary} disabled={!changed || busy} onClick={() => save(draft[kind])}>Save</button>
              <button type="button" className={ui.danger} disabled={busy || current[kind].length === 0} onClick={() => save([])}>No access</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Managers() {
  const { data, api, reload } = useDir()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (path: string, e: string) => {
    setBusy(true)
    setError('')
    try {
      await api(path, { method: 'POST', body: JSON.stringify({ email: e }) })
      setEmail('')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className={`${ui.card} p-5`}>
      <h3 className="text-[15px] font-extrabold text-[#13111E]">Data managers</h3>
      <p className="mt-1 max-w-[720px] text-[13px] leading-[1.6] text-[#4B5275]">
        People who can view, upload, change and export these records, here and in the apps. They sign in with their own bhusku account using this email.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(data.managers || []).map(m => (
          <span key={m} className="flex items-center gap-2 rounded-full border border-[#E4DFFA] px-3 py-1 text-[13px]">
            {m}
            <button type="button" aria-label={`Remove ${m}`} disabled={busy} className="font-bold text-[#B42318]" onClick={() => window.confirm(`Remove ${m} as a data manager?`) && run('/dir/managers/remove', m)}>×</button>
          </span>
        ))}
        {(data.managers || []).length === 0 && <span className="text-[13px] text-[#8A86A8]">None yet. Only you can open the directory.</span>}
      </div>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); run('/dir/managers', email) }}>
        <input type="email" className={`${ui.input} w-[280px]`} placeholder="name@organization.com" value={email} onChange={e => setEmail(e.target.value)} aria-label="Data manager email" />
        <button className={ui.primary} disabled={busy || !email.trim()}>Add</button>
      </form>
      {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
    </div>
  )
}

function Naming() {
  const { data, api, reload } = useDir()
  const [kind, setKind] = useState<'education' | 'organization'>(data.org.kind || 'education')
  const [labels, setLabels] = useState<Labels>(labelsOf(data.org))
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const pickKind = (k: 'education' | 'organization') => {
    setKind(k)
    setLabels(labelsOf({ ...data.org, kind: k, labels: {} }))
  }
  const save = async () => {
    setError('')
    try {
      await api('/dir/settings', { method: 'PUT', body: JSON.stringify({ kind, labels }) })
      setSaved(true)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    }
  }
  const names: [keyof Labels, string][] = [['level', 'Levels are called'], ['section', 'Sections are called'], ['session', 'Sessions are called'], ['student', 'Students are called'], ['staff', 'Staff are called']]
  return (
    <div className={`${ui.card} p-5`}>
      <h3 className="text-[15px] font-extrabold text-[#13111E]">Organization type and naming</h3>
      <p className="mt-1 text-[13px] text-[#4B5275]">The same directory works for institutions and other organizations. Choose the words your people use.</p>
      <div className="mt-3 flex gap-2">
        {(['education', 'organization'] as const).map(k => (
          <button key={k} type="button" onClick={() => pickKind(k)} className={`rounded-[9px] border px-3 py-1.5 text-[13px] font-bold ${kind === k ? 'border-[#13111E] bg-[#13111E] text-white' : 'border-[#E4DFFA] text-[#4B5275]'}`}>
            {k === 'education' ? 'Educational institution' : 'Other organization'}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {names.map(([k, label]) => (
          <label key={k} className="block text-[12px] font-bold text-[#4B5275]">
            {label}
            <input className={`${ui.input} mt-1 w-full`} value={labels[k]} onChange={e => { setSaved(false); setLabels(l => ({ ...l, [k]: e.target.value })) }} />
          </label>
        ))}
      </div>
      {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className={ui.primary} onClick={save}>Save</button>
        {saved && <span className="text-[12.5px] text-[#027A48]">Saved</span>}
      </div>
    </div>
  )
}
