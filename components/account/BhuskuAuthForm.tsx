'use client'

// The bhusku sign-in and sign-up form: the same file in every bhusku app, so
// signing in looks and works the same everywhere. It is bhusku's own form on
// Clerk's sign-in calls (one Clerk instance for every app), with no Clerk
// screens and no Clerk credit. Inline styles and no other dependencies, so it
// drops into any app unchanged.
//
// Covers: email and password; a code when Clerk asks for one (a new browser,
// two-step verification); a password reset by emailed code; Google; an
// institution's own single sign-on, found from the email's domain; and
// sign-up with an emailed code to confirm the address.

import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { useAuth } from '@clerk/react'
import { useSignIn, useSignUp } from '@clerk/react/legacy'

export type AuthFormProps = {
  mode: 'in' | 'up'
  /** Where to go once signed in. */
  home: string
  signInHref: string
  signUpHref: string
  /** The page that finishes Google and single sign-on (renders Clerk's redirect callback). */
  callbackPath?: string
  initialEmail?: string
  /** For apps that route without reloading; plain links otherwise. */
  onNavigate?: (href: string) => void
}

const INK = '#13111E'
const MUTED = '#5B6280'
const SUBTLE = '#8A86A8'
const LINE = '#E4DFFA'
const BRAND = '#685DBC'

const s = {
  card: { width: '100%', maxWidth: 400, boxSizing: 'border-box', background: '#fff', border: '1px solid #ECE8FA', borderRadius: 18, padding: '32px 32px 28px', boxShadow: '0 10px 40px -18px rgba(19,17,30,0.18)', fontFamily: 'inherit', color: INK } as CSSProperties,
  title: { margin: '0 0 6px', fontSize: 22, fontWeight: 800, letterSpacing: '-0.4px', color: INK } as CSSProperties,
  lead: { margin: '0 0 22px', fontSize: 13.5, lineHeight: 1.55, color: MUTED } as CSSProperties,
  form: { display: 'flex', flexDirection: 'column', gap: 14 } as CSSProperties,
  label: { display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: MUTED } as CSSProperties,
  input: { width: '100%', boxSizing: 'border-box', height: 44, padding: '0 14px', fontSize: 14.5, fontFamily: 'inherit', color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 11, outline: 'none' } as CSSProperties,
  primary: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 46, border: 'none', borderRadius: 11, background: INK, color: '#fff', fontSize: 14.5, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' } as CSSProperties,
  outline: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', height: 46, border: `1px solid ${LINE}`, borderRadius: 11, background: '#fff', color: INK, fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' } as CSSProperties,
  link: { padding: 0, border: 'none', background: 'none', color: BRAND, fontSize: 13, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textDecoration: 'none' } as CSSProperties,
  problem: { margin: 0, padding: '10px 12px', borderRadius: 10, background: '#FEF3F2', color: '#B42318', fontSize: 13, lineHeight: 1.5 } as CSSProperties,
  foot: { margin: '20px 0 0', textAlign: 'center', fontSize: 13, color: SUBTLE } as CSSProperties,
}

const looksLikeEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim())

function message(err: unknown, fallback: string): string {
  const e = err as { errors?: { longMessage?: string; message?: string }[]; message?: string }
  return e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.message || fallback
}

function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ animation: 'bhAuthSpin 0.8s linear infinite' }}>
      <style>{'@keyframes bhAuthSpin{to{transform:rotate(360deg)}}'}</style>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

function Or() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0', color: SUBTLE, fontSize: 12 }}>
      <span style={{ flex: 1, height: 1, background: '#EFEBFF' }} />
      or
      <span style={{ flex: 1, height: 1, background: '#EFEBFF' }} />
    </div>
  )
}

function Field({ id, label, aside, ...rest }: { id: string; label: string; aside?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <label htmlFor={id} style={s.label}>{label}</label>
        {aside}
      </div>
      <input id={id} style={s.input} {...rest} />
    </div>
  )
}

