/**
 * Shared pieces of the bhusku directory page: types matching the server
 * (schedU backend, handlers/directory.go), what an organization calls its
 * levels and sections, and reading and writing spreadsheets.
 */

export type Kind = 'student' | 'staff'
export const KINDS: Kind[] = ['student', 'staff']

export type FieldType = 'text' | 'paragraph' | 'number' | 'date' | 'email' | 'phone' | 'url' | 'checkbox' | 'radio' | 'dropdown' | 'multiselect' | 'list'

export type Field = {
  key: string
  label: string
  kinds: Kind[]
  type: FieldType
  choices?: string[]
  required?: boolean
  builtin?: boolean
  hidden?: boolean
  locked?: boolean
  sensitive?: boolean
  placement?: boolean
  aliases?: string[]
}

/** What each field type is called, with a hint. */
export const TYPE_INFO: Record<FieldType, { label: string; hint: string }> = {
  text: { label: 'Short text', hint: 'One line' },
  paragraph: { label: 'Paragraph', hint: 'Several lines' },
  number: { label: 'Number', hint: 'Digits only' },
  date: { label: 'Date', hint: 'Day, month, year' },
  email: { label: 'Email', hint: 'An email address' },
  phone: { label: 'Phone', hint: 'A phone number' },
  url: { label: 'Link', hint: 'A web address' },
  checkbox: { label: 'Checkbox', hint: 'Yes or no' },
  radio: { label: 'Radio buttons', hint: 'Pick one, all shown' },
  dropdown: { label: 'Dropdown', hint: 'Pick one from a list' },
  multiselect: { label: 'Multiple choice', hint: 'Pick any number' },
  list: { label: 'List', hint: 'Several values, comma separated' },
}

export const hasChoices = (t: FieldType) => t === 'radio' || t === 'dropdown' || t === 'multiselect'

export type IDRule = { mode: 'manual' | 'auto'; format: string; next: number }

/** An ID number from a format: "{seq}/{yy}" with 1211 and 2026 gives "1211/26". */
export function formatID(format: string, seq: number, year: number) {
  return format.trim().replace(/\{(seq(?::(\d))?|yy|yyyy)\}/g, (_, tok: string, pad?: string) => {
    if (tok === 'yy') return String(year % 100).padStart(2, '0')
    if (tok === 'yyyy') return String(year)
    return pad ? String(seq).padStart(Number(pad), '0') : String(seq)
  })
}

/** Why a format cannot be used, or ''. Matches the server's check. */
export function formatProblem(format: string) {
  const f = format.trim()
  if (!f || f.length > 40) return 'The format needs 1 to 40 characters.'
  if (!f.includes('{seq')) return 'The format needs {seq}, the running number.'
  if (/[{}]/.test(f.replace(/\{(seq(?::\d)?|yy|yyyy)\}/g, ''))) return 'The format can use {seq}, {seq:4}, {yy} and {yyyy}.'
  return ''
}

export type Session = { id: string; name: string; startsOn: string; endsOn: string; current: boolean }
export type Level = { id: string; name: string; rank: number }
export type Section = { id: string; sessionId: string; levelId: string; name: string; leadId: string; count: number }
export type Person = { id: string; kind: Kind; fields: Record<string, string>; levelId: string; sectionId: string; outcome: string; addedBy?: string; updatedBy?: string }
export type AppStatus = { appCount: number; notShared: number; notInApp: number; checkedAt: string }
export type Shared = { added: Partial<Record<Kind, number>>; updated: Partial<Record<Kind, number>>; last: string; status?: Partial<Record<Kind, AppStatus>> }

/** Records apps hold that are not in the directory yet, across apps. */
export const notSharedTotal = (o: Overview) => Object.values(o.fromApps || {}).reduce((n, s) => n + Object.values(s.status || {}).reduce((m, st) => m + (st?.notShared || 0), 0), 0)

export type Overview = {
  role: 'admin' | 'manager' | 'member'
  app: string
  org: { name: string; kind?: 'education' | 'organization'; labels?: Partial<Labels> }
  sealed?: boolean
  fields?: Record<Kind, Field[]>
  schema?: Record<Kind, Field[]>
  idRules?: Record<Kind, IDRule>
  idYear?: number
  types?: FieldType[]
  sessions?: Session[]
  currentSessionId?: string
  levels?: Level[]
  sections?: Section[]
  counts?: Record<Kind, number>
  access?: Record<string, Record<Kind, string[]>>
  managers?: string[]
  fromApps?: Record<string, Shared>
}

