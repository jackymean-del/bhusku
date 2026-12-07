'use client'

/**
 * Records that came from the bhusku apps. People added in revU, formU,
 * schedU or execU can be shared into the directory from that app; here the
 * organization sees what each app shared, opens those records, and chooses
 * which other apps may use them (App access).
 */
import { useDir } from './DataPage'
import { APP_NAMES, KINDS, ui, type Kind } from './lib'

const WHERE: Record<string, { url: string; steps: string }> = {
  revu: { url: 'https://app.revu.bhusku.com/people', steps: 'People, then Students or Staff, then Share with bhusku directory.' },
  formu: { url: 'https://formu.bhusku.com/admin/import', steps: 'Import student records, then Share with bhusku directory.' },
  schedu: { url: 'https://app.schedu.bhusku.com/master-data', steps: 'Resources, then Classes or Teachers, then Share with bhusku directory.' },
  execu: { url: 'https://app.execu.bhusku.com', steps: 'Team, then Share with bhusku directory.' },
}

function when(at: string) {
  if (!at) return ''
  const d = new Date(at.replace(' ', 'T').replace(/(\+\d\d)$/, '$1:00'))
  return isNaN(d.getTime()) ? '' : d.toLocaleString()
}

export function FromApps({ onOpen, onAccess }: { onOpen: (kind: Kind, app: string) => void; onAccess: () => void }) {
  const { data, labels } = useDir()
  const from = data.fromApps || {}
  const access = data.access || {}
  const kindName = (k: Kind) => (k === 'student' ? labels.student : labels.staff).toLowerCase()

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-5`}>
        <h3 className="text-[15px] font-extrabold text-[#13111E]">Records from your apps</h3>
        <p className="mt-1 max-w-[760px] text-[13px] leading-[1.6] text-[#4B5275]">
          Already added people in one of the apps? Share them into the directory from that app, and they show here with everyone else. Then give other apps access under App access, so you
          enter people once. Records are matched by ID number, so sharing again updates them. A shared value never replaces one already kept here; it only fills blanks.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(APP_NAMES).map(([app, name]) => {
          const s = from[app]
          const counts = KINDS.map(k => ({ k, added: s?.added?.[k] || 0, updated: s?.updated?.[k] || 0 })).filter(c => c.added || c.updated)
          const waiting = KINDS.map(k => ({ k, st: s?.status?.[k] })).filter(x => x.st && (x.st.notShared > 0 || x.st.notInApp > 0))
          const others = Object.entries(APP_NAMES).filter(([a]) => a !== app && KINDS.some(k => (access[a]?.[k] || []).length > 0)).map(([, n]) => n)
          return (
            <div key={app} className={`${ui.card} flex flex-col p-5`}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[16px] font-extrabold text-[#13111E]">{name}</p>
                {s?.last ? <span className="text-[11.5px] text-[#8A86A8]">Last shared {when(s.last)}</span> : <span className="text-[11.5px] text-[#B3A9D9]">Nothing shared yet</span>}
              </div>
              {waiting.map(({ k, st }) => (
                <div key={k} className="mt-3 rounded-[10px] border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-[12.5px] text-[#93370D]">
                  {st!.notShared > 0 && (
                    <p>
                      <b>{st!.notShared}</b> of {name}&apos;s {kindName(k)} {st!.notShared === 1 ? 'is' : 'are'} not in the directory yet. Open {name} and press Share with bhusku directory.
                    </p>
                  )}
                  {st!.notInApp > 0 && (
                    <p className={st!.notShared > 0 ? 'mt-1' : ''}>
                      <b>{st!.notInApp}</b> {kindName(k)} in the directory {st!.notInApp === 1 ? 'is' : 'are'} not in {name} yet; {name} offers to bring them in.
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-[#B54708]">As of {when(st!.checkedAt)}</p>
                </div>
              ))}
              {counts.length > 0 ? (
                <ul className="mt-3 space-y-1.5 text-[13px] text-[#4B5275]">
                  {counts.map(c => (
                    <li key={c.k} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <b className="text-[#13111E]">{c.added}</b> {kindName(c.k)} added{c.updated ? `, ${c.updated} more last updated` : ''} from {name}
                      </span>
                      <button type="button" className="text-[12.5px] font-bold text-[#685DBC] hover:underline" onClick={() => onOpen(c.k, app)}>
                        See them
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[13px] text-[#4B5275]">
                  To share what {name} holds: open {name}, then {WHERE[app].steps.charAt(0).toLowerCase() + WHERE[app].steps.slice(1)}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                <a href={WHERE[app].url} target="_blank" rel="noreferrer" className={ui.secondary}>
                  Open {name}
                </a>
                {counts.length > 0 && (
                  <button type="button" className={ui.secondary} onClick={onAccess}>
                    Share with other apps
                  </button>
                )}
                {counts.length > 0 && (
                  <span className="text-[12px] text-[#8A86A8]">{others.length ? `Used by ${others.join(', ')}.` : 'No other app has access yet.'}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
