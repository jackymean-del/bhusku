'use client'

/**
 * Account settings: bhusku's own page on Clerk's account calls, with no Clerk
 * screens. Name and photo, the email the account signs in with, the password,
 * a connected Google account, and the devices signed in.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useClerk, useSession, useUser } from '@clerk/react'

const card = 'rounded-[18px] border border-[#ECE8FA] bg-white p-6'
const input = 'h-11 w-full rounded-[11px] border border-[#E4DFFA] bg-white px-3.5 text-[14px] text-[#13111E] outline-none'
const label = 'mb-1.5 block text-[13px] font-semibold text-[#5B6280]'
const primary = 'rounded-[10px] bg-[#13111E] px-4 py-2.5 text-[13px] font-bold text-white disabled:opacity-50'
const secondary = 'rounded-[10px] border border-[#E4DFFA] bg-white px-4 py-2.5 text-[13px] font-bold text-[#13111E] hover:border-[#7C6FE0] disabled:opacity-50'

function said(err: unknown, fallback: string) {
  const e = err as { errors?: { longMessage?: string; message?: string }[]; message?: string }
  return e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.message || fallback
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="text-[16px] font-extrabold tracking-[-0.3px] text-[#13111E]">{title}</h2>
      {note && <p className="mt-1 text-[13px] text-[#8A86A8]">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Status({ ok, text }: { ok: boolean; text: string }) {
  if (!text) return null
  return <p className={`mt-3 rounded-[10px] px-3 py-2 text-[13px] ${ok ? 'bg-[#ECFDF3] text-[#027A48]' : 'bg-[#FEF3F2] text-[#B42318]'}`}>{text}</p>
}

function Profile() {
  const { user } = useUser()
  const [first, setFirst] = useState(user?.firstName || '')
  const [last, setLast] = useState(user?.lastName || '')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ ok: true, text: '' })
  const file = useRef<HTMLInputElement>(null)
  if (!user) return null
  const name = user.fullName || user.primaryEmailAddress?.emailAddress || ''
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setNote({ ok: true, text: '' })
    try {
      await user.update({ firstName: first.trim(), lastName: last.trim() })
      setNote({ ok: true, text: 'Saved.' })
    } catch (err) {
      setNote({ ok: false, text: said(err, 'Could not save. Try again.') })
    }
    setBusy(false)
  }
  const photo = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setNote({ ok: true, text: '' })
    try {
      await user.setProfileImage({ file: f })
      setNote({ ok: true, text: 'Photo updated.' })
    } catch (err) {
      setNote({ ok: false, text: said(err, 'Could not use that photo. Try another.') })
    }
    setBusy(false)
  }

  return (
    <Section title="Profile" note="How you appear in every bhusku app.">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#8879EC,#6F62D9)] text-[20px] font-bold text-white">
          {user.hasImage ? <img src={user.imageUrl} alt="" className="h-full w-full object-cover" /> : initials}
        </span>
        <div className="flex gap-2">
          <button type="button" className={secondary} disabled={busy} onClick={() => file.current?.click()}>
            {user.hasImage ? 'Change photo' : 'Add photo'}
          </button>
          {user.hasImage && (
            <button type="button" className="px-2 text-[13px] font-semibold text-[#8A86A8] hover:text-[#13111E]" disabled={busy} onClick={() => void user.setProfileImage({ file: null }).then(() => setNote({ ok: true, text: 'Photo removed.' }))}>
              Remove
            </button>
          )}
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={e => void photo(e.target.files?.[0])} />
        </div>
      </div>
      <form onSubmit={save} className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="as-first" className={label}>First name</label>
          <input id="as-first" className={input} value={first} onChange={e => setFirst(e.target.value)} autoComplete="given-name" />
        </div>
        <div>
          <label htmlFor="as-last" className={label}>Last name</label>
          <input id="as-last" className={input} value={last} onChange={e => setLast(e.target.value)} autoComplete="family-name" />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className={primary} disabled={busy || (first === (user.firstName || '') && last === (user.lastName || ''))}>
            Save
          </button>
        </div>
      </form>
      <Status {...note} />
    </Section>
  )
}

function SignInDetails() {
  const { user } = useUser()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ ok: true, text: '' })
  if (!user) return null
  const hasPassword = user.passwordEnabled
  const google = user.externalAccounts.filter(a => a.provider === 'google')

  const change = async (e: FormEvent) => {
    e.preventDefault()
    if (next.length < 8) return setNote({ ok: false, text: 'Choose a password of at least 8 characters.' })
    setBusy(true)
    setNote({ ok: true, text: '' })
    try {
      await user.updatePassword(hasPassword ? { currentPassword: current, newPassword: next, signOutOfOtherSessions: true } : { newPassword: next, signOutOfOtherSessions: true })
      setCurrent('')
      setNext('')
      setNote({ ok: true, text: hasPassword ? 'Password changed. Other devices were signed out.' : 'Password set. You can now sign in with it too.' })
    } catch (err) {
      setNote({ ok: false, text: said(err, 'That did not work. Check your current password and try again.') })
    }
    setBusy(false)
  }

  return (
    <Section title="Signing in" note="The same details sign you in to every bhusku app.">
      <dl className="space-y-3 text-[13.5px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <dt className="font-semibold text-[#5B6280]">Email</dt>
          <dd className="font-semibold text-[#13111E]">{user.primaryEmailAddress?.emailAddress || '-'}</dd>
        </div>
        {google.map(g => (
          <div key={g.id} className="flex flex-wrap items-baseline justify-between gap-2">
            <dt className="font-semibold text-[#5B6280]">Google</dt>
            <dd className="text-[#13111E]">{g.emailAddress || 'Connected'}</dd>
          </div>
        ))}
      </dl>
      <form onSubmit={change} className="mt-5 grid gap-3 border-t border-[#F1EEFA] pt-5 sm:grid-cols-2">
        {hasPassword && (
          <div>
            <label htmlFor="as-current" className={label}>Current password</label>
            <input id="as-current" type="password" className={input} value={current} onChange={e => setCurrent(e.target.value)} autoComplete="current-password" />
          </div>
        )}
        <div>
          <label htmlFor="as-new" className={label}>{hasPassword ? 'New password' : 'Set a password'}</label>
          <input id="as-new" type="password" className={input} value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className={primary} disabled={busy || !next || (hasPassword && !current)}>
            {hasPassword ? 'Change password' : 'Set password'}
          </button>
        </div>
      </form>
      <Status {...note} />
    </Section>
  )
}

type Device = { id: string; latestActivity?: { browserName?: string; deviceType?: string; city?: string; country?: string; isMobile?: boolean }; lastActiveAt: Date; revoke: () => Promise<unknown> }

function Devices() {
  const { user } = useUser()
  const { session } = useSession()
  const { signOut } = useClerk()
  const [list, setList] = useState<Device[] | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    user?.getSessions().then(s => live && setList(s as unknown as Device[])).catch(() => live && setList([]))
    return () => {
      live = false
    }
  }, [user])

  const others = (list || []).filter(d => d.id !== session?.id)
  const where = (d: Device) => {
    const a = d.latestActivity || {}
    return [a.browserName, a.deviceType || (a.isMobile ? 'Phone' : ''), [a.city, a.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ') || 'A device'
  }

  return (
    <Section title="Devices" note="Where your account is signed in now.">
      {list === null ? (
        <p className="text-[13px] text-[#9A95BC]">Loading...</p>
      ) : (
        <ul className="divide-y divide-[#F1EEFA]">
          {list.map(d => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
              <span className="text-[#13111E]">
                {where(d)}
                {d.id === session?.id && <span className="ml-2 text-[12px] font-bold text-[#027A48]">This device</span>}
              </span>
              {d.id !== session?.id && (
                <button type="button" className="text-[12.5px] font-semibold text-[#8A86A8] hover:text-[#B42318]" onClick={() => void d.revoke().then(() => setList(l => (l || []).filter(x => x.id !== d.id)))}>
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {others.length > 0 && (
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await Promise.all(others.map(d => d.revoke().catch(() => null)))
              setList(l => (l || []).filter(x => x.id === session?.id))
              setBusy(false)
            }}
          >
            Sign out of other devices
          </button>
        )}
        <button type="button" className={secondary} onClick={() => void signOut({ redirectUrl: '/' })}>
          Sign out here
        </button>
      </div>
    </Section>
  )
}

export function AccountSettings() {
  return (
    <div className="mx-auto max-w-[720px] space-y-5">
      <h1 className="text-[26px] font-extrabold tracking-[-0.6px] text-[#13111E]">Account settings</h1>
      <Profile />
      <SignInDetails />
      <Devices />
    </div>
  )
}
