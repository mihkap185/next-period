import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

// ---------- Icons (16px, 1.5 stroke, square caps to match the ledger) ----------

const paths: Record<string, ReactNode> = {
  check: <path d="M3.5 8.5l3 3 6-7" />,
  more: (
    <>
      <rect x="2.5" y="7.25" width="1.5" height="1.5" fill="currentColor" stroke="none" />
      <rect x="7.25" y="7.25" width="1.5" height="1.5" fill="currentColor" stroke="none" />
      <rect x="12" y="7.25" width="1.5" height="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  plus: <path d="M8 3v10M3 8h10" />,
  search: (
    <>
      <path d="M7 2.75a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5z" />
      <path d="M10.25 10.25L13.5 13.5" />
    </>
  ),
  grades: <path d="M2.5 13.5h11M4 13.5v-4M7 13.5v-7M10 13.5v-5M13 13.5V3" />,
  diary: (
    <>
      <path d="M3.5 2.5h8v11h-8z" />
      <path d="M6 5.5h3M6 8h3" />
    </>
  ),
  activity: <path d="M2 8.5h2.5l1.5-4 3 8 1.5-4H14" />,
  idea: (
    <>
      <path d="M8 2.5a3.75 3.75 0 0 0-2 6.9V11h4V9.4a3.75 3.75 0 0 0-2-6.9z" />
      <path d="M6.25 13.5h3.5" />
    </>
  ),
  flag: <path d="M3.5 14V2.5M3.5 3h8l-1.5 2.75L11.5 8.5h-8" />,
  target: (
    <>
      <path d="M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z" />
      <path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
    </>
  ),
  user: (
    <>
      <path d="M8 2.5a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5z" />
      <path d="M3 13.5c.5-2.5 2.5-3.75 5-3.75s4.5 1.25 5 3.75" />
    </>
  ),
  x: <path d="M4 4l8 8M12 4l-8 8" />,
  today: (
    <>
      <path d="M2.5 3.5h11v10h-11z" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </>
  ),
  sliders: <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6M10 3v3M6 10v3" />,
  menu: <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />,
  arrow: <path d="M3 8h10M9 4l4 4-4 4" />,
  download: <path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10" />,
  upload: <path d="M8 10.5v-8M4.5 6L8 2.5 11.5 6M3 13.5h10" />,
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M8 1.2a6.8 6.8 0 0 0-2.15 13.25c.34.06.47-.15.47-.33v-1.17c-1.9.41-2.3-.92-2.3-.92-.31-.79-.76-1-.76-1-.62-.43.05-.42.05-.42.68.05 1.04.7 1.04.7.61 1.04 1.6.74 1.98.57.06-.44.24-.74.43-.91-1.51-.17-3.1-.76-3.1-3.37 0-.74.27-1.35.7-1.83-.07-.17-.3-.87.07-1.8 0 0 .57-.18 1.87.7a6.5 6.5 0 0 1 3.4 0c1.3-.88 1.87-.7 1.87-.7.37.93.14 1.63.07 1.8.44.48.7 1.09.7 1.83 0 2.62-1.6 3.2-3.11 3.36.25.21.46.62.46 1.26v1.87c0 .18.12.4.47.33A6.8 6.8 0 0 0 8 1.2z"
    />
  ),
}

export function Icon({ name, size = 16, className = '' }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {paths[name]}
    </svg>
  )
}

export function Dot({ color, size = 7 }: { color: string; size?: number }) {
  return <span aria-hidden="true" className="inline-block shrink-0" style={{ width: size, height: size, background: color }} />
}

/** The planner's mark: three ruled lines getting shorter, like a list being worked through. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" fill="var(--color-accent)" />
      <rect x="8" y="9" width="16" height="2.5" fill="var(--color-accent-ink)" />
      <rect x="8" y="15" width="11" height="2.5" fill="var(--color-accent-ink)" />
      <rect x="8" y="21" width="6" height="2.5" fill="var(--color-accent-ink)" />
    </svg>
  )
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Mark size={size} />
      <span className="font-mono text-[14px] font-medium uppercase tracking-[0.04em]">Next Period</span>
    </span>
  )
}

// ---------- Popover menu ----------

export interface MenuItem {
  label: string
  onSelect: () => void
  danger?: boolean
  hint?: string
}

export function Menu({ items, label, align = 'right' }: { items: (MenuItem | 'sep')[]; label: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const els = [...(root.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]') ?? [])]
        const i = els.indexOf(document.activeElement as HTMLButtonElement)
        const next = e.key === 'ArrowDown' ? (i + 1) % els.length : (i - 1 + els.length) % els.length
        els[next]?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    root.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`grid size-7 place-items-center text-faint transition-colors hover:bg-raised hover:text-ink ${open ? 'bg-raised text-ink' : ''}`}
      >
        <Icon name="more" />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-8 z-30 min-w-44 border border-line-strong bg-bg py-1 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.5)] ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {items.map((it, i) =>
            it === 'sep' ? (
              <div key={i} className="my-1 h-px bg-line" />
            ) : (
              <button
                key={it.label}
                role="menuitem"
                type="button"
                onClick={() => {
                  setOpen(false)
                  it.onSelect()
                }}
                className={`flex w-full items-center justify-between gap-6 px-3 py-[7px] text-left text-[13px] outline-none hover:bg-raised focus-visible:bg-raised ${it.danger ? 'text-danger' : 'text-ink'}`}
              >
                {it.label}
                {it.hint && <span className="font-mono text-[11px] text-faint">{it.hint}</span>}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

// ---------- Toasts ----------

interface Toast {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

const ToastCtx = createContext<(text: string, action?: Toast['action']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastHost({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string, action?: Toast['action']) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-2), { id, text, action }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-4 border border-line-strong bg-raised py-2 pr-2 pl-4 text-[13px] shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]"
          >
            <span>{t.text}</span>
            {t.action ? (
              <button
                type="button"
                className="h-7 px-2.5 font-medium text-accent-text hover:bg-line"
                onClick={() => {
                  t.action!.run()
                  setToasts((all) => all.filter((x) => x.id !== t.id))
                }}
              >
                {t.action.label}
              </button>
            ) : (
              <span className="w-1" />
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

// ---------- Hooks ----------

/** Re-renders on the minute so greetings, "Now" and the time marker stay right. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t: number
    const tick = () => {
      setNow(new Date())
      t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    }
    t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    const onVis = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return now
}

/** Tracks the browser's online state. */
export function useOnline(): boolean {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return on
}