function Go({ href, onNavigate, children }: { href: string; onNavigate?: (h: string) => void; children: ReactNode }) {
  return (
    <a
      href={href}
      style={s.link}
      onClick={e => {
        if (!onNavigate) return
        e.preventDefault()
        onNavigate(href)
      }}
    >
      {children}
    </a>
  )
}

function Waiting() {
  return (
    <div style={{ ...s.card, display: 'flex', justifyContent: 'center', padding: 48, color: SUBTLE }} role="status" aria-label="Loading">
      <Spinner />
    </div>
  )
}

type Code = { sentTo: string; verify: (code: string) => Promise<void> }
type Reset = { sentTo: string; reset: (code: string, password: string) => Promise<void | Code> }

function SignInForm({ home, signUpHref, callbackPath = '/sso-callback', initialEmail = '', onNavigate }: AuthFormProps) {
  const { isLoaded, signIn, setActive } = useSignIn()
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'' | 'form' | 'google' | 'sso'>('')
  const [step, setStep] = useState<'start' | 'forgot' | 'reset' | 'code' | 'sso'>('start')
  const [challenge, setChallenge] = useState<Code | null>(null)
  const [reset, setReset] = useState<Reset | null>(null)

  if (!isLoaded || !signIn) return <Waiting />

  const back = () => {
    setStep('start')
    setChallenge(null)
    setReset(null)
    setCode('')
    setNewPassword('')
    setError('')
  }
  const run = async (kind: 'form' | 'google' | 'sso', work: () => Promise<void>, fallback: string) => {
    setError('')
    setBusy(kind)
    try {
      await work()
    } catch (err) {
      setError(message(err, fallback))
    }
    setBusy('')
  }

  const finish = async (res: { status: string | null; createdSessionId: string | null }) => {
    if (res.status !== 'complete' || !res.createdSessionId) throw new Error('That did not finish signing you in. Try again.')
    await setActive({ session: res.createdSessionId })
    window.location.assign(home)
  }
  type Attempt = Awaited<ReturnType<typeof signIn.create>>
  const second = async (res: Attempt, who: string): Promise<Code | null> => {
    if (res.status !== 'needs_second_factor') return null
    const factors = res.supportedSecondFactors ?? []
    const byEmail = factors.find(f => f.strategy === 'email_code')
    if (byEmail && 'emailAddressId' in byEmail) {
      await res.prepareSecondFactor({ strategy: 'email_code', emailAddressId: byEmail.emailAddressId })
      return { sentTo: `the email sent to ${byEmail.safeIdentifier ?? who}`, verify: async c => finish(await res.attemptSecondFactor({ strategy: 'email_code', code: c })) }
    }
    if (factors.some(f => f.strategy === 'totp')) return { sentTo: 'your authenticator app', verify: async c => finish(await res.attemptSecondFactor({ strategy: 'totp', code: c })) }
    const byPhone = factors.find(f => f.strategy === 'phone_code')
    if (byPhone && 'phoneNumberId' in byPhone) {
      await res.prepareSecondFactor({ strategy: 'phone_code', phoneNumberId: byPhone.phoneNumberId })
      return { sentTo: `the text sent to ${byPhone.safeIdentifier ?? 'your phone'}`, verify: async c => finish(await res.attemptSecondFactor({ strategy: 'phone_code', code: c })) }
    }
    return null
  }
  const redirect = (strategy: 'oauth_google' | 'enterprise_sso', identifier?: string) =>
    signIn.authenticateWithRedirect({
      strategy,
      ...(identifier ? { identifier } : {}),
      redirectUrl: new URL(callbackPath, window.location.origin).href,
      redirectUrlComplete: new URL(home, window.location.origin).href,
    } as Parameters<typeof signIn.authenticateWithRedirect>[0])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!email || !password) return setError('Enter your email and password.')
    void run('form', async () => {
      const res = await signIn.create({ identifier: email.trim(), password })
      if (res.status === 'complete') return finish(res)
      const more = await second(res, email)
      if (more) {
        setChallenge(more)
        setStep('code')
        return
      }
      if (res.status === 'needs_first_factor') {
        const byEmail = (res.supportedFirstFactors ?? []).find(f => f.strategy === 'email_code')
        if (byEmail && 'emailAddressId' in byEmail) {
          await res.prepareFirstFactor({ strategy: 'email_code', emailAddressId: byEmail.emailAddressId })
          setChallenge({ sentTo: `the email sent to ${byEmail.safeIdentifier ?? email}`, verify: async c => finish(await res.attemptFirstFactor({ strategy: 'email_code', code: c })) })
          setStep('code')
          return
        }
      }
      throw new Error('This account needs a sign-in step this page cannot show. Try Continue with Google.')
    }, 'That email and password did not match. Try again.')
  }

  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (!challenge) return
    if (code.trim().length < 4) return setError('Enter the code.')
    void run('form', () => challenge.verify(code.trim()), 'That code did not work. Check it and try again.')
  }

  const sendReset = (e: FormEvent) => {
    e.preventDefault()
    if (!looksLikeEmail(email)) return setError('Enter the email you signed up with.')
    void run('form', async () => {
      const res = await signIn.create({ strategy: 'reset_password_email_code', identifier: email.trim() })
      const factor = (res.supportedFirstFactors ?? []).find(f => f.strategy === 'reset_password_email_code')
      setReset({
        sentTo: `the email sent to ${factor?.safeIdentifier ?? email}`,
        reset: async (c, pw) => {
          const done = await res.attemptFirstFactor({ strategy: 'reset_password_email_code', code: c, password: pw })
          if (done.status === 'complete') return finish(done)
          const more = await second(done, email)
          if (more) return more
          throw new Error('Your password was changed. Sign in with the new password.')
        },
      })
      setStep('reset')
    }, 'Could not send a reset code. Check the email and try again.')
  }

  const doReset = (e: FormEvent) => {
    e.preventDefault()
    if (!reset) return
    if (code.trim().length < 4) return setError('Enter the code from the email.')
    if (newPassword.length < 8) return setError('Choose a new password of at least 8 characters.')
    void run('form', async () => {
      const more = await reset.reset(code.trim(), newPassword)
      if (more) {
        setCode('')
        setChallenge(more)
        setStep('code')
      }
    }, 'That did not work. Check the code and try again.')
  }

  const codeInput = (name: string) => (
    <Field id="bh-code" label={name} value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" autoFocus placeholder="6-digit code" style={{ ...s.input, textAlign: 'center', letterSpacing: '0.3em' }} />
  )
  const backLink = <button type="button" onClick={back} style={{ ...s.link, alignSelf: 'center' }}>Back to sign in</button>

  return (
    <div style={s.card}>
      {step === 'forgot' ? (
        <form onSubmit={sendReset} style={s.form}>
          <div>
            <h2 style={s.title}>Reset your password</h2>
            <p style={{ ...s.lead, margin: 0 }}>We will email you a code. Enter it with a new password and you are signed in.</p>
          </div>
          <Field id="bh-email" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus placeholder="you@example.org" />
          {error && <p style={s.problem}>{error}</p>}
          <button type="submit" disabled={!!busy} style={s.primary}>{busy ? <><Spinner /> Sending</> : 'Email me a code'}</button>
          {backLink}
        </form>
      ) : step === 'reset' && reset ? (
        <form onSubmit={doReset} style={s.form}>
          <div>
            <h2 style={s.title}>Choose a new password</h2>
            <p style={{ ...s.lead, margin: 0 }}>Enter the code from {reset.sentTo}.</p>
          </div>
          {codeInput('Code')}
          <Field id="bh-new" label="New password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
          {error && <p style={s.problem}>{error}</p>}
          <button type="submit" disabled={!!busy} style={s.primary}>{busy ? <><Spinner /> Saving</> : 'Save and sign in'}</button>
          {backLink}
        </form>
      ) : step === 'code' && challenge ? (
        <form onSubmit={verify} style={s.form}>
          <div>
            <h2 style={s.title}>One more step</h2>
            <p style={{ ...s.lead, margin: 0 }}>Enter the code from {challenge.sentTo}.</p>
          </div>
          {codeInput('Code')}
          {error && <p style={s.problem}>{error}</p>}
          <button type="submit" disabled={!!busy} style={s.primary}>{busy ? <><Spinner /> Checking</> : 'Continue'}</button>
          {backLink}
        </form>
      ) : step === 'sso' ? (
        <form
          onSubmit={e => {
            e.preventDefault()
            if (!looksLikeEmail(email)) return setError('Enter your work email.')
            void run('sso', () => redirect('enterprise_sso', email.trim()), `Single sign-on is not set up for @${email.split('@')[1]} yet. Sign in with your password, or ask your administrator.`)
          }}
          style={s.form}
        >
          <div>
            <h2 style={s.title}>Your institution&apos;s sign-in</h2>
            <p style={{ ...s.lead, margin: 0 }}>For institutions that sign in with Microsoft, Google Workspace or Okta.</p>
          </div>
          <Field id="bh-sso" label="Work email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus placeholder="you@example.org" />
          {error && <p style={s.problem}>{error}</p>}
          <button type="submit" disabled={!!busy} style={s.primary}>{busy ? <><Spinner /> Connecting</> : 'Continue'}</button>
          {backLink}
        </form>
      ) : (
        <>
          <button type="button" disabled={!!busy} style={s.outline} onClick={() => void run('google', () => redirect('oauth_google'), 'Google sign-in did not work. Try again.')}>
            {busy === 'google' ? <><Spinner /> Connecting</> : <><GoogleMark /> Continue with Google</>}
          </button>
          <Or />
          <form onSubmit={submit} style={s.form}>
            <Field id="bh-email" label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus={!initialEmail} placeholder="you@example.org" />
            <Field
              id="bh-password"
              label="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus={!!initialEmail}
              aside={<button type="button" onClick={() => { setError(''); setStep('forgot') }} style={{ ...s.link, fontSize: 12.5 }}>Forgot?</button>}
            />
            {error && <p style={s.problem}>{error}</p>}
            <button type="submit" disabled={!!busy} style={s.primary}>{busy === 'form' ? <><Spinner /> Signing in</> : 'Sign in'}</button>
          </form>
          <p style={s.foot}>
            <button type="button" onClick={() => { setError(''); setStep('sso') }} style={{ ...s.link, color: MUTED, fontWeight: 600 }}>Sign in with your institution</button>
          </p>
          <p style={{ ...s.foot, marginTop: 10 }}>
            New to bhusku? <Go href={signUpHref} onNavigate={onNavigate}>Create an account</Go>
          </p>
        </>
      )}
    </div>
  )
}

