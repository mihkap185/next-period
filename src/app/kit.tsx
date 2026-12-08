import { useEffect, type ReactNode } from 'react'
import { daysBetween, relativeDay } from '../lib/dates'

/** Page title block, same rhythm on every page. */
export function PageHeader({ eyebrow, title, desc, children }: { eyebrow: string; title: string; desc?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-6 pt-8 pb-6 sm:px-8">
      <div className="min-w-0">
        <p className="num text-[12px] text-faint">{eyebrow}</p>
        <h1 className="mt-2 text-[30px] leading-[1.1] font-normal tracking-[-0.03em] sm:text-[34px]">{title}</h1>
        {desc && <p className="mt-2 max-w-[60ch] text-[14px] text-muted">{desc}</p>}
      </div>
      {children}
    </header>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-6 py-6 text-[13px] text-faint sm:px-8">{children}</p>
}

/** Stat strip like the one on Today. */
export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="flex items-stretch divide-x divide-line border border-line">
      {items.map(([k, v]) => (
        <div key={k} className="flex min-w-0 flex-col justify-center gap-0.5 px-3.5 py-2">
          <dt className="label !text-[10px]">{k}</dt>
          <dd className="truncate text-[13px] font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Progress as a row of flat squares (the ledger's only chart). */
export function Squares({ value, total, cells = 20, tone = 'accent' }: { value: number; total: number; cells?: number; tone?: 'accent' | 'ink' }) {
  const on = total > 0 ? Math.round((Math.min(value, total) / total) * cells) : 0
  return (
    <span className="flex gap-[2px]" aria-hidden>
      {Array.from({ length: cells }, (_, i) => (
        <span key={i} className={`h-2.5 flex-1 ${i < on ? (tone === 'accent' ? 'bg-accent' : 'bg-ink/70') : 'bg-line'}`} />
      ))}
    </span>
  )
}

export function Tag({ children, onRemove }: { children: ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex h-[22px] items-center gap-1 border border-line px-1.5 text-[11.5px] text-muted">
      {children}
      {onRemove && (
        <button type="button" aria-label={`Remove ${children}`} onClick={onRemove} className="-mr-0.5 px-0.5 text-faint hover:text-ink">
          ×
        </button>
      )}
    </span>
  )
}

/** "in 3 days", "today", "2 days ago" with colour for urgency. */
export function Deadline({ date, today, done = false }: { date?: string; today: string; done?: boolean }) {
  if (!date) return <span className="text-faint">—</span>
  const n = daysBetween(today, date)
  const tone = done ? 'text-faint' : n < 0 ? 'text-faint line-through' : n <= 3 ? 'text-danger' : n <= 14 ? 'text-accent-text' : 'text-muted'
  const rel = n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 1 && n < 60 ? `in ${n} days` : n < 0 ? `${-n}d ago` : relativeDay(date, today)
  return (
    <span className={`num whitespace-nowrap text-[12px] ${tone}`} title={date}>
      {rel}
    </span>
  )
}

/** Select styled as a quiet inline control (used for statuses in tables). */
export function InlineSelect<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-7 border border-transparent bg-transparent pr-1 pl-1.5 text-[12.5px] text-muted outline-none hover:border-line focus:border-accent"
    >
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

/**
 * When the URL hash names an element (from search or "New …"), scroll to it and
 * flash it; if it's an input, focus it.
 */
export function useJumpTarget(ready = true) {
  useEffect(() => {
    if (!ready) return
    const go = (id: string) => {
      const el = document.getElementById(id)
      if (!el) return
      el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus({ preventScroll: true })
      else {
        el.classList.add('np-flash')
        window.setTimeout(() => el.classList.remove('np-flash'), 1600)
      }
    }
    const first = location.hash.slice(1)
    if (first) requestAnimationFrame(() => go(decodeURIComponent(first)))
    const on = (e: Event) => requestAnimationFrame(() => go((e as CustomEvent<string>).detail))
    window.addEventListener('np:focus', on)
    return () => window.removeEventListener('np:focus', on)
  }, [ready])
}
