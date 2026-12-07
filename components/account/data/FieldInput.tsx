'use client'

/**
 * The input for one directory field, by its type. Values are kept as text,
 * as the server keeps them: a checkbox is "Yes" or "No", several choices are
 * joined with ", ".
 */
import { ui, type Field } from './lib'

const splitMany = (v: string) => v.split(',').map(s => s.trim()).filter(Boolean)

export function FieldInput({
  id,
  field: f,
  value,
  onChange,
  suggestions,
  disabled,
  placeholder,
}: {
  id: string
  field: Field
  value: string
  onChange: (v: string) => void
  suggestions?: string[]
  disabled?: boolean
  placeholder?: string
}) {
  const input = `${ui.input} mt-1 w-full`
  const choices = f.choices || []
  const nice = (c: string) => (f.key === 'status' ? c[0].toUpperCase() + c.slice(1) : c)

  switch (f.type) {
    case 'paragraph':
      return <textarea id={id} className={`${input} min-h-[88px]`} value={value} maxLength={5000} disabled={disabled} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    case 'checkbox':
      return (
        <label className="mt-2 flex items-center gap-2 text-[13px] text-[#4B5275]">
          <input id={id} type="checkbox" checked={value === 'Yes'} disabled={disabled} onChange={e => onChange(e.target.checked ? 'Yes' : 'No')} />
          Yes
        </label>
      )
    case 'dropdown':
      return (
        <select id={id} className={input} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
          <option value="">-</option>
          {value && !choices.includes(value) && <option value={value}>{value}</option>}
          {choices.map(c => <option key={c} value={c}>{nice(c)}</option>)}
        </select>
      )
    case 'radio':
      return (
        <div id={id} role="radiogroup" className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {choices.map(c => (
            <label key={c} className="flex items-center gap-1.5 text-[13px] text-[#13111E]">
              <input type="radio" name={id} checked={value === c} disabled={disabled} onChange={() => onChange(c)} />
              {nice(c)}
            </label>
          ))}
          {value && (
            <button type="button" className="text-[12px] font-semibold text-[#8A86A8]" onClick={() => onChange('')}>Clear</button>
          )}
        </div>
      )
    case 'multiselect': {
      const picked = splitMany(value)
      const toggle = (c: string) => onChange((picked.includes(c) ? picked.filter(x => x !== c) : [...picked, c]).join(', '))
      return (
        <div id={id} className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {choices.map(c => (
            <label key={c} className="flex items-center gap-1.5 text-[13px] text-[#13111E]">
              <input type="checkbox" checked={picked.includes(c)} disabled={disabled} onChange={() => toggle(c)} />
              {c}
            </label>
          ))}
        </div>
      )
    }
  }

  const type = { date: 'date', email: 'email', phone: 'tel', number: 'number', url: 'url' }[f.type as string] || 'text'
  return (
    <>
      <input
        id={id}
        className={input}
        type={type}
        step={f.type === 'number' ? 'any' : undefined}
        value={value}
        list={suggestions ? `${id}-list` : undefined}
        disabled={disabled}
        placeholder={placeholder || (f.type === 'list' ? 'Separate with commas' : f.type === 'url' ? 'https://' : undefined)}
        onChange={e => onChange(e.target.value)}
      />
      {suggestions && (
        <datalist id={`${id}-list`}>
          {suggestions.map(n => <option key={n} value={n} />)}
        </datalist>
      )}
    </>
  )
}
