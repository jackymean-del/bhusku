'use client'

/**
 * The organization's own fields for students or staff: rename, retype,
 * reorder, make required or personal, stop using a standard field, or add
 * fields of its own. The same list shapes the add form, the list, the
 * export and the bulk upload template. Also how ID numbers are made: typed
 * in, or made automatically from a format such as {seq}/{yy}.
 */
import { useState } from 'react'
import { useDir } from './DataPage'
import { Dialog } from './Dialog'
import { TYPE_INFO, fieldLabel, formatID, formatProblem, hasChoices, ui, type Field, type FieldType, type IDRule, type Kind } from './lib'

type Row = Field & { uid: number }
let nextUid = 1

const MUST_SHOW = ['ref_no', 'full_name']
const TOKENS: { tok: string; label: string }[] = [
  { tok: '{seq}', label: 'Running number' },
  { tok: '{seq:4}', label: 'Running number, 4 digits' },
  { tok: '{yy}', label: 'Year, 2 digits' },
  { tok: '{yyyy}', label: 'Year, 4 digits' },
]
const EXAMPLES = ['{seq}/{yy}', '{yyyy}/{seq:4}', 'ADM-{seq:5}', 'EMP{seq:3}']

export function FieldsEditor({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const { data, labels, api, reload } = useDir()
  const types = (data.types || Object.keys(TYPE_INFO)) as FieldType[]
  const year = data.idYear || new Date().getFullYear()
  const [rows, setRows] = useState<Row[]>(() => (data.schema?.[kind] || []).map(f => ({ ...f, choices: f.choices ? [...f.choices] : undefined, uid: nextUid++ })))
  const startRule: IDRule = data.idRules?.[kind] || { mode: 'manual', format: '{seq}', next: 1 }
  const [rule, setRule] = useState<IDRule>(startRule)
  const [open, setOpen] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const shown = rows.filter(r => !r.hidden)
  const unused = rows.filter(r => r.hidden)
  const idField = rows.find(r => r.key === 'ref_no')
  const idName = idField?.label || 'ID number'
  const problem = rule.mode === 'auto' ? formatProblem(rule.format) : ''

  const patch = (uid: number, p: Partial<Field>) => setRows(rs => rs.map(r => (r.uid === uid ? { ...r, ...p } : r)))
  const move = (uid: number, by: -1 | 1) =>
    setRows(rs => {
      // Move among the fields in use, keeping unused ones where they are.
      const vis = rs.filter(r => !r.hidden)
      const i = vis.findIndex(r => r.uid === uid)
      const j = i + by
      if (i < 0 || j < 0 || j >= vis.length) return rs
      ;[vis[i], vis[j]] = [vis[j], vis[i]]
      return [...vis, ...rs.filter(r => r.hidden)]
    })
  const remove = (r: Row) => {
    if (r.builtin) {
      patch(r.uid, { hidden: true })
      return
    }
    if (r.key && !window.confirm(`Remove "${r.label}"? Values already entered are kept, but no longer shown or uploaded. Add a field with the same name to bring them back.`)) return
    setRows(rs => rs.filter(x => x.uid !== r.uid))
  }
  const add = () => {
    const uid = nextUid++
    setRows(rs => [...rs.filter(r => !r.hidden), { uid, key: '', label: '', kinds: [kind], type: 'text' }, ...rs.filter(r => r.hidden)])
    setOpen(uid)
  }
  const setType = (r: Row, t: FieldType) => patch(r.uid, { type: t, choices: hasChoices(t) ? (r.choices?.length ? r.choices : ['Option 1', 'Option 2']) : undefined })

  const save = async () => {
    setError('')
    const blank = shown.find(r => !r.label.trim())
    if (blank) {
      setOpen(blank.uid)
      setError('Every field needs a name.')
      return
    }
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    try {
      const fields = rows.map(r => ({
        key: r.key,
        label: r.label,
        type: r.type,
        choices: hasChoices(r.type) ? (r.choices || []).map(c => c.trim()).filter(Boolean) : undefined,
        required: !!r.required,
        sensitive: !!r.sensitive,
        hidden: !!r.hidden,
      }))
      await api('/dir/fields', { method: 'PUT', body: JSON.stringify({ kind, fields }) })
      if (rule.mode !== startRule.mode || rule.format !== startRule.format || rule.next !== startRule.next) {
        await api('/dir/idrule', {
          method: 'PUT',
          body: JSON.stringify({ kind, mode: rule.mode, format: rule.format, next: rule.next !== startRule.next ? rule.next : 0 }),
        })
      }
      await reload()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  return (
    <Dialog
      wide
      eyebrow={kind === 'student' ? labels.student : labels.staff}
      title="Customize fields"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ui.primary} disabled={busy} onClick={save}>{busy ? 'Saving...' : 'Save fields'}</button>
          <button type="button" className={ui.secondary} onClick={onClose}>Cancel</button>
          {error && <span className="text-[13px] text-[#B42318]">{error}</span>}
        </>
      }
    >
      <p className="text-[13px] leading-[1.6] text-[#4B5275]">
        These fields make up the add form, the list, the export and the bulk upload template. Renaming a field keeps everything already entered in it. Apps read only the fields you allow under App access.
      </p>

      {/* ID numbers */}
      <section className="mt-5 rounded-[14px] border border-[#E4DFFA] bg-[#FBFAFF] p-4">
        <p className="text-[14px] font-bold text-[#13111E]">{idName}</p>
        <p className="mt-0.5 text-[12.5px] text-[#8A86A8]">Unique for every {kind === 'student' ? 'student' : 'staff member'}. Uploading again matches people on it.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ['manual', 'Entered by hand', 'You type it in or upload it.'],
              ['auto', 'Created automatically', 'Made from a format when left empty; you can still type one in.'],
            ] as const
          ).map(([m, t, d]) => (
            <label key={m} className={`flex min-w-[220px] flex-1 cursor-pointer gap-2.5 rounded-[12px] border bg-white p-3 ${rule.mode === m ? 'border-[#7C6FE0]' : 'border-[#E4DFFA]'}`}>
              <input type="radio" name="idmode" className="mt-1" checked={rule.mode === m} onChange={() => setRule(r => ({ ...r, mode: m }))} />
              <span>
                <span className="block text-[13px] font-bold text-[#13111E]">{t}</span>
                <span className="block text-[12px] text-[#8A86A8]">{d}</span>
              </span>
            </label>
          ))}
        </div>
        {rule.mode === 'auto' && (
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_160px]">
            <div>
              <label className="block">
                <span className="text-[12px] font-bold text-[#4B5275]">Format</span>
                <input className={`${ui.input} mt-1 w-full font-mono`} value={rule.format} maxLength={40} onChange={e => setRule(r => ({ ...r, format: e.target.value }))} />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TOKENS.map(t => (
                  <button key={t.tok} type="button" title={t.label} className="rounded-full border border-[#E4DFFA] bg-white px-2.5 py-1 font-mono text-[11.5px] text-[#4B5275] hover:border-[#7C6FE0]" onClick={() => setRule(r => ({ ...r, format: r.format + t.tok }))}>
                    {t.tok}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12px] leading-[1.6] text-[#8A86A8]">
                {TOKENS.map(t => `${t.tok} ${t.label.toLowerCase()}`).join(', ')}. Anything else is kept as typed. Examples:{' '}
                {EXAMPLES.map((ex, i) => (
                  <span key={ex}>
                    {i > 0 && ', '}
                    <button type="button" className="font-mono text-[#685DBC] underline" onClick={() => setRule(r => ({ ...r, format: ex }))}>{ex}</button>
                  </span>
                ))}
                . With a year in the format, the running number starts again at 1 each year.
              </p>
            </div>
            <div>
              <label className="block">
                <span className="text-[12px] font-bold text-[#4B5275]">Next number</span>
                <input type="number" min={1} className={`${ui.input} mt-1 w-full`} value={rule.next} onChange={e => setRule(r => ({ ...r, next: Math.max(1, Number(e.target.value) || 1) }))} />
              </label>
              <p className="mt-3 text-[12px] font-bold text-[#4B5275]">Next {idName.toLowerCase()}</p>
              <p className={`mt-1 font-mono text-[18px] font-extrabold ${problem ? 'text-[#B42318]' : 'text-[#13111E]'}`}>{problem ? '-' : formatID(rule.format, rule.next, year)}</p>
              {!problem && <p className="text-[11.5px] text-[#8A86A8]">then {formatID(rule.format, rule.next + 1, year)}</p>}
            </div>
            {problem && <p className="text-[12.5px] text-[#B42318] sm:col-span-2">{problem}</p>}
          </div>
        )}
      </section>

      {/* Fields in use */}
      <div className="mt-6 flex items-center justify-between">
        <p className={ui.label}>Fields in use ({shown.length})</p>
        <button type="button" className={ui.secondary} onClick={add}>Add a field</button>
      </div>
      <ul className="mt-2 divide-y divide-[#F2EFFF] rounded-[14px] border border-[#EFEBFF]">
        {shown.map((r, i) => {
          const isOpen = open === r.uid
          return (
            <li key={r.uid} className="px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-col">
                  <button type="button" aria-label="Move up" disabled={i === 0} className="px-1 text-[11px] leading-none text-[#8A86A8] hover:text-[#13111E] disabled:opacity-30" onClick={() => move(r.uid, -1)}>&#9650;</button>
                  <button type="button" aria-label="Move down" disabled={i === shown.length - 1} className="px-1 text-[11px] leading-none text-[#8A86A8] hover:text-[#13111E] disabled:opacity-30" onClick={() => move(r.uid, 1)}>&#9660;</button>
                </div>
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : r.uid)}>
                  <span className="text-[13.5px] font-bold text-[#13111E]">{r.label ? fieldLabel(r, labels) : <span className="text-[#B3A9D9]">New field</span>}</span>
                  <span className="ml-2 text-[12px] text-[#8A86A8]">{TYPE_INFO[r.type]?.label || r.type}</span>
                  {r.required && <span className="ml-2 rounded-full bg-[#F4F2FF] px-2 py-0.5 text-[11px] font-bold text-[#685DBC]">Required</span>}
                  {r.sensitive && <span className="ml-2 rounded-full bg-[#FFF6ED] px-2 py-0.5 text-[11px] font-bold text-[#B54708]">Personal</span>}
                  {!r.builtin && <span className="ml-2 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-bold text-[#027A48]">Your field</span>}
                </button>
                <button type="button" className="text-[12.5px] font-semibold text-[#685DBC]" onClick={() => setOpen(isOpen ? null : r.uid)}>{isOpen ? 'Done' : 'Edit'}</button>
                {!MUST_SHOW.includes(r.key) && (
                  <button type="button" className="text-[12.5px] font-semibold text-[#B42318]" onClick={() => remove(r)}>Remove</button>
                )}
              </div>
              {isOpen && (
                <div className="mt-3 grid gap-3 rounded-[12px] bg-[#FBFAFF] p-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-[12px] font-bold text-[#4B5275]">Name</span>
                    <input autoFocus className={`${ui.input} mt-1 w-full`} value={r.label} maxLength={60} placeholder="For example: Transport route" onChange={e => patch(r.uid, { label: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-bold text-[#4B5275]">Type</span>
                    {r.locked ? (
                      <span className="mt-1 block py-2 text-[13px] text-[#8A86A8]">{TYPE_INFO[r.type]?.label}. Fixed, because the directory relies on it.</span>
                    ) : (
                      <select className={`${ui.input} mt-1 w-full`} value={r.type} onChange={e => setType(r, e.target.value as FieldType)}>
                        {types.map(t => <option key={t} value={t}>{TYPE_INFO[t]?.label || t} - {TYPE_INFO[t]?.hint}</option>)}
                      </select>
                    )}
                  </label>
                  {hasChoices(r.type) && r.key !== 'status' && (
                    <label className="block sm:col-span-2">
                      <span className="text-[12px] font-bold text-[#4B5275]">Choices, one per line</span>
                      <textarea
                        className={`${ui.input} mt-1 min-h-[96px] w-full`}
                        value={(r.choices || []).join('\n')}
                        onChange={e => patch(r.uid, { choices: e.target.value.split('\n') })}
                      />
                    </label>
                  )}
                  <div className="flex flex-wrap gap-4 sm:col-span-2">
                    <label className="flex items-center gap-2 text-[13px] text-[#4B5275]">
                      <input type="checkbox" checked={!!r.required} disabled={MUST_SHOW.includes(r.key) || r.placement} onChange={e => patch(r.uid, { required: e.target.checked })} />
                      Required for new records
                    </label>
                    <label className="flex items-center gap-2 text-[13px] text-[#4B5275]">
                      <input type="checkbox" checked={!!r.sensitive} onChange={e => patch(r.uid, { sensitive: e.target.checked })} />
                      Personal (hidden until shown, flagged when shared with an app)
                    </label>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {unused.length > 0 && (
        <>
          <p className={`${ui.label} mt-6`}>Standard fields not in use ({unused.length})</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {unused.map(r => (
              <button key={r.uid} type="button" className="rounded-full border border-dashed border-[#D6D0F5] px-3 py-1.5 text-[12.5px] font-semibold text-[#4B5275] hover:border-[#7C6FE0]" onClick={() => patch(r.uid, { hidden: false })}>
                + {fieldLabel(r, labels)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-[#8A86A8]">Values kept in a field come back when you use it again.</p>
        </>
      )}
    </Dialog>
  )
}
