'use client'

/**
 * Upload students or staff from a spreadsheet (Excel or CSV). Columns are
 * matched to the standard fields by their headings and can be changed before
 * anything is saved. A person is matched on their ID number, so uploading
 * the same sheet again updates instead of duplicating; empty cells never
 * erase what is kept.
 */
import { useMemo, useState } from 'react'
import { useDir } from './DataPage'
import { download, fieldLabel, matchColumn, readTable, toCSV, ui, type Kind } from './lib'

const CHUNK = 2500

type Result = { added: number; updated: number; skipped: number; errors: { row: number; message: string }[] }

/** Bulk upload for one kind of record, shown inside its list. onSaved runs after rows are saved. */
export function Upload({ kind, onSaved }: { kind: Kind; onSaved?: () => void }) {
  const { data, labels, api, reload, sessionId } = useDir()
  const [fileName, setFileName] = useState('')
  const [table, setTable] = useState<string[][] | null>(null)
  const [map, setMap] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const fields = useMemo(() => data.fields?.[kind] || [], [data.fields, kind])
  const session = (data.sessions || []).find(s => s.id === sessionId)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setError('')
    setResult(null)
    try {
      const rows = await readTable(file)
      if (rows.length < 2) throw new Error('The file needs a heading row and at least one row of data.')
      setFileName(file.name)
      setTable(rows)
      setMap(rows[0].map(h => matchColumn(fields, kind, h, labels)))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The file could not be read.')
      setTable(null)
    }
  }


  const rule = data.idRules?.[kind]
  const auto = rule?.mode === 'auto'
  const refName = fields.find(f => f.key === 'ref_no')?.label || 'ID number'

  // Every field in use, in the organization's order. A second row says what
  // each column takes, so the sheet explains itself.
  const template = () => {
    const cols = fields.filter(f => f.key !== 'status')
    const hint = (f: (typeof cols)[number]) => {
      if (f.key === 'ref_no' && auto) return 'Leave empty to create automatically'
      const req = f.required || f.key === 'full_name' ? 'Required. ' : ''
      if (f.choices?.length) return `${req}${f.type === 'multiselect' ? 'Any of' : 'One of'}: ${f.choices.join(' / ')}`
      const t: Record<string, string> = { date: 'Date, e.g. 2014-05-21', checkbox: 'Yes or No', number: 'Number', email: 'Email', phone: 'Phone', url: 'Web address', list: 'Separate with commas', paragraph: 'Text' }
      return req + (t[f.type] || (f.placement ? 'Name as used in your structure' : 'Text'))
    }
    const rows = [cols.map(f => fieldLabel(f, labels)), cols.map(hint)]
    download(`${kind === 'student' ? 'students' : 'staff'}-template.csv`, toCSV(rows))
  }

  const mapped = map.filter(Boolean)
  const dupes = mapped.filter((k, i) => mapped.indexOf(k) !== i)
  const hasRef = auto || mapped.includes('ref_no') || (kind === 'staff' && mapped.includes('email'))
  const hasName = mapped.includes('full_name')
  const placement = mapped.some(k => k === 'level' || k === 'section' || k === 'roll_no')
  const ready = table && hasRef && hasName && dupes.length === 0 && (!placement || sessionId)

  const save = async () => {
    if (!table) return
    setBusy(true)
    setError('')
    // Skip the template's explanation row if it was left in.
    const skip = table[1]?.some(c => /^(Required\.|Leave empty to create automatically|One of: |Any of: )/.test(c.trim())) ? 1 : 0
    const body = table.slice(1 + skip)
    const rows = body.map(r => {
      const o: Record<string, string> = {}
      map.forEach((k, i) => { if (k && r[i] !== undefined && r[i].trim() !== '') o[k] = r[i] })
      return o
    })
    const total: Result = { added: 0, updated: 0, skipped: 0, errors: [] }
    try {
      for (let i = 0; i < rows.length; i += CHUNK) {
        setProgress(`Saving rows ${i + 1} to ${Math.min(i + CHUNK, rows.length)} of ${rows.length}...`)
        const r: Result = await api('/dir/people/import', {
          method: 'POST',
          body: JSON.stringify({ kind, sessionId, rows: rows.slice(i, i + CHUNK), source: fileName }),
        })
        total.added += r.added
        total.updated += r.updated
        total.skipped += r.skipped
        // The sheet's row number: heading is row 1.
        total.errors.push(...r.errors.map(e => ({ row: e.row + i + 1 + skip, message: e.message })))
      }
      setResult(total)
      setTable(null)
      await reload()
      onSaved?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The upload did not finish.')
      if (total.added + total.updated) setResult(total)
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${ui.primary} cursor-pointer`}>
          Choose Excel or CSV file
          <input type="file" accept=".xlsx,.xlsm,.csv,text/csv" className="hidden" onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <button type="button" className={ui.secondary} onClick={template}>Download template</button>
      </div>
      <p className="mt-3 max-w-[720px] text-[12.5px] leading-[1.6] text-[#8A86A8]">
        The first row must be the column headings. Each person needs {auto ? `a name; an empty ${refName.toLowerCase()} is created automatically` : `a ${refName.toLowerCase()} and a name`}. The template has every field you use; its second row only explains them. Uploading again updates the same people; empty cells do not erase anything.
        {session ? ` ${labels.level}, ${labels.section.toLowerCase()} and roll number go into ${session.name}.` : ''}
      </p>

      {error && <p className="mt-4 rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>}

      {result && (
        <div className={`${ui.card} mt-5 p-5`}>
          <p className="text-[14px] font-bold text-[#13111E]">
            {result.added} added, {result.updated} updated{result.skipped ? `, ${result.skipped} skipped` : ''}.
          </p>
          {result.errors.length > 0 && (
            <>
              <p className="mt-3 text-[13px] font-bold text-[#B42318]">Rows not saved</p>
              <ul className="mt-1 max-h-[240px] overflow-y-auto text-[12.5px] text-[#4B5275]">
                {result.errors.map(e => <li key={e.row}>Row {e.row}: {e.message}</li>)}
              </ul>
              <p className="mt-2 text-[12px] text-[#8A86A8]">Fix these rows in your file and upload it again; rows already saved are only updated.</p>
            </>
          )}
        </div>
      )}

      {table && (
        <div className={`${ui.card} mt-5 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-bold text-[#13111E]">{fileName}</p>
              <p className="text-[12.5px] text-[#8A86A8]">{table.length - 1} rows · match each column to a field</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className={ui.secondary} onClick={() => setTable(null)}>Cancel</button>
              <button type="button" className={ui.primary} disabled={!ready || busy} onClick={save}>{busy ? 'Saving...' : `Save ${table.length - 1} rows`}</button>
            </div>
          </div>
          {progress && <p className="mt-3 text-[12.5px] text-[#685DBC]">{progress}</p>}
          {!hasRef && <p className="mt-3 text-[12.5px] text-[#B54708]">Choose which column is the {refName.toLowerCase()}{kind === 'staff' ? ' (or email)' : ''}.</p>}
          {!hasName && <p className="mt-1 text-[12.5px] text-[#B54708]">Choose which column is the full name.</p>}
          {dupes.length > 0 && <p className="mt-1 text-[12.5px] text-[#B54708]">Two columns are matched to the same field.</p>}
          {placement && !sessionId && <p className="mt-1 text-[12.5px] text-[#B54708]">Create a {labels.session.toLowerCase()} first: {labels.level.toLowerCase()} and {labels.section.toLowerCase()} belong to one.</p>}

          <div className="mt-4 overflow-x-auto">
            <table className="text-left text-[12.5px]">
              <thead>
                <tr>
                  {table[0].map((h, i) => (
                    <th key={i} className="min-w-[150px] border-b border-[#EFEBFF] px-2 pb-2 align-bottom">
                      <span className="block truncate text-[11px] font-bold uppercase tracking-[0.06em] text-[#9A95BC]">{h || `Column ${i + 1}`}</span>
                      <select
                        className={`${ui.input} mt-1 w-full py-1 text-[12px] ${map[i] ? '' : 'text-[#9A95BC]'}`}
                        value={map[i] || ''}
                        aria-label={`Field for ${h}`}
                        onChange={e => setMap(m => m.map((v, j) => (j === i ? e.target.value : v)))}
                      >
                        <option value="">Do not import</option>
                        {fields.map(f => <option key={f.key} value={f.key}>{fieldLabel(f, labels)}</option>)}
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.slice(1, 6).map((r, ri) => (
                  <tr key={ri}>
                    {table[0].map((_, i) => <td key={i} className={`max-w-[200px] truncate px-2 py-1.5 ${map[i] ? 'text-[#13111E]' : 'text-[#C9C5DE]'}`}>{r[i]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            {table.length > 6 && <p className="mt-2 text-[12px] text-[#8A86A8]">Showing the first 5 rows.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
