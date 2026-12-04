'use client'

/**
 * Levels (classes, departments) in order, and their sections in the chosen
 * session: add, rename, reorder, remove empty ones, set a class teacher,
 * reshuffle a level across its sections, and renumber rolls by name.
 */
import { useEffect, useState } from 'react'
import { useDir } from './DataPage'
import { plural, ui, type Level, type Person, type Section } from './lib'

export function Structure() {
  const { data, labels, api, reload, sessionId } = useDir()
  const levels = data.levels || []
  const sections = (data.sections || []).filter(s => s.sessionId === sessionId)
  const [newLevel, setNewLevel] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [staff, setStaff] = useState<Person[]>([])
  const [shuffling, setShuffling] = useState<Level | null>(null)

  useEffect(() => {
    api('/dir/people?kind=staff')
      .then(r => setStaff((r.people as Person[]).filter(p => (p.fields.status || 'active') === 'active')))
      .catch(() => setStaff([]))
  }, [api])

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
  const post = (path: string, body: unknown, method = 'POST') => api(path, { method, body: JSON.stringify(body) })

  const moveLevel = (i: number, by: number) => {
    const ids = levels.map(l => l.id)
    const j = i + by
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    run(() => post('/dir/levels/order', { ids }, 'PUT'))
  }

  const L = labels.level.toLowerCase()
  const S = labels.section.toLowerCase()

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input className={`${ui.input} w-[220px]`} placeholder={`New ${L}, e.g. ${data.org.kind === 'organization' ? 'Finance' : 'Class 6'}`} value={newLevel} onChange={e => setNewLevel(e.target.value)} aria-label={`New ${L}`} />
        <button
          type="button"
          className={ui.primary}
          disabled={!newLevel.trim() || busy}
          onClick={() => run(async () => { await post('/dir/levels', { name: newLevel }); setNewLevel('') })}
        >
          Add {L}
        </button>
        <p className="ml-auto text-[12.5px] text-[#8A86A8]">{plural(labels.section)} belong to the {labels.session.toLowerCase()} chosen above.</p>
      </div>
      {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}

      {levels.length === 0 ? (
        <div className={`${ui.card} mt-4 p-10 text-center`}>
          <p className="text-[14px] font-bold text-[#13111E]">No {plural(L)} yet</p>
          <p className="mt-1 text-[13px] text-[#4B5275]">Add them here, or upload a spreadsheet with {L} and {S} columns and they are made for you.</p>
        </div>
      ) : (
        <div className={`${ui.card} mt-4 divide-y divide-[#F5F3FF]`}>
          {levels.map((l, i) => (
            <LevelRow
              key={l.id}
              level={l}
              sections={sections.filter(s => s.levelId === l.id)}
              staff={staff}
              first={i === 0}
              last={i === levels.length - 1}
              busy={busy}
              onUp={() => moveLevel(i, -1)}
              onDown={() => moveLevel(i, 1)}
              run={run}
              post={post}
              onShuffle={() => setShuffling(l)}
            />
          ))}
        </div>
      )}

      {shuffling && <Shuffle level={shuffling} sections={sections.filter(s => s.levelId === shuffling.id)} onClose={() => setShuffling(null)} />}
    </div>
  )
}

