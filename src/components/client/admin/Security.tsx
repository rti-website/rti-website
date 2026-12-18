'use client'

import { useCallback, useEffect, useState } from 'react'
import { Empty, PasswordInput, Retry, Table } from './Bits'
import { Dialog } from './Dialog'
import { api, getJSON, sendJSON } from './api'
import { checkPassword, makePassword, type PersonHint } from '@/lib/password-rule'

/**
 * The admin's security screens (security brief, 18 Dec 2026):
 *   PasswordChecklist   the rule, ticking as you type (src/lib/password-rule.ts)
 *   MustChangePassword  the box in the middle of the screen after a temporary
 *                       or weak password; it cannot be closed
 *   CodeStep            the 2-step code at sign-in
 *   MyAccount           my password, my 2-step sign-in, my backup codes
 *   ActivityLog         Security / Who did what (administrators)
 * The server decides everything; these only show it.
 */

/* ------------------------------------------------------------ checklist -- */
export function PasswordChecklist({ password, who }: { password: string; who: PersonHint }) {
  const rules = checkPassword(password, who)
  return (
    <ul className="a-rules" aria-live="polite">
      {rules.map((r) => (
        <li key={r.id} className={r.ok ? 'ok' : ''}>
          <span aria-hidden="true">{r.ok ? '✓' : '•'}</span>
          {r.label}<span className="a-sr">{r.ok ? ' (done)' : ' (not yet)'}</span>
        </li>
      ))}
    </ul>
  )
}
const passes = (pw: string, who: PersonHint) => checkPassword(pw, who).every((r) => r.ok)

/** The three fields and the checklist, shared by the forced box and My account. */
function NewPasswordForm({ who, onDone, submitLabel }: { who: PersonHint; onDone: (msg: string) => void; submitLabel: string }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = passes(next, who) && next === again && current.length > 0

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!ok) return
    setBusy(true); setError('')
    const r = await sendJSON<{ signedOutElsewhere: number }>('/account/password', 'POST', { current, next })
    setBusy(false)
    if (!r.ok) { setError(r.error); return }
    setCurrent(''); setNext(''); setAgain('')
    onDone(r.data.signedOutElsewhere > 0
      ? `Password saved. Signed out on ${r.data.signedOutElsewhere} other device${r.data.signedOutElsewhere === 1 ? '' : 's'}.`
      : 'Password saved.')
  }

  return (
    <form onSubmit={save} className="a-stack">
      {error && <div className="a-err">{error}</div>}
      <div className="a-field">
        <label htmlFor="pw-current">Current password</label>
        <PasswordInput id="pw-current" autoComplete="current-password" required value={current} onChange={setCurrent} />
      </div>
      <div className="a-field">
        <label htmlFor="pw-next">New password</label>
        <PasswordInput id="pw-next" autoComplete="new-password" required value={next} onChange={setNext} />
      </div>
      <PasswordChecklist password={next} who={who} />
      <div className="a-field">
        <label htmlFor="pw-again">New password again</label>
        <PasswordInput id="pw-again" autoComplete="new-password" required value={again} onChange={setAgain} />
        {again && next !== again && <span className="a-hint" style={{ color: 'var(--a-stop)' }}>The two new passwords are different.</span>}
      </div>
      <button className="a-btn p" disabled={!ok || busy} style={{ justifyContent: 'center' }}>{busy ? 'Saving…' : submitLabel}</button>
    </form>
  )
}

/* ------------------------------------------------- the box you must answer -- */
export function MustChangePassword({ who, onDone, onSignOut }: { who: { name: string; email: string }; onDone: () => void; onSignOut: () => void }) {
  useEffect(() => {
    // Escape does nothing here: the box cannot be closed.
    const stop = (e: KeyboardEvent) => { if (e.key === 'Escape') e.stopPropagation() }
    document.addEventListener('keydown', stop, true)
    return () => document.removeEventListener('keydown', stop, true)
  }, [])
  return (
    <div className="a-scrim a-scrim-center">
      <div className="a-dlg" role="dialog" aria-modal="true" aria-labelledby="mcp-title">
        <header className="a-dlghead"><h2 id="mcp-title">Choose a new password</h2></header>
        <div className="a-dlgintro">
          Hello {who.name}. The password you signed in with is temporary or not strong enough.
          Choose your own before you carry on. Nothing else in the admin works until you do.
        </div>
        <div className="a-dlgbody">
          <NewPasswordForm who={{ name: who.name, login: who.email, email: who.email }} submitLabel="Save my new password"
            onDone={() => onDone()} />
        </div>
        <footer className="a-dlgfoot"><button type="button" className="a-btn" onClick={onSignOut}>Sign out instead</button></footer>
      </div>
    </div>
  )
}

