'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDir } from './DataPage'
import { Dialog } from './Dialog'
import { Upload } from './Upload'
import { FieldsEditor } from './Fields'
import { FieldInput } from './FieldInput'
import { APP_NAMES, download, fieldLabel, formatID, mask, plural, toCSV, ui, type Field, type Kind, type Person } from './lib'

const DEFAULT_COLUMNS: Record<Kind, string[]> = {
  student: ['ref_no', 'full_name', 'level', 'section', 'roll_no', 'guardian1_name', 'guardian1_phone', 'status'],
  staff: ['ref_no', 'full_name', 'designation', 'department', 'email', 'phone', 'status'],
}

export function People({ kind, source: startSource = '' }: { kind: Kind; source?: string }) {
  const { data, labels, api, reload, sessionId } = useDir()
  const fields = useMemo(() => data.fields?.[kind] || [], [data.fields, kind])
  const [people, setPeople] = useState<Person[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [level, setLevel] = useState('')
  const [section, setSection] = useState('')
  const [status, setStatus] = useState('active')
  const [source, setSource] = useState(startSource)
  const [reveal, setReveal] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<Person | 'new' | null>(null)
  const [uploading, setUploading] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const [moveTo, setMoveTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(0)
  const [perPage, setPerPage] = useState(50)
  const [more, setMore] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const r = await api(`/dir/people?kind=${kind}${sessionId ? `&session=${sessionId}` : ''}`)
      setPeople(r.people)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Records did not load.')
    }
  }, [api, kind, sessionId])

  useEffect(() => {
    setPicked(new Set())
    load()
  }, [load])

  const levels = data.levels || []
  const sections = (data.sections || []).filter(s => s.sessionId === sessionId)
  // The usual columns the organization still uses, then its own fields, up to 9.
  const columns = [
    ...DEFAULT_COLUMNS[kind].map(k => fields.find(f => f.key === k)).filter((f): f is Field => !!f),
    ...fields.filter(f => !f.builtin && f.type !== 'paragraph'),
  ].slice(0, 9)

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (people || []).filter(p => {
      if (status && (p.fields.status || 'active') !== status) return false
      if (source && (source === 'bhusku' ? p.addedBy !== 'bhusku' && !!p.addedBy : p.addedBy !== source && p.updatedBy !== source)) return false
      if (level && p.levelId !== level) return false
      if (section && p.sectionId !== section) return false
      if (needle && !Object.values(p.fields).some(v => v.toLowerCase().includes(needle))) return false
      return true
    })
  }, [people, q, level, section, status, source])

  // A page at a time, so the list never runs on for ever. Any change to what
  // is shown starts again from the first page.
  const pages = Math.max(1, Math.ceil(shown.length / perPage))
  useEffect(() => setPage(0), [q, level, section, status, source, perPage])
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1)
  }, [page, pages])
  const onPage = shown.slice(page * perPage, (page + 1) * perPage)
  const turn = (n: number) => {
    setPage(n)
    scroller.current?.scrollTo({ top: 0 })
  }

  useEffect(() => {
    if (!more) return
    const away = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !moreRef.current?.contains(e.target as Node)) setMore(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', away)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', away)
    }
  }, [more])

  const togglePick = (id: string) =>
    setPicked(s => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const allPicked = onPage.length > 0 && onPage.every(p => picked.has(p.id))

  const exportCSV = () => {
    const keys = fields.map(f => f.key)
    const rows = [fields.map(f => fieldLabel(f, labels)), ...shown.map(p => keys.map(k => p.fields[k] || ''))]
    download(`${kind === 'student' ? 'students' : 'staff'}-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows))
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work.')
    } finally {
      setBusy(false)
    }
  }

  const move = () =>
    run(async () => {
      const [lv, sec] = moveTo.split('|')
      await api('/dir/placements/move', { method: 'POST', body: JSON.stringify({ sessionId, personIds: [...picked], levelId: lv, sectionId: sec || '' }) })
      setPicked(new Set())
      setMoveTo('')
      await Promise.all([load(), reload()])
    })

  const remove = () =>
    run(async () => {
      if (!window.confirm(`Delete ${picked.size} record${picked.size === 1 ? '' : 's'} for good? They are removed from every session and every app that reads the directory. This cannot be undone.`)) return
      await api('/dir/people/remove', { method: 'POST', body: JSON.stringify({ ids: [...picked] }) })
      setPicked(new Set())
      await Promise.all([load(), reload()])
    })

  const cell = (p: Person, f: Field) => {
    const v = p.fields[f.key] || ''
    if (!v) return <span className="text-[#C9C5DE]">-</span>
    if (f.sensitive && !reveal) return <span className="text-[#8A86A8]">{mask(v)}</span>
    if (f.key === 'status' && v !== 'active') return <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11.5px] font-bold text-[#344054]">{v === 'left' ? 'Left' : 'Graduated'}</span>
    if (f.key === 'status') return <span className="text-[12.5px] text-[#027A48]">Active</span>
    return v
  }

  if (fields.length === 0) return <p className="text-[13.5px] text-[#4B5275]">No fields are available here.</p>

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A95BC]" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input className={`${ui.input} w-[240px] pl-9`} placeholder={`Search ${kind === 'student' ? labels.student.toLowerCase() : labels.staff.toLowerCase()}`} value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
        </div>
        {levels.length > 0 && (
          <select className={ui.input} value={level} onChange={e => { setLevel(e.target.value); setSection('') }} aria-label={labels.level}>
            <option value="">All {plural(labels.level).toLowerCase()}</option>
            {levels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        )}
        {level && sections.some(s => s.levelId === level) && (
          <select className={ui.input} value={section} onChange={e => setSection(e.target.value)} aria-label={labels.section}>
            <option value="">All {plural(labels.section).toLowerCase()}</option>
            {sections.filter(s => s.levelId === level).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select className={ui.input} value={status} onChange={e => setStatus(e.target.value)} aria-label="Status">
          <option value="active">Active</option>
          <option value="left">Left</option>
          <option value="graduated">Graduated</option>
          <option value="">Any status</option>
        </select>
        {(people || []).some(p => p.addedBy && p.addedBy !== 'bhusku') || source ? (
          <select className={ui.input} value={source} onChange={e => setSource(e.target.value)} aria-label="Source">
            <option value="">From anywhere</option>
            <option value="bhusku">Added on bhusku.com</option>
            {Object.entries(APP_NAMES).map(([a, n]) => <option key={a} value={a}>From {n}</option>)}
          </select>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <div ref={moreRef} className="relative">
            <button type="button" className={ui.secondary} aria-expanded={more} onClick={() => setMore(m => !m)}>
              More <span className="ml-1 text-[#9A95BC]">▾</span>
            </button>
            {more && (
              <div className="absolute right-0 top-11 z-30 w-[220px] rounded-[14px] border border-[#EFEBFF] bg-white p-1.5 shadow-[0_20px_50px_-20px_rgba(19,17,30,0.35)]">
                {[
                  { label: 'Bulk upload', act: () => setUploading(true), show: true },
                  { label: 'Export CSV', act: exportCSV, show: shown.length > 0 },
                  { label: reveal ? 'Hide personal details' : 'Show personal details', act: () => setReveal(r => !r), show: fields.some(f => f.sensitive) },
                  { label: 'Customize fields', act: () => setCustomizing(true), show: data.role === 'admin' && !!data.schema },
                ].filter(x => x.show).map(x => (
                  <button
                    key={x.label}
                    type="button"
                    onClick={() => { setMore(false); x.act() }}
                    className="block w-full rounded-[9px] px-3 py-2 text-left text-[13px] font-semibold text-[#13111E] hover:bg-[#F6F4FF]"
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" className={ui.primary} onClick={() => setEditing('new')}>Add {kind === 'student' ? 'student' : 'staff member'}</button>
        </div>
      </div>

      {picked.size > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[12px] bg-[#F8F6FF] px-4 py-2.5">
          <span className="text-[13px] font-bold text-[#13111E]">{picked.size} selected</span>
          {sessionId && levels.length > 0 && (
            <>
              <select className={ui.input} value={moveTo} onChange={e => setMoveTo(e.target.value)} aria-label="Move to">
                <option value="">Move to...</option>
                {levels.map(l => {
                  const secs = sections.filter(s => s.levelId === l.id)
                  return secs.length ? (
                    <optgroup key={l.id} label={l.name}>
                      {secs.map(s => <option key={s.id} value={`${l.id}|${s.id}`}>{l.name} {s.name}</option>)}
                    </optgroup>
                  ) : (
                    <option key={l.id} value={`${l.id}|`}>{l.name}</option>
                  )
                })}
              </select>
              <button type="button" className={ui.primary} disabled={!moveTo || busy} onClick={move}>Move</button>
            </>
          )}
          <button type="button" className={ui.danger} disabled={busy} onClick={remove}>Delete</button>
          <button type="button" className="text-[12.5px] font-semibold text-[#8A86A8]" onClick={() => setPicked(new Set())}>Clear</button>
        </div>
      )}

      {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}

      <div className={`${ui.card} mt-4 overflow-hidden`}>
        {people === null ? (
          <p className="p-8 text-center text-[13px] text-[#9A95BC]">Loading...</p>
        ) : people.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[14px] font-bold text-[#13111E]">No {kind === 'student' ? labels.student.toLowerCase() : labels.staff.toLowerCase()} yet</p>
            <p className="mt-1 text-[13px] text-[#4B5275]">Upload a spreadsheet, or add them one at a time.</p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" className={ui.primary} onClick={() => setUploading(true)}>Bulk upload</button>
              <button type="button" className={ui.secondary} onClick={() => setEditing('new')}>Add one</button>
            </div>
          </div>
        ) : shown.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-[#8A86A8]">Nothing matches. Try another search or filter.</p>
        ) : (
          <>
            {/* The list keeps to the screen: it scrolls inside, under headings that stay put. */}
            <div ref={scroller} className="max-h-[calc(100vh-290px)] min-h-[320px] overflow-auto">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur">
                  <tr className="text-[12px] font-semibold text-[#8A86A8] shadow-[inset_0_-1px_0_#EFEBFF]">
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" aria-label="Select this page" checked={allPicked} onChange={() => setPicked(s => {
                        const n = new Set(s)
                        onPage.forEach(p => (allPicked ? n.delete(p.id) : n.add(p.id)))
                        return n
                      })} />
                    </th>
                    {columns.map(f => <th key={f.key} className="whitespace-nowrap px-3 py-3">{fieldLabel(f, labels)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {onPage.map(p => (
                    <tr key={p.id} className="cursor-pointer border-b border-[#F5F3FF] last:border-0 hover:bg-[#FBFAFF]" onClick={() => setEditing(p)}>
                      <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" aria-label={`Select ${p.fields.full_name}`} checked={picked.has(p.id)} onChange={() => togglePick(p.id)} />
                      </td>
                      {columns.map(f => (
                        <td key={f.key} className={`whitespace-nowrap px-3 py-2.5 ${f.key === 'full_name' ? 'font-semibold text-[#13111E]' : 'text-[#4B5275]'}`}>{cell(p, f)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEBFF] px-4 py-2.5 text-[12.5px] text-[#6B6785]">
              <span>
                <b className="font-semibold text-[#13111E]">{(page * perPage + 1).toLocaleString('en-IN')}-{Math.min((page + 1) * perPage, shown.length).toLocaleString('en-IN')}</b> of {shown.length.toLocaleString('en-IN')}
              </span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5">
                  Rows
                  <select className="rounded-[7px] border border-[#E4DFFA] bg-white px-1.5 py-1 text-[12.5px] outline-none" value={perPage} onChange={e => setPerPage(Number(e.target.value))}>
                    {[25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => turn(page - 1)} className="grid h-8 w-8 place-items-center rounded-[8px] text-[16px] text-[#13111E] hover:bg-[#F6F4FF] disabled:text-[#D5D1E8] disabled:hover:bg-transparent">‹</button>
                  <span className="min-w-[72px] text-center">Page {page + 1} of {pages}</span>
                  <button type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => turn(page + 1)} className="grid h-8 w-8 place-items-center rounded-[8px] text-[16px] text-[#13111E] hover:bg-[#F6F4FF] disabled:text-[#D5D1E8] disabled:hover:bg-transparent">›</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {uploading && (
        <Dialog wide eyebrow={kind === 'student' ? labels.student : labels.staff} title={`Bulk upload ${kind === 'student' ? labels.student.toLowerCase() : labels.staff.toLowerCase()}`} onClose={() => setUploading(false)}>
          <Upload kind={kind} onSaved={load} />
        </Dialog>
      )}

      {customizing && <FieldsEditor kind={kind} onClose={() => setCustomizing(false)} />}

      {editing && (
        <PersonEditor
          kind={kind}
          person={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null)
            await Promise.all([load(), reload()])
          }}
        />
      )}
    </div>
  )
}

function PersonEditor({ kind, person, onClose, onSaved }: { kind: Kind; person: Person | null; onClose: () => void; onSaved: () => void }) {
  const { data, labels, api, sessionId } = useDir()
  const fields = data.fields?.[kind] || []
  const rule = data.idRules?.[kind]
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...(person?.fields || {}) }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: string) => setValues(s => ({ ...s, [k]: v }))
  const levelNames = (data.levels || []).map(l => l.name)
  const levelId = (data.levels || []).find(l => l.name === values.level)?.id
  const sectionNames = (data.sections || []).filter(s => s.sessionId === sessionId && s.levelId === levelId).map(s => s.name)

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      if (person) {
        const changed: Record<string, string> = {}
        for (const f of fields) if ((values[f.key] || '') !== (person.fields[f.key] || '')) changed[f.key] = values[f.key] || ''
        if (Object.keys(changed).length) await api(`/dir/people/${person.id}`, { method: 'PUT', body: JSON.stringify({ sessionId, fields: changed }) })
      } else {
        const r = await api('/dir/people/import', { method: 'POST', body: JSON.stringify({ kind, sessionId, rows: [values], source: 'added by hand' }) })
        if (r.errors?.length) throw new Error(r.errors[0].message)
      }
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  return (
    <Dialog
      wide
      eyebrow={kind === 'student' ? labels.student : labels.staff}
      title={person ? person.fields.full_name || 'Edit record' : kind === 'student' ? 'Add a student' : 'Add a staff member'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ui.primary} disabled={busy} onClick={save}>{busy ? 'Saving...' : person ? 'Save changes' : 'Add'}</button>
          <button type="button" className={ui.secondary} onClick={onClose}>Cancel</button>
          {error && <span className="text-[13px] text-[#B42318]">{error}</span>}
        </>
      }
    >
        <div className="grid gap-3.5 sm:grid-cols-2">
          {fields.map(f => {
            const id = `f-${f.key}`
            const wide = f.key === 'full_name' || f.type === 'paragraph' || f.type === 'multiselect' || f.type === 'radio' || f.type === 'list' || f.key === 'address'
            const list = f.key === 'level' ? levelNames : f.key === 'section' ? sectionNames : undefined
            const auto = f.key === 'ref_no' && !person && rule?.mode === 'auto'
            const required = !person && !f.placement && (f.key === 'ref_no' ? !auto : f.required || f.key === 'full_name')
            return (
              <div key={f.key} className={wide ? 'sm:col-span-2' : ''}>
                <label htmlFor={id} className="text-[12px] font-bold text-[#4B5275]">
                  {fieldLabel(f, labels)}
                  {required ? ' *' : ''}
                  {f.sensitive ? <span className="ml-1 font-semibold text-[#B3A9D9]">(personal)</span> : null}
                </label>
                <FieldInput
                  id={id}
                  field={f}
                  value={values[f.key] || ''}
                  onChange={v => set(f.key, v)}
                  suggestions={list}
                  disabled={f.placement && !sessionId}
                  placeholder={auto && rule ? `Created automatically if left empty (next: ${formatID(rule.format, rule.next, data.idYear || new Date().getFullYear())})` : undefined}
                />
              </div>
            )
          })}
        </div>
        {!sessionId && <p className="mt-3 text-[12.5px] text-[#8A86A8]">Create a {labels.session.toLowerCase()} to set {labels.level.toLowerCase()}, {labels.section.toLowerCase()} and roll number.</p>}
    </Dialog>
  )
}
