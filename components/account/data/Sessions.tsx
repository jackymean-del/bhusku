'use client'

/**
 * Sessions (academic years, terms, financial years) with start and end
 * dates, one of them current, and moving people from one session into the
 * next: promote, detain, continue, left, graduated.
 */
import { useEffect, useMemo, useState } from 'react'
import { useDir } from './DataPage'
import { dateLabel, OUTCOMES, plural, ui, type Kind, type Person, type Session } from './lib'

/** A sensible next session after s: the same dates one year on. */
function nextAfter(s?: Session) {
  if (!s) {
    const y = new Date().getMonth() >= 2 ? new Date().getFullYear() : new Date().getFullYear() - 1
    return { name: `${y}-${String(y + 1).slice(2)}`, startsOn: `${y}-04-01`, endsOn: `${y + 1}-03-31` }
  }
  const shift = (d: string) => `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`
  const m = s.name.match(/^(\d{4})\D+(\d{2,4})$/)
  const name = m ? `${Number(m[1]) + 1}-${String(Number(m[2].slice(-2)) + 1).padStart(2, '0')}` : ''
  return { name, startsOn: shift(s.startsOn), endsOn: shift(s.endsOn) }
}

export function Sessions() {
  const { data, labels, api, reload } = useDir()
  const sessions = data.sessions || []
  const current = sessions.find(s => s.current)
  const [form, setForm] = useState(() => ({ ...nextAfter(current), current: sessions.length === 0, copy: true }))
  const [editing, setEditing] = useState<Session | null>(null)
  const [moving, setMoving] = useState<Session | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work.')
    } finally {
      setBusy(false)
    }
  }

  const create = () =>
    run(async () => {
      await api('/dir/sessions', {
        method: 'POST',
        body: JSON.stringify({ name: form.name, startsOn: form.startsOn, endsOn: form.endsOn, current: form.current, copySectionsFrom: form.copy && current ? current.id : '' }),
      })
      setForm({ ...nextAfter({ ...form, id: '', current: false }), current: false, copy: true })
    })

  const S = labels.session.toLowerCase()

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        {error && <p className="mb-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
        <div className={`${ui.card} divide-y divide-[#F5F3FF]`}>
          {sessions.length === 0 && <p className="p-8 text-center text-[13px] text-[#4B5275]">No {plural(S)} yet. Create the first one.</p>}
          {sessions.map(s => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-[180px]">
                <p className="text-[15px] font-extrabold text-[#13111E]">
                  {s.name}
                  {s.current && <span className="ml-2 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-bold text-[#027A48]">Current</span>}
                </p>
                <p className="text-[12.5px] text-[#8A86A8]">{dateLabel(s.startsOn)} to {dateLabel(s.endsOn)}</p>
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                {sessions.length > 1 && <button type="button" className={ui.primary} onClick={() => setMoving(s)}>Move people in</button>}
                {!s.current && <button type="button" className={ui.secondary} disabled={busy} onClick={() => run(() => api(`/dir/sessions/${s.id}`, { method: 'PUT', body: JSON.stringify({ current: true }) }))}>Make current</button>}
                <button type="button" className={ui.secondary} onClick={() => setEditing(s)}>Edit</button>
                <button type="button" className={ui.danger} disabled={busy} onClick={() => window.confirm(`Delete ${s.name}? Only a ${S} nobody is placed in can be deleted.`) && run(() => api(`/dir/sessions/${s.id}/remove`, { method: 'POST' }))}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form className={`${ui.card} h-fit p-5`} onSubmit={e => { e.preventDefault(); create() }}>
        <h3 className="text-[15px] font-extrabold text-[#13111E]">New {S}</h3>
        <label className="mt-3 block text-[12px] font-bold text-[#4B5275]">
          Name
          <input className={`${ui.input} mt-1 w-full`} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="2027-28" required />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block text-[12px] font-bold text-[#4B5275]">
            Starts
            <input type="date" className={`${ui.input} mt-1 w-full`} value={form.startsOn} onChange={e => setForm(f => ({ ...f, startsOn: e.target.value }))} required />
          </label>
          <label className="block text-[12px] font-bold text-[#4B5275]">
            Ends
            <input type="date" className={`${ui.input} mt-1 w-full`} value={form.endsOn} onChange={e => setForm(f => ({ ...f, endsOn: e.target.value }))} required />
          </label>
        </div>
        {current && (
          <label className="mt-3 flex gap-2 text-[13px] text-[#4B5275]">
            <input type="checkbox" checked={form.copy} onChange={e => setForm(f => ({ ...f, copy: e.target.checked }))} />
            Copy the {plural(labels.section).toLowerCase()} of {current.name}
          </label>
        )}
        {sessions.length > 0 && (
          <label className="mt-2 flex gap-2 text-[13px] text-[#4B5275]">
            <input type="checkbox" checked={form.current} onChange={e => setForm(f => ({ ...f, current: e.target.checked }))} />
            Make it the current {S}
          </label>
        )}
        <button className={`${ui.primary} mt-4 w-full`} disabled={busy}>Create {S}</button>
        <p className="mt-3 text-[12px] leading-[1.5] text-[#8A86A8]">After creating it, use Move people in to promote or carry everyone over from the previous {S}.</p>
      </form>

      {editing && <EditSession session={editing} onClose={() => setEditing(null)} />}
      {moving && <MoveIn target={moving} onClose={() => setMoving(null)} />}
    </div>
  )
}

function EditSession({ session, onClose }: { session: Session; onClose: () => void }) {
  const { api, reload } = useDir()
  const [v, setV] = useState({ name: session.name, startsOn: session.startsOn, endsOn: session.endsOn })
  const [error, setError] = useState('')
  const save = async () => {
    try {
      await api(`/dir/sessions/${session.id}`, { method: 'PUT', body: JSON.stringify(v) })
      await reload()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13111E]/30 p-4" onClick={onClose}>
      <div className="w-full max-w-[400px] rounded-[16px] bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()} role="dialog" aria-label="Edit session">
        <label className="block text-[12px] font-bold text-[#4B5275]">
          Name
          <input className={`${ui.input} mt-1 w-full`} value={v.name} onChange={e => setV({ ...v, name: e.target.value })} />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block text-[12px] font-bold text-[#4B5275]">Starts<input type="date" className={`${ui.input} mt-1 w-full`} value={v.startsOn} onChange={e => setV({ ...v, startsOn: e.target.value })} /></label>
          <label className="block text-[12px] font-bold text-[#4B5275]">Ends<input type="date" className={`${ui.input} mt-1 w-full`} value={v.endsOn} onChange={e => setV({ ...v, endsOn: e.target.value })} /></label>
        </div>
        {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" className={ui.primary} onClick={save}>Save</button>
          <button type="button" className={ui.secondary} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

type Preview = { total: number; outcomes: Record<string, number>; byLevel: Record<string, number> }

function MoveIn({ target, onClose }: { target: Session; onClose: () => void }) {
  const { data, labels, api, reload, setSessionId } = useDir()
  const others = (data.sessions || []).filter(s => s.id !== target.id)
  const [from, setFrom] = useState(others.find(s => s.current)?.id || others[0]?.id || '')
  const [kind, setKind] = useState<Kind>('student')
  const [def, setDef] = useState('promote')
  const [outcomes, setOutcomes] = useState<Record<string, string>>({})
  const [people, setPeople] = useState<Person[]>([])
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Preview | null>(null)

  useEffect(() => {
    setDef(kind === 'student' ? 'promote' : 'continue')
    setOutcomes({})
  }, [kind])

  useEffect(() => {
    if (!from) return
    api(`/dir/people?kind=${kind}&session=${from}`)
      .then(r => setPeople((r.people as Person[]).filter(p => p.levelId && (p.fields.status || 'active') === 'active')))
      .catch(e => setError(e.message))
  }, [api, from, kind])

  const body = (dryRun: boolean) => JSON.stringify({ fromSessionId: from, kind, default: def, outcomes, dryRun, keepRollNumbers: false })

  useEffect(() => {
    if (!from) return
    api(`/dir/sessions/${target.id}/move`, { method: 'POST', body: body(true) }).then(setPreview).catch(e => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, kind, def, outcomes])

  const levelName = useMemo(() => Object.fromEntries((data.levels || []).map(l => [l.id, l.name])), [data.levels])
  const sectionName = useMemo(() => Object.fromEntries((data.sections || []).map(s => [s.id, s.name])), [data.sections])
  const byLevel = useMemo(() => {
    const m = new Map<string, Person[]>()
    for (const p of people) m.set(p.levelId, [...(m.get(p.levelId) || []), p])
    return [...m.entries()].sort((a, b) => (data.levels || []).findIndex(l => l.id === a[0]) - (data.levels || []).findIndex(l => l.id === b[0]))
  }, [people, data.levels])
  const choices = OUTCOMES.filter(o => (kind === 'student' ? o.key !== 'continue' : o.key === 'continue' || o.key === 'leave'))

  const apply = async () => {
    if (!window.confirm(`Move ${preview?.total || 0} ${kind === 'student' ? labels.student.toLowerCase() : labels.staff.toLowerCase()} into ${target.name}? Their places in ${target.name} are set now; anyone marked Left or Graduated is marked so in the directory.`)) return
    setBusy(true)
    setError('')
    try {
      const r = await api(`/dir/sessions/${target.id}/move`, { method: 'POST', body: body(false) })
      setDone(r)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work.')
    } finally {
      setBusy(false)
    }
  }

  const summary = (p: Preview) =>
    OUTCOMES.filter(o => p.outcomes[o.key]).map(o => `${o.label} ${p.outcomes[o.key]}`).join(' · ') || 'Nobody to move'

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#13111E]/30" onClick={onClose}>
      <div className="h-full w-full max-w-[640px] overflow-y-auto bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Move people into ${target.name}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className={ui.label}>Move people in</p>
            <h3 className="mt-1 text-[18px] font-extrabold text-[#13111E]">Into {target.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-[13px] font-bold text-[#8A86A8] hover:text-[#13111E]">Close</button>
        </div>

        {done ? (
          <div className="mt-6">
            <p className="rounded-[12px] bg-[#ECFDF3] px-4 py-3 text-[13.5px] text-[#027A48]">Done. {summary(done)}.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className={ui.primary} onClick={() => { setSessionId(target.id); onClose() }}>Open {target.name}</button>
              <button type="button" className={ui.secondary} onClick={() => { setDone(null); setKind(kind === 'student' ? 'staff' : 'student') }}>Move {kind === 'student' ? labels.staff.toLowerCase() : labels.student.toLowerCase()} too</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <label className="block text-[12px] font-bold text-[#4B5275]">From
                <select className={`${ui.input} mt-1 w-full`} value={from} onChange={e => setFrom(e.target.value)}>
                  {others.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className="block text-[12px] font-bold text-[#4B5275]">Who
                <select className={`${ui.input} mt-1 w-full`} value={kind} onChange={e => setKind(e.target.value as Kind)}>
                  <option value="student">{labels.student}</option>
                  <option value="staff">{labels.staff}</option>
                </select>
              </label>
              <label className="block text-[12px] font-bold text-[#4B5275]">Everyone, unless changed below
                <select className={`${ui.input} mt-1 w-full`} value={def} onChange={e => setDef(e.target.value)}>
                  {choices.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
                </select>
              </label>
            </div>
            {kind === 'student' && (
              <p className="mt-3 text-[12.5px] leading-[1.55] text-[#8A86A8]">
                Promote moves each to the next {labels.level.toLowerCase()} in the same {labels.section.toLowerCase()} (5 A to 6 A); from the last {labels.level.toLowerCase()} it marks them graduated. Detain keeps them in the same {labels.level.toLowerCase()}. Missing {plural(labels.section).toLowerCase()} are created. Roll numbers start empty: renumber them afterwards.
              </p>
            )}

            {preview && (
              <div className="mt-4 rounded-[12px] bg-[#F8F6FF] px-4 py-3 text-[13px] text-[#4B5275]">
                <p className="font-bold text-[#13111E]">{preview.total} to move: {summary(preview)}</p>
                {Object.keys(preview.byLevel).length > 0 && (
                  <p className="mt-1">In {target.name}: {Object.entries(preview.byLevel).map(([n, c]) => `${n} ${c}`).join(', ')}</p>
                )}
              </div>
            )}
            {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}

            <div className="mt-5 space-y-4">
              {byLevel.map(([levelId, list]) => (
                <details key={levelId} className={`${ui.card} p-4`}>
                  <summary className="cursor-pointer text-[13.5px] font-bold text-[#13111E]">
                    {levelName[levelId] || '-'} <span className="font-semibold text-[#8A86A8]">({list.length})</span>
                    {list.some(p => outcomes[p.id]) && <span className="ml-2 text-[12px] text-[#685DBC]">{list.filter(p => outcomes[p.id]).length} changed</span>}
                  </summary>
                  <div className="mt-3 divide-y divide-[#F5F3FF]">
                    {list.map(p => (
                      <div key={p.id} className="flex items-center gap-3 py-1.5 text-[13px]">
                        <span className="w-14 text-[#8A86A8]">{sectionName[p.sectionId] || ''} {p.fields.roll_no || ''}</span>
                        <span className="flex-1 font-semibold text-[#13111E]">{p.fields.full_name}</span>
                        <select
                          className={`${ui.input} py-1`}
                          value={outcomes[p.id] || def}
                          aria-label={`Outcome for ${p.fields.full_name}`}
                          onChange={e => setOutcomes(o => { const n = { ...o }; if (e.target.value === def) delete n[p.id]; else n[p.id] = e.target.value; return n })}
                        >
                          {choices.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {people.length === 0 && from && <p className="text-[13px] text-[#8A86A8]">Nobody active is placed in a {labels.level.toLowerCase()} in that {labels.session.toLowerCase()}.</p>}
            </div>

            <div className="sticky bottom-0 mt-6 flex gap-2 bg-white py-3">
              <button type="button" className={ui.primary} disabled={busy || !preview?.total} onClick={apply}>{busy ? 'Moving...' : `Move into ${target.name}`}</button>
              <button type="button" className={ui.secondary} onClick={onClose}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