/* ---------------------------------------------------- 2-step code at sign-in -- */
export function CodeStep({ onDone, onRestart }: { onDone: () => void; onRestart: (msg?: string) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [backup, setBackup] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError('')
    let res: Response
    try {
      res = await fetch(api('/session/code'), {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }),
      })
    } catch { setBusy(false); setError('Could not reach the server. Try again.'); return }
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      if (data.restart) { onRestart(data.error); return }
      setError(data.error ?? 'That code is not right.'); setCode(''); return
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className="a-stack">
      <p className="a-hint" style={{ margin: 0 }}>
        {backup ? 'Type one of your backup codes (like abcd-2345). Each works once.'
          : 'Open your authenticator app and type the 6-digit code for RTI Publisher.'}
      </p>
      {error && <div className="a-err">{error}</div>}
      <div className="a-field">
        <label htmlFor="code">{backup ? 'Backup code' : '6-digit code'}</label>
        <input id="code" className="a-inp a-mono" autoComplete="one-time-code" inputMode={backup ? 'text' : 'numeric'}
          required autoFocus spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)}
          maxLength={backup ? 9 : 6} style={{ letterSpacing: '.2em', fontSize: 18 }} />
      </div>
      <button className="a-btn p" style={{ width: '100%', justifyContent: 'center' }} disabled={busy}>{busy ? 'Checking…' : 'Sign in'}</button>
      <button type="button" className="a-link" onClick={() => { setBackup((b) => !b); setCode(''); setError('') }}>
        {backup ? 'Use the app code instead' : 'Lost your phone? Use a backup code'}
      </button>
      <button type="button" className="a-link" onClick={() => onRestart()}>Start again</button>
    </form>
  )
}

/* ------------------------------------------------------------- My account -- */
type Account = {
  user: { id: number; name: string; email: string; role: string }
  twoStep: boolean; backupLeft: number; passwordChangedAt: string | null
}

