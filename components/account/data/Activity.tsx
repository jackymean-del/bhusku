'use client'

/** Who read or changed the directory, from which app, most recent first. */
import { useEffect, useState } from 'react'
import { useDir } from './DataPage'
import { APP_NAMES, ui } from './lib'

type Entry = { actor: string; app: string; action: string; detail: string; at: string }

const ACTIONS: Record<string, string> = {
  read: 'Viewed',
  import: 'Uploaded',
  update: 'Changed a record',
  delete: 'Deleted',
  session: 'Session',
  move: 'Moved',
  level: 'Level',
  section: 'Section',
  shuffle: 'Reshuffled',
  renumber: 'Renumbered rolls',
  access: 'App access',
  manager: 'Data managers',
  settings: 'Settings',
}

export function Activity() {
  const { api } = useDir()
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/dir/audit')
      .then(r => setEntries(r.entries))
      .catch(e => setError(e.message))
  }, [api])
  if (error) return <p className="rounded-[10px] bg-[#FEF3F2] px-4 py-2.5 text-[13px] text-[#B42318]">{error}</p>
  if (!entries) return <p className="text-[13px] text-[#9A95BC]">Loading...</p>
  return (
    <div className={`${ui.card} overflow-x-auto`}>
      {entries.length === 0 ? (
        <p className="p-8 text-center text-[13px] text-[#4B5275]">No activity yet.</p>
      ) : (
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#EFEBFF] text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A95BC]">
              <th className="px-4 py-3">When</th>
              <th className="px-3 py-3">Who</th>
              <th className="px-3 py-3">Where</th>
              <th className="px-3 py-3">What</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i} className="border-b border-[#F5F3FF] last:border-0">
                <td className="whitespace-nowrap px-4 py-2.5 text-[#8A86A8]">{new Date(e.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-3 py-2.5 text-[#13111E]">{e.actor}</td>
                <td className="px-3 py-2.5 text-[#4B5275]">{e.app === 'bhusku' ? 'bhusku.com' : APP_NAMES[e.app] || e.app}</td>
                <td className="px-3 py-2.5 text-[#4B5275]"><b className="text-[#13111E]">{ACTIONS[e.action] || e.action}</b> {e.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