function LevelRow(props: {
  level: Level
  sections: Section[]
  staff: Person[]
  first: boolean
  last: boolean
  busy: boolean
  onUp: () => void
  onDown: () => void
  onShuffle: () => void
  run: (fn: () => Promise<unknown>) => Promise<void>
  post: (path: string, body: unknown, method?: string) => Promise<unknown>
}) {
  const { labels, sessionId } = useDir()
  const { level, sections, staff, run, post, busy } = props
  const [adding, setAdding] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const S = labels.section.toLowerCase()

  return (
    <div className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <button type="button" aria-label="Move up" disabled={props.first || busy} onClick={props.onUp} className="text-[10px] leading-none text-[#9A95BC] disabled:opacity-30">▲</button>
          <button type="button" aria-label="Move down" disabled={props.last || busy} onClick={props.onDown} className="text-[10px] leading-none text-[#9A95BC] disabled:opacity-30">▼</button>
        </div>
        {renaming !== null ? (
          <form
            className="flex gap-2"
            onSubmit={e => { e.preventDefault(); run(async () => { await post(`/dir/levels/${level.id}`, { name: renaming }, 'PUT'); setRenaming(null) }) }}
          >
            <input className={ui.input} value={renaming} onChange={e => setRenaming(e.target.value)} autoFocus aria-label="Name" />
            <button className={ui.primary} disabled={busy}>Save</button>
            <button type="button" className={ui.secondary} onClick={() => setRenaming(null)}>Cancel</button>
          </form>
        ) : (
          <span className="text-[15px] font-extrabold text-[#13111E]">{level.name}</span>
        )}
        <span className="text-[12.5px] text-[#8A86A8]">{sections.reduce((n, s) => n + s.count, 0)} {labels.student.toLowerCase()}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {sections.length > 1 && <button type="button" className={ui.secondary} onClick={props.onShuffle}>Reshuffle</button>}
          <button type="button" className={ui.secondary} onClick={() => setRenaming(level.name)}>Rename</button>
          <button
            type="button"
            className={ui.danger}
            disabled={busy}
            onClick={() => window.confirm(`Delete ${level.name}? Only an empty ${labels.level.toLowerCase()} can be deleted.`) && run(() => post(`/dir/levels/${level.id}/remove`, {}))}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
        {sections.map(s => (
          <SectionChip key={s.id} section={s} level={level} staff={staff} run={run} post={post} busy={busy} />
        ))}
        {sessionId ? (
          <form
            className="flex gap-1.5"
            onSubmit={e => {
              e.preventDefault()
              const names = adding.split(/[,\s]+/).filter(Boolean)
              if (names.length) run(async () => { await post('/dir/sections', { sessionId, levelId: level.id, names }); setAdding('') })
            }}
          >
            <input className={`${ui.input} w-[150px] py-1.5`} placeholder={`Add ${S}s: A, B, C`} value={adding} onChange={e => setAdding(e.target.value)} aria-label={`Add ${S}s to ${level.name}`} />
            <button className={`${ui.secondary} py-1.5`} disabled={!adding.trim() || busy}>Add</button>
          </form>
        ) : (
          <span className="text-[12.5px] text-[#8A86A8]">Create a {labels.session.toLowerCase()} to add {S}s.</span>
        )}
      </div>
    </div>
  )
}