export function MyAccount({ onToast, roleLabel }: { onToast: (m: string) => void; roleLabel: string }) {
  const [acc, setAcc] = useState<Account | null>(null)
  const [error, setError] = useState('')
  const [setup, setSetup] = useState<null | { qr: string; key: string }>(null)
  const [code, setCode] = useState('')
  const [codes, setCodes] = useState<string[] | null>(null)
  const [asking, setAsking] = useState<null | 'off' | 'codes'>(null)
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const r = await getJSON<Account>('/account')
    if (r.ok) { setAcc(r.data); setError('') } else setError(r.error)
  }, [])
  useEffect(() => { void load() }, [load])

  if (error) return <main className="a-sheet"><Retry error={error} onRetry={load} /></main>
  if (!acc) return <main className="a-sheet"><p className="a-hint">Loading…</p></main>
  const who = { name: acc.user.name, login: acc.user.email, email: acc.user.email }

  async function start() {
    setMsg('')
    const r = await sendJSON<{ qr: string; key: string }>('/account/2fa', 'POST', { action: 'start' })
    if (!r.ok) { setMsg(r.error); return }
    setSetup(r.data); setCode('')
  }
  async function confirm(e: React.FormEvent) {
    e.preventDefault()
    const r = await sendJSON<{ codes: string[] }>('/account/2fa', 'POST', { action: 'confirm', code })
    if (!r.ok) { setMsg(r.error); return }
    setSetup(null); setCodes(r.data.codes); setMsg(''); onToast('2-step sign-in is on'); void load()
  }
  async function withPassword() {
    const action = asking
    const r = await sendJSON<{ codes?: string[] }>('/account/2fa', 'POST', { action, password: pw })
    if (!r.ok) { setMsg(r.error); return }
    setAsking(null); setPw(''); setMsg('')
    if (action === 'codes' && r.data.codes) setCodes(r.data.codes)
    else onToast('2-step sign-in is off')
    void load()
  }
  function download() {
    const text = `RTI Publisher backup codes for ${acc!.user.email}\nEach code works once. Keep them somewhere safe.\n\n${codes!.join('\n')}\n`
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'rti-publisher-backup-codes.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <main className="a-sheet a-account">
      <section className="a-card">
        <h2 className="a-h2">{acc.user.name}</h2>
        <p className="a-hint" style={{ marginTop: 0 }}>Signs in as <b>{acc.user.email}</b> · {roleLabel}</p>
      </section>

      <section className="a-card">
        <h2 className="a-h2">Change my password</h2>
        <p className="a-hint">You will stay signed in here; every other device is signed out.</p>
        <div style={{ maxWidth: 420 }}>
          <NewPasswordForm who={who} submitLabel="Change password" onDone={(m) => onToast(m)} />
        </div>
      </section>

      <section className="a-card">
        <h2 className="a-h2">2-step sign-in</h2>
        <p className="a-hint">
          After your password, the admin also asks for a 6-digit code from an app on your phone
          (Google Authenticator or Microsoft Authenticator). Somebody who learns your password still cannot get in.
        </p>
        {msg && <div className="a-err">{msg}</div>}

        {acc.twoStep && !codes && (
          <>
            <p><span className="a-pill live">On</span> <span className="a-hint">{acc.backupLeft} unused backup code{acc.backupLeft === 1 ? '' : 's'} left.</span></p>
            <div className="a-row" style={{ gap: 8, display: 'flex', flexWrap: 'wrap' }}>
              <button className="a-btn" onClick={() => { setAsking('codes'); setMsg('') }}>Make new backup codes</button>
              <button className="a-btn" onClick={() => { setAsking('off'); setMsg('') }}>Turn off 2-step</button>
            </div>
          </>
        )}

        {!acc.twoStep && !setup && !codes && (
          <button className="a-btn p" onClick={start}>Turn on 2-step</button>
        )}

        {setup && (
          <form onSubmit={confirm} className="a-2step">
            <ol className="a-list">
              <li>Open the authenticator app and add an account (the + button).</li>
              <li>Scan this code, or type the key by hand.</li>
              <li>Type the 6-digit code the app shows, then Turn on.</li>
            </ol>
            <div className="a-qr" dangerouslySetInnerHTML={{ __html: setup.qr }} aria-label="QR code for the authenticator app" role="img" />
            <p className="a-hint">Key: <code className="a-mono" style={{ userSelect: 'all' }}>{setup.key}</code></p>
            <div className="a-field" style={{ maxWidth: 220 }}>
              <label htmlFor="setup-code">6-digit code</label>
              <input id="setup-code" className="a-inp a-mono" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value)} required />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="a-btn p">Turn on</button>
              <button type="button" className="a-btn" onClick={() => { setSetup(null); setMsg('') }}>Cancel</button>
            </div>
          </form>
        )}

        {codes && (
          <div className="a-codes">
            <div className="a-note"><div>
              <b>Your backup codes. They are shown only this once.</b> Each one signs you in once if you
              lose your phone. Copy or download them and keep them somewhere safe, not on the same phone.
            </div></div>
            <ul className="a-codelist">{codes.map((c) => <li key={c} className="a-mono">{c}</li>)}</ul>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="a-btn" onClick={() => { void navigator.clipboard?.writeText(codes.join('\n')); onToast('Copied') }}>Copy</button>
              <button className="a-btn" onClick={download}>Download</button>
              <button className="a-btn p" onClick={() => setCodes(null)}>I have saved them</button>
            </div>
          </div>
        )}
      </section>

      {asking && (
        <Dialog title={asking === 'off' ? 'Turn off 2-step sign-in' : 'Make new backup codes'}
          intro={asking === 'off' ? 'Your password alone will sign you in again.' : 'Your old backup codes stop working.'}
          onClose={() => { setAsking(null); setPw('') }}
          footer={<>
            <button className="a-btn" onClick={() => { setAsking(null); setPw('') }}>Cancel</button>
            <button className="a-btn p" disabled={!pw} onClick={withPassword}>{asking === 'off' ? 'Turn off' : 'Make new codes'}</button>
          </>}>
          {msg && <div className="a-err">{msg}</div>}
          <div className="a-field">
            <label htmlFor="confirm-pw">Your password</label>
            <PasswordInput id="confirm-pw" autoComplete="current-password" value={pw} onChange={setPw} />
          </div>
        </Dialog>
      )}
    </main>
  )
}