export type Labels = { level: string; section: string; session: string; student: string; staff: string }

/** What the organization calls things, with defaults for its kind. */
export function labelsOf(o: Overview['org']): Labels {
  const base: Labels =
    o.kind === 'organization'
      ? { level: 'Department', section: 'Team', session: 'Year', student: 'Members', staff: 'Staff' }
      : { level: 'Class', section: 'Section', session: 'Session', student: 'Students', staff: 'Staff' }
  return { ...base, ...(o.labels || {}) }
}

/** A field's label, using the organization's words for level and section. */
export function fieldLabel(f: Field, l: Labels) {
  if (f.key === 'level' && f.label === 'Level') return l.level
  if (f.key === 'section' && f.label === 'Section') return l.section
  return f.label
}

export const APP_NAMES: Record<string, string> = { schedu: 'schedU', formu: 'formU', revu: 'revU', execu: 'execU' }

export const OUTCOMES: { key: string; label: string }[] = [
  { key: 'promote', label: 'Promote' },
  { key: 'detain', label: 'Detain' },
  { key: 'continue', label: 'Continue' },
  { key: 'leave', label: 'Left' },
  { key: 'graduate', label: 'Graduated' },
]

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Which field a spreadsheet heading means, for kind, or ''. */
export function matchColumn(fields: Field[], kind: Kind, heading: string, l: Labels): string {
  const h = norm(heading)
  if (!h) return ''
  for (const f of fields) {
    if (!f.kinds.includes(kind)) continue
    const names = [f.key, f.label, fieldLabel(f, l), ...(f.aliases || [])]
    if (names.some(n => norm(n) === h)) return f.key
  }
  return ''
}

/** Parse CSV text (quotes, commas and new lines inside quotes). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const t = text.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (quoted) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter(r => r.some(c => c.trim() !== ''))
}

const csvCell = (v: string) => {
  // A leading = + - @ would run as a formula in Excel: keep it as text.
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function toCSV(rows: string[][]) {
  return '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Read an uploaded CSV or Excel file as rows of text. */
export async function readTable(file: File): Promise<string[][]> {
  if (/\.(xlsx|xlsm)$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/browser')
    const sheet = await readSheet(file)
    return sheet
      .map(r =>
        r.map(c => {
          if (c === null || c === undefined) return ''
          if (c instanceof Date) return `${c.getUTCFullYear()}-${pad(c.getUTCMonth() + 1)}-${pad(c.getUTCDate())}`
          return String(c)
        }),
      )
      .filter(r => r.some(c => c.trim() !== ''))
  }
  if (/\.xls$/i.test(file.name)) throw new Error('Save the file as .xlsx or .csv first (older .xls files are not read).')
  return parseCSV(await file.text())
}

export const dateLabel = (iso: string) =>
  iso ? new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

/** Mask a sensitive value: keep the last few characters. */
export function mask(v: string) {
  if (!v) return ''
  if (v.length <= 4) return '••••'
  return '••••' + v.slice(-3)
}

/** Shared button and input styles. */
export const ui = {
  primary: 'rounded-[10px] bg-[#13111E] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50',
  secondary: 'rounded-[10px] border border-[#E4DFFA] bg-white px-4 py-2 text-[13px] font-bold text-[#13111E] hover:border-[#7C6FE0] disabled:opacity-50',
  danger: 'rounded-[10px] border border-[#F5C2C0] bg-white px-4 py-2 text-[13px] font-bold text-[#B42318] hover:bg-[#FEF3F2] disabled:opacity-50',
  input: 'rounded-[9px] border border-[#E4DFFA] bg-white px-3 py-2 text-[13px] text-[#13111E] outline-none focus:border-[#7C6FE0]',
  card: 'rounded-[16px] border border-[#EFEBFF] bg-white',
  label: 'text-[11px] font-bold uppercase tracking-[0.1em] text-[#9A95BC]',
}

/** English plural of a label: Class -> Classes, Section -> Sections. */
export function plural(w: string) {
  if (/(s|x|z|ch|sh)$/i.test(w)) return w + 'es'
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + 'ies'
  return w + 's'
}
