'use client'

/**
 * Records from the bhusku apps: what each app has shared into the directory,
 * and a blinking count when an app holds records not shared yet.
 */
import { useDir, Pulse } from './DataPage'
import { APP_NAMES, KINDS, ui, type Kind } from './lib'

const APP_URL: Record<string, string> = {
  revu: 'https://app.revu.bhusku.com/people',
  formu: 'https://formu.bhusku.com/admin/import',
  schedu: 'https://app.schedu.bhusku.com/master-data',
  execu: 'https://app.execu.bhusku.com',
}

export function FromApps({ onOpen, onAccess }: { onOpen: (kind: Kind, app: string) => void; onAccess: () => void }) {
  const { data, labels } = useDir()
  const from = data.fromApps || {}
  const kindName = (k: Kind) => (k === 'student' ? labels.student : labels.staff).toLowerCase()

  return (
    <div>
      <p className="text-[13px] text-[#4B5275]">
        Share from any app, use everywhere.{' '}
        <button type="button" className="font-bold text-[#685DBC] hover:underline" onClick={onAccess}>
          App access
        </button>
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {Object.entries(APP_NAMES).map(([app, name]) => {
          const s = from[app]
          const waiting = KINDS.reduce((n, k) => n + (s?.status?.[k]?.notShared || 0), 0)
          const here = KINDS.map(k => ({ k, n: (s?.added?.[k] || 0) + (s?.updated?.[k] || 0) })).filter(x => x.n > 0)
          return (
            <div key={app} className={`${ui.card} flex items-center justify-between gap-3 p-4`}>
              <div className="min-w-0">
                <p className="text-[15px] font-extrabold text-[#13111E]">
                  {name}
                  {waiting > 0 && <Pulse n={waiting} title={`${waiting} not shared yet`} />}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#8A86A8]">
                  {here.length
                    ? here.map((x, i) => (
                        <span key={x.k}>
                          {i > 0 && ' · '}
                          <button type="button" className="hover:text-[#685DBC] hover:underline" onClick={() => onOpen(x.k, app)}>
                            {x.n} {kindName(x.k)}
                          </button>
                        </span>
                      ))
                    : 'Nothing shared yet'}
                </p>
              </div>
              <a href={APP_URL[app]} target="_blank" rel="noreferrer" className={`${ui.secondary} shrink-0`}>
                {waiting > 0 ? 'Share' : 'Open'}
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}