/* ----------------------------------------------------------- Activity log -- */
type LogRow = {
  id: number; at: string; action: string; user_id: number | null; user_name: string | null
  target: string | null; details: Record<string, unknown> | null; ip: string | null; browser: string | null
}
type LogData = { rows: LogRow[]; more: boolean; people: { id: number; name: string }[]; alerts: { locks: number; wrong: number } }

function detailText(d: Record<string, unknown> | null): string {
  if (!d) return ''
  return Object.entries(d).map(([k, v]) => {
    if (k === 'fields' && Array.isArray(v)) return `fields: ${v.join(', ')}`
    if (k === 'from' || k === 'to') return `${k} ${String(v)}`
    const name = k.replace(/([A-Z])/g, ' $1').toLowerCase()
    return `${name}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`
  }).join(' · ')
}
const stamp = (s: string) => new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function ActivityLog() {
  const [kind, setKind] = useState<'security' | 'change'>('security')
  const [person, setPerson] = useState('')
  const [text, setText] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [data, setData] = useState<LogData | null>(null)
  const [error, setError] = useState('')

  const params = useCallback((before?: number) => {
    const p = new URLSearchParams({ kind })
    if (person) p.set('user', person)
    if (text.trim()) p.set('q', text.trim())
    if (from) p.set('from', from)
    if (to) p.set('to', to)
    if (before) p.set('before', String(before))
    return p
  }, [kind, person, text, from, to])

  const load = useCallback(async () => {
    const r = await getJSON<LogData>('/activity', params())
    if (r.ok) { setData(r.data); setError('') } else setError(r.error)
  }, [params])
  useEffect(() => { const t = setTimeout(() => { void load() }, 250); return () => clearTimeout(t) }, [load])

  async function more() {
    if (!data?.rows.length) return
    const r = await getJSON<LogData>('/activity', params(data.rows[data.rows.length - 1]!.id))
    if (r.ok) setData({ ...r.data, rows: [...data.rows, ...r.data.rows] })
  }

  return (
    <main className="a-sheet">
      <div className="a-tabs" role="tablist">
        <button className="a-tab" role="tab" aria-selected={kind === 'security'} onClick={() => setKind('security')}>Security</button>
        <button className="a-tab" role="tab" aria-selected={kind === 'change'} onClick={() => setKind('change')}>Who did what</button>
      </div>
      <div className="a-filters">
        <select className="a-inp" value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Person">
          <option value="">Everybody</option>
          {(data?.people ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          <option value="none">Not signed in / server</option>
        </select>
        <input className="a-inp" placeholder="Search" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search" />
        <label className="a-hint">From <input className="a-inp" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="a-hint">To <input className="a-inp" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {error && <Retry error={error} onRetry={load} />}
      <Table head={['When', 'Who', 'What', 'About', 'IP', 'Browser']}>
        {data && data.rows.length === 0 && <Empty>Nothing here for these filters.</Empty>}
        {data?.rows.map((r) => (
          <tr key={r.id}>
            <td className="a-nowrap">{stamp(r.at)}</td>
            <td>{r.user_name ?? '—'}</td>
            <td><b className={/^(account locked|wrong|too many)/i.test(r.action) ? 'a-stoptext' : ''}>{r.action}</b></td>
            <td>{r.target ?? ''}{r.details ? <div className="a-slug">{detailText(r.details)}</div> : null}</td>
            <td className="a-mono">{r.ip ?? ''}</td>
            <td>{r.browser ?? ''}</td>
          </tr>
        ))}
      </Table>
      {data?.more && <p><button className="a-btn" onClick={more}>Show older</button></p>}
    </main>
  )
}

/** Overview: a warning when there were locks or 5+ wrong passwords in 24 hours. */
export function SecurityWarning({ alerts, onOpen }: { alerts: { locks: number; wrong: number; warn: boolean } | null | undefined; onOpen: () => void }) {
  if (!alerts?.warn) return null
  return (
    <div className="a-note a-warnnote" role="alert"><div>
      <b>Security: in the last 24 hours</b>{' '}
      {alerts.locks > 0 && <>{alerts.locks} account lock{alerts.locks === 1 ? '' : 's'}{alerts.wrong ? ' and ' : ''}</>}
      {alerts.wrong > 0 && <>{alerts.wrong} wrong password{alerts.wrong === 1 ? '' : 's'} or code{alerts.wrong === 1 ? '' : 's'}</>}.{' '}
      <button className="a-link" onClick={onOpen}>Open the activity log</button>
    </div></div>
  )
}

/** "Make one" for the People & access password box. */
export { makePassword }