function SignUpForm({ home, signInHref, callbackPath = '/sso-callback', initialEmail = '', onNavigate }: AuthFormProps) {
  const { isLoaded, signUp, setActive } = useSignUp()
  const [f, setF] = useState({ first: '', last: '', email: initialEmail, password: '' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState<'' | 'form' | 'google'>('')
  const [verifying, setVerifying] = useState(false)

  if (!isLoaded || !signUp) return <Waiting />

  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF(v => ({ ...v, [k]: e.target.value }))
  const run = async (kind: 'form' | 'google', work: () => Promise<void>, fallback: string) => {
    setError('')
    setNote('')
    setBusy(kind)
    try {
      await work()
    } catch (err) {
      setError(message(err, fallback))
    }
    setBusy('')
  }
  const enter = async (sessionId: string | null) => {
    if (!sessionId) throw new Error('Your account is ready. Sign in with your new password.')
    await setActive({ session: sessionId })
    window.location.assign(home)
  }

  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!f.first.trim()) return setError('Enter your first name.')
    if (!looksLikeEmail(f.email)) return setError('Enter your email.')
    if (f.password.length < 8) return setError('Choose a password of at least 8 characters.')
    void run('form', async () => {
      const res = await signUp.create({
        emailAddress: f.email.trim(),
        password: f.password,
        firstName: f.first.trim(),
        lastName: f.last.trim() || undefined,
      })
      if (res.status === 'complete') return enter(res.createdSessionId)
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      setVerifying(true)
    }, 'Could not create the account. Check the details and try again.')
  }

  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim().length < 4) return setError('Enter the code from the email.')
    void run('form', async () => {
      const res = await signUp.attemptEmailAddressVerification({ code: code.trim() })
      if (res.status !== 'complete') throw new Error('The code was right, but the account needs a step this page cannot show. Try Continue with Google.')
      await enter(res.createdSessionId)
    }, 'That code did not work. Check it and try again.')
  }

  if (verifying) {
    return (
      <div style={s.card}>
        <form onSubmit={verify} style={s.form}>
          <div>
            <h2 style={s.title}>Check your email</h2>
            <p style={{ ...s.lead, margin: 0 }}>We sent a code to {f.email}. Enter it to finish.</p>
          </div>
          <Field id="bh-code" label="Code" value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" autoFocus placeholder="6-digit code" style={{ ...s.input, textAlign: 'center', letterSpacing: '0.3em' }} />
          {error && <p style={s.problem}>{error}</p>}
          {note && <p style={{ ...s.problem, background: '#ECFDF3', color: '#027A48' }}>{note}</p>}
          <button type="submit" disabled={!!busy} style={s.primary}>{busy ? <><Spinner /> Checking</> : 'Create account'}</button>
          <button
            type="button"
            style={{ ...s.link, alignSelf: 'center' }}
            onClick={() => void run('form', async () => { await signUp.prepareEmailAddressVerification({ strategy: 'email_code' }); setNote('A new code is on its way.') }, 'Could not send a new code. Try again.')}
          >
            Send a new code
          </button>
        </form>
      </div>
    )
  }

  return (
    <div style={s.card}>
      <button
        type="button"
        disabled={!!busy}
        style={s.outline}
        onClick={() =>
          void run('google', () => signUp.authenticateWithRedirect({ strategy: 'oauth_google', redirectUrl: new URL(callbackPath, window.location.origin).href, redirectUrlComplete: new URL(home, window.location.origin).href }), 'Google sign-up did not work. Try again.')
        }
      >
        {busy === 'google' ? <><Spinner /> Connecting</> : <><GoogleMark /> Continue with Google</>}
      </button>
      <Or />
      <form onSubmit={create} style={s.form}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field id="bh-first" label="First name" value={f.first} onChange={set('first')} autoComplete="given-name" autoFocus />
          <Field id="bh-last" label="Last name" value={f.last} onChange={set('last')} autoComplete="family-name" />
        </div>
        <Field id="bh-email" label="Email" type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="you@example.org" />
        <Field id="bh-password" label="Password" type="password" value={f.password} onChange={set('password')} autoComplete="new-password" placeholder="At least 8 characters" />
        {/* Clerk's bot check draws itself here when bot protection is on. */}
        <div id="clerk-captcha" />
        {error && <p style={s.problem}>{error}</p>}
        <button type="submit" disabled={!!busy} style={s.primary}>{busy === 'form' ? <><Spinner /> Creating your account</> : 'Create account'}</button>
      </form>
      <p style={s.foot}>
        Already have an account? <Go href={signInHref} onNavigate={onNavigate}>Sign in</Go>
      </p>
    </div>
  )
}

/** The form for `mode`. Someone already signed in goes straight on to `home`. */
export function BhuskuAuthForm(props: AuthFormProps) {
  const { isLoaded, isSignedIn } = useAuth()
  useEffect(() => {
    if (isLoaded && isSignedIn) window.location.replace(props.home)
  }, [isLoaded, isSignedIn, props.home])
  if (!isLoaded || isSignedIn) return <Waiting />
  return props.mode === 'up' ? <SignUpForm {...props} /> : <SignInForm {...props} />
}
