'use client'

/**
 * The organization's directory on bhusku.com: students and staff, sessions,
 * levels and sections, kept once and used by every bhusku app. Only the
 * administrator and the data managers they name can open it; each app reads
 * only the fields allowed under App access. The server checks all of it.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useEdu } from '../EduGate'
import { labelsOf, notSharedTotal, plural, ui, type Labels, type Overview } from './lib'
import { People } from './People'
import { Structure } from './Structure'
import { Sessions } from './Sessions'
import { Sharing } from './Sharing'
import { Activity } from './Activity'
import { FromApps } from './FromApps'

type Api = ReturnType<typeof useEdu>['api']
type DirCtx = { data: Overview; labels: Labels; api: Api; reload: () => Promise<void>; sessionId: string; setSessionId: (id: string) => void }
const Ctx = createContext<DirCtx | null>(null)
export function useDir() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useDir outside DataPage')
  return c
}

type View = 'student' | 'staff' | 'apps' | 'structure' | 'sessions' | 'sharing' | 'activity'

export function DataPage() {
  const { api } = useEdu()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const [view, setView] = useState<View>('student')
  const [sessionId, setSessionId] = useState('')
  const [source, setSource] = useState('')

  const reload = useCallback(async () => {
    try {
      const d: Overview = await api('/dir')
      setData(d)
      setError('')
      setSessionId(cur => (cur && d.sessions?.some(s => s.id === cur) ? cur : d.currentSessionId || ''))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The directory did not load.')
    }
  }, [api])

  useEffect(() => {
    reload()
  }, [reload])

  if (error && !data) {
    return <p className="mt-10 rounded-[12px] bg-[#FEF3F2] p-4 text-[13.5px] text-[#B42318]">{error}</p>
  }
  if (!data) return <p className="mt-10 text-center text-[13px] font-semibold text-[#9A95BC]">Loading the directory...</p>

  if (data.role === 'member') {
    return (
      <div className={`${ui.card} mt-10 p-8 text-center`}>
        <h2 className="text-[18px] font-extrabold text-[#13111E]">Directory</h2>
        <p className="mx-auto mt-2 max-w-[460px] text-[14px] leading-[1.6] text-[#4B5275]">
          {data.org.name || 'Your organization'}&apos;s student and staff records are managed by its administrator. Ask them if you need access as a data manager.
        </p>
      </div>
    )
  }

  const labels = labelsOf(data.org)
  const views: [View, string][] = [
    ['student', labels.student],
    ['staff', labels.staff],
    ['apps', 'From apps'],
    ['structure', `${plural(labels.level)} & ${plural(labels.section).toLowerCase()}`],
    ['sessions', plural(labels.session)],
    ['sharing', 'App access'],
    ['activity', 'Activity'],
  ]
  const sessions = data.sessions || []

  return (
    <Ctx.Provider value={{ data, labels, api, reload, sessionId, setSessionId }}>
      <div className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-extrabold tracking-[-0.4px] text-[#13111E]">Directory</h2>
            <p className="mt-1 text-[13.5px] text-[#4B5275]">
              {data.org.name ? `${data.org.name}. ` : ''}Records kept once and used by every bhusku app you allow.
              {data.role === 'manager' ? ' You are a data manager.' : ''}
            </p>
          </div>
          {sessions.length > 0 && (
            <label className="flex items-center gap-2 text-[13px] font-semibold text-[#4B5275]">
              {labels.session}
              <select className={ui.input} value={sessionId} onChange={e => setSessionId(e.target.value)}>
                {sessions.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.current ? ' (current)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {data.sealed === false && (
          <p className="mt-4 rounded-[10px] bg-[#FFFAEB] px-4 py-2.5 text-[12.5px] text-[#B54708]">
            Encryption of personal fields is not switched on for this server yet. Records are stored without it until it is.
          </p>
        )}
        {notSharedTotal(data) > 0 && view !== 'apps' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3">
            <p className="text-[13px] text-[#93370D]">
              Your apps hold {notSharedTotal(data)} {notSharedTotal(data) === 1 ? 'record' : 'records'} that {notSharedTotal(data) === 1 ? 'is' : 'are'} not in the directory yet.
            </p>
            <button type="button" className={ui.secondary} onClick={() => setView('apps')}>
              See which
            </button>
          </div>
        )}
        {sessions.length === 0 && view !== 'sessions' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E4DFFA] bg-[#F8F6FF] px-4 py-3">
            <p className="text-[13px] text-[#4B5275]">
              Start by creating your first {labels.session.toLowerCase()} (for example 2026-27). {plural(labels.level)}, {plural(labels.section).toLowerCase()} and roll numbers belong to a {labels.session.toLowerCase()}.
            </p>
            <button type="button" className={ui.primary} onClick={() => setView('sessions')}>
              Create {labels.session.toLowerCase()}
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-1 border-b border-[#EFEBFF]">
          {views.map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => { setView(v); setSource('') }}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-[13px] font-bold ${view === v ? 'border-[#13111E] text-[#13111E]' : 'border-transparent text-[#8A86A8] hover:text-[#13111E]'}`}
            >
              {label}
              {(v === 'student' || v === 'staff') && data.counts ? <span className="ml-1.5 text-[11.5px] font-semibold text-[#9A95BC]">{data.counts[v]}</span> : null}
              {v === 'apps' && notSharedTotal(data) > 0 ? (
                <span className="ml-1.5 rounded-full bg-[#F79009] px-1.5 py-0.5 text-[10.5px] font-extrabold text-white" title="Records in your apps that are not in the directory yet">
                  {notSharedTotal(data)}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {view === 'student' || view === 'staff' ? (
            <People key={view + source} kind={view} source={source} />
          ) : view === 'apps' ? (
            <FromApps onOpen={(k, app) => { setSource(app); setView(k) }} onAccess={() => setView('sharing')} />
          ) : view === 'structure' ? (
            <Structure />
          ) : view === 'sessions' ? (
            <Sessions />
          ) : view === 'sharing' ? (
            <Sharing />
          ) : (
            <Activity />
          )}
        </div>
      </div>
    </Ctx.Provider>
  )
}