function SectionChip({ section, level, staff, run, post, busy }: { section: Section; level: Level; staff: Person[]; busy: boolean; run: (fn: () => Promise<unknown>) => Promise<void>; post: (path: string, body: unknown, method?: string) => Promise<unknown> }) {
  const { labels, sessionId } = useDir()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(section.name)
  const lead = staff.find(p => p.id === section.leadId)
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)} className="rounded-[10px] border border-[#E4DFFA] bg-[#FBFAFF] px-3 py-1.5 text-left hover:border-[#7C6FE0]">
        <span className="text-[13px] font-bold text-[#13111E]">{level.name} {section.name}</span>
        <span className="ml-2 text-[12px] text-[#8A86A8]">{section.count}</span>
        {lead && <span className="block text-[11.5px] text-[#685DBC]">{lead.fields.full_name}</span>}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-[260px] rounded-[12px] border border-[#E4DFFA] bg-white p-3 shadow-lg">
          <label className="block text-[12px] font-bold text-[#4B5275]">
            Name
            <input className={`${ui.input} mt-1 w-full`} value={name} onChange={e => setName(e.target.value)} />
          </label>
          <label className="mt-2 block text-[12px] font-bold text-[#4B5275]">
            {labels.level === 'Class' ? 'Class teacher' : 'Lead'}
            <select
              className={`${ui.input} mt-1 w-full`}
              value={section.leadId}
              onChange={e => run(() => post(`/dir/sections/${section.id}`, { leadId: e.target.value }, 'PUT'))}
            >
              <option value="">None</option>
              {staff.map(p => <option key={p.id} value={p.id}>{p.fields.full_name}</option>)}
            </select>
          </label>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" className={`${ui.primary} py-1.5`} disabled={busy || !name.trim() || name === section.name} onClick={() => run(async () => { await post(`/dir/sections/${section.id}`, { name }, 'PUT'); setOpen(false) })}>Save</button>
            <button type="button" className={`${ui.secondary} py-1.5`} disabled={busy || !section.count} onClick={() => run(() => post('/dir/placements/renumber', { sessionId, sectionId: section.id }))}>Renumber rolls</button>
            <button type="button" className={`${ui.danger} py-1.5`} disabled={busy || section.count > 0} title={section.count ? 'Move everyone out first' : ''} onClick={() => run(() => post(`/dir/sections/${section.id}/remove`, {}))}>Delete</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Shuffle({ level, sections, onClose }: { level: Level; sections: Section[]; onClose: () => void }) {
  const { labels, api, reload, sessionId } = useDir()
  const [chosen, setChosen] = useState<Set<string>>(new Set(sections.map(s => s.id)))
  const [mode, setMode] = useState<'balanced' | 'alphabetical'>('balanced')
  const [renumber, setRenumber] = useState(true)
  const [preview, setPreview] = useState<{ total: number; sizes: Record<string, number> } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const body = (dryRun: boolean) => JSON.stringify({ sessionId, levelId: level.id, sectionIds: sections.filter(s => chosen.has(s.id)).map(s => s.id), mode, renumber, dryRun })

  useEffect(() => {
    if (chosen.size === 0) return setPreview(null)
    api('/dir/placements/shuffle', { method: 'POST', body: body(true) }).then(setPreview).catch(e => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen, mode])

  const apply = async () => {
    setBusy(true)
    try {
      await api('/dir/placements/shuffle', { method: 'POST', body: body(false) })
      await reload()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work.')
      setBusy(false)
    }
  }
  const S = labels.section.toLowerCase()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#13111E]/30 p-4" onClick={onClose}>
      <div className="w-full max-w-[480px] rounded-[16px] bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Reshuffle ${level.name}`}>
        <h3 className="text-[17px] font-extrabold text-[#13111E]">Reshuffle {level.name}</h3>
        <p className="mt-1 text-[13px] text-[#4B5275]">Everyone in {level.name} is spread again across the {S}s you choose.</p>
        <p className={`${ui.label} mt-4`}>{plural(labels.section)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {sections.map(s => (
            <label key={s.id} className="flex items-center gap-1.5 rounded-[9px] border border-[#E4DFFA] px-3 py-1.5 text-[13px] font-semibold">
              <input type="checkbox" checked={chosen.has(s.id)} onChange={() => setChosen(c => { const n = new Set(c); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n })} />
              {s.name}
            </label>
          ))}
        </div>
        <p className={`${ui.label} mt-4`}>How</p>
        <div className="mt-2 grid gap-2">
          <label className="flex gap-2 text-[13px]"><input type="radio" checked={mode === 'balanced'} onChange={() => setMode('balanced')} /><span><b>Balanced</b>: even sizes, girls and boys spread evenly</span></label>
          <label className="flex gap-2 text-[13px]"><input type="radio" checked={mode === 'alphabetical'} onChange={() => setMode('alphabetical')} /><span><b>Alphabetical</b>: even sizes, in name order</span></label>
          <label className="mt-1 flex gap-2 text-[13px]"><input type="checkbox" checked={renumber} onChange={e => setRenumber(e.target.checked)} /><span>Renumber rolls by name afterwards</span></label>
        </div>
        {preview && (
          <p className="mt-4 rounded-[10px] bg-[#F8F6FF] px-4 py-2.5 text-[13px] text-[#4B5275]">
            {preview.total} {labels.student.toLowerCase()}:{' '}
            {sections.filter(s => chosen.has(s.id)).map(s => `${s.name} ${preview.sizes[s.id] || 0}`).join(', ')}
          </p>
        )}
        {error && <p className="mt-3 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" className={ui.primary} disabled={busy || !preview?.total} onClick={apply}>{busy ? 'Applying...' : 'Apply'}</button>
          <button type="button" className={ui.secondary} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
