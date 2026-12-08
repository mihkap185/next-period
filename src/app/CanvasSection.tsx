import { useEffect, useState, type FormEvent } from 'react'
import { CanvasError, normalizeBase, normalizeFeed, pullFeed, whoAmI } from '../lib/canvas'
import { usePlanner } from '../lib/store'
import { ago, useSync } from '../lib/sync'
import type { CanvasSettings } from '../lib/types'
import { useNow, useToast } from '../components/ui'
import { Section } from './Section'

export function CanvasSection() {
  const [state] = usePlanner()
  return (
    <Section
      id="s-canvas"
      title="Canvas"
      desc={
        <>
          Bring in assignments, due dates and missing work. Canvas syncs when you open the planner and every 20 minutes while it’s open.
        </>
      }
    >
      {state.canvas ? <Connected c={state.canvas} /> : <Connect />}
    </Section>
  )
}

function Connect() {
  const [, set] = usePlanner()
  const sync = useSync()
  const toast = useToast()
  const [mode, setMode] = useState<CanvasSettings['mode']>('token')
  const [base, setBase] = useState('')
  const [token, setToken] = useState('')
  const [feed, setFeed] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      let next: CanvasSettings
      if (mode === 'token') {
        const b = normalizeBase(base)
        const t = token.trim()
        if (t.length < 20) throw new CanvasError('Paste the whole access token. It’s a long string of letters and numbers.')
        const user = await whoAmI(b, t)
        next = { mode, base: b, token: t, feedUrl: '', user }
      } else {
        const f = normalizeFeed(feed)
        await pullFeed(f)
        next = { mode, base: new URL(f).origin, token: '', feedUrl: f }
      }
      set((s) => ({ ...s, canvas: next }))
      setToken('')
      // Let the store settle, then pull everything in.
      window.setTimeout(async () => {
        const r = await sync?.sync()
        if (r) toast(`Canvas connected: ${r.added} ${r.added === 1 ? 'item' : 'items'} added`)
      }, 0)
    } catch (e) {
      setErr(e instanceof CanvasError ? e.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-[640px]">
      <div role="tablist" aria-label="How to connect" className="flex border border-line">
        {(
          [
            ['token', 'Access token', 'recommended'],
            ['feed', 'Calendar feed', 'if tokens are off'],
          ] as const
        ).map(([m, label, note]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m)
              setErr('')
            }}
            className={`flex h-10 flex-1 items-center justify-center gap-2 border-r border-line text-[13px] last:border-r-0 ${mode === m ? 'bg-raised text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}
          >
            {label}
            <span className="hidden text-[11.5px] text-faint sm:inline">{note}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="border border-t-0 border-line p-5">
        {mode === 'token' ? (
          <>
            <ol className="mb-5 flex list-none flex-col gap-1.5 text-[13px] text-muted">
              <Step n={1}>In Canvas, open <b className="font-medium text-ink">Account → Settings</b>.</Step>
              <Step n={2}>
                Under Approved Integrations, choose <b className="font-medium text-ink">+ New access token</b>. Purpose: “Next Period”.
              </Step>
              <Step n={3}>Copy the token and paste it below. Canvas only shows it once.</Step>
            </ol>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="label">Canvas address</span>
                <input
                  className="field"
                  value={base}
                  onChange={(e) => setBase(e.target.value)}
                  placeholder="yourschool.instructure.com"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label">Access token</span>
                <input
                  className="field num"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste token"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            </div>
          </>
        ) : (
          <>
            <ol className="mb-5 flex list-none flex-col gap-1.5 text-[13px] text-muted">
              <Step n={1}>In Canvas, open <b className="font-medium text-ink">Calendar</b>.</Step>
              <Step n={2}>
                At the bottom right, choose <b className="font-medium text-ink">Calendar feed</b> and copy the link.
              </Step>
              <Step n={3}>The feed has assignments and due dates, but not whether you’ve turned them in.</Step>
            </ol>
            <label className="flex flex-col gap-1.5">
              <span className="label">Calendar feed link</span>
              <input
                className="field num"
                value={feed}
                onChange={(e) => setFeed(e.target.value)}
                placeholder="https://yourschool.instructure.com/feeds/calendars/user_….ics"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          </>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Checking…' : 'Connect Canvas'}
          </button>
          {err && (
            <p role="alert" className="text-[12.5px] text-danger">
              {err}
            </p>
          )}
        </div>
      </form>
      <Privacy />
    </div>
  )
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="num mt-px text-[11px] text-faint">{n}</span>
      <span>{children}</span>
    </li>
  )
}

function Privacy() {
  return (
    <p className="mt-3 max-w-[62ch] text-[12px] leading-[1.55] text-faint">
      <span>
        Your token is saved in this browser only and is left out of backups. Canvas doesn’t allow browsers to call it directly, so requests pass through a small relay on this site that
        forwards them and stores nothing. You can revoke the token in Canvas at any time.
      </span>
    </p>
  )
}

function Connected({ c }: { c: CanvasSettings }) {
  const [state, set] = usePlanner()
  const sync = useSync()
  const toast = useToast()
  useNow()
  const [confirm, setConfirm] = useState<'' | 'disconnect' | 'remove'>('')
  useEffect(() => {
    if (!confirm) return
    const t = window.setTimeout(() => setConfirm(''), 4000)
    return () => window.clearTimeout(t)
  }, [confirm])

  const imported = state.tasks.filter((t) => t.source?.kind === 'canvas')
  const open = imported.filter((t) => !t.done).length
  const twice = (k: 'disconnect' | 'remove', run: () => void) => () => {
    if (confirm !== k) return setConfirm(k)
    setConfirm('')
    run()
  }

  const rows: [string, string, string?][] = [
    ['Account', c.user ?? (c.mode === 'feed' ? 'Calendar feed' : '—')],
    ['Address', c.base.replace('https://', '')],
    ['Method', c.mode === 'token' ? 'Access token' : 'Calendar feed (no submission status)'],
    ['Last sync', sync?.syncing ? 'Syncing…' : c.lastSync ? ago(c.lastSync) : 'Not yet'],
    ['Imported', `${imported.length} ${imported.length === 1 ? 'item' : 'items'}, ${open} open`],
  ]

  return (
    <div className="max-w-[640px]">
      <dl className="border border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[110px_1fr] gap-4 border-b border-line px-4 py-2.5 text-[13px] last:border-b-0">
            <dt className="text-muted">{k}</dt>
            <dd className={k === 'Address' ? 'num truncate text-[12.5px]' : 'truncate'}>{v}</dd>
          </div>
        ))}
        {c.lastError && (
          <div className="grid grid-cols-[110px_1fr] gap-4 border-t border-line bg-danger/10 px-4 py-2.5 text-[13px]">
            <dt className="text-danger">Last error</dt>
            <dd role="alert" className="text-danger">
              {c.lastError}
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={sync?.syncing}
          onClick={async () => {
            const r = await sync?.sync()
            if (r) toast(r.added || r.updated ? `Canvas: ${r.added} new, ${r.updated} updated` : 'Canvas: already up to date')
          }}
        >
          {sync?.syncing ? 'Syncing…' : 'Sync now'}
        </button>
        {state.hiddenCanvas.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              set((s) => ({ ...s, hiddenCanvas: [] }))
              window.setTimeout(() => sync?.sync(), 0)
              toast('Hidden Canvas items will come back on this sync')
            }}
          >
            Show {state.hiddenCanvas.length} hidden
          </button>
        )}
        <button
          type="button"
          className={`btn ${confirm === 'disconnect' ? 'border-danger text-danger' : 'btn-ghost'}`}
          onClick={twice('disconnect', () => {
            set((s) => ({ ...s, canvas: undefined }))
            toast('Canvas disconnected. Imported tasks stay; revoke the token in Canvas too.')
          })}
        >
          {confirm === 'disconnect' ? 'Click again to disconnect' : 'Disconnect'}
        </button>
        {imported.length > 0 && (
          <button
            type="button"
            className={`btn ${confirm === 'remove' ? 'border-danger text-danger' : 'btn-quiet'}`}
            onClick={twice('remove', () => {
              const before = state
              set((s) => ({ ...s, canvas: undefined, tasks: s.tasks.filter((t) => !t.source), hiddenCanvas: [] }))
              toast(`Disconnected and removed ${imported.length} Canvas items`, {
                label: 'Undo',
                run: () => set((s) => ({ ...s, canvas: before.canvas, tasks: before.tasks, hiddenCanvas: before.hiddenCanvas })),
              })
            })}
          >
            {confirm === 'remove' ? 'Click again to remove all' : 'Disconnect and remove items'}
          </button>
        )}
      </div>
      <Privacy />
    </div>
  )
}
