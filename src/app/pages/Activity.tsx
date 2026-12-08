import { useMemo, useState, type FormEvent } from 'react'
import { isoDate, shortDate } from '../../lib/dates'
import { uid, usePlanner } from '../../lib/store'
import type { ActivityEntry } from '../../lib/types'
import { Icon, useNow, useToast } from '../../components/ui'
import { Empty, PageHeader, Squares, Stats, useJumpTarget } from '../kit'

export const ACTIVITY_CATEGORIES = ['Club', 'Sport', 'Volunteering', 'Work', 'Arts', 'Academic', 'Other']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const fmtHours = (h: number) => (Number.isInteger(h) ? String(h) : h.toFixed(1))

export function Activity() {
  const [state, set] = usePlanner()
  const toast = useToast()
  const today = isoDate(useNow())
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Club')
  const [hours, setHours] = useState('1')
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  useJumpTarget()

  const names = useMemo(() => [...new Set(state.activities.map((a) => a.name))], [state.activities])

  const add = (e: FormEvent) => {
    e.preventDefault()
    const h = parseFloat(hours)
    if (!name.trim()) return setErr('What was it?')
    if (!(h > 0 && h <= 24)) return setErr('Hours should be between 0 and 24.')
    setErr('')
    set((s) => ({ ...s, activities: [...s.activities, { id: uid(), date, name: name.trim(), category, hours: Math.round(h * 4) / 4, note: note.trim() || undefined }] }))
    setNote('')
  }

  // Picking a name you've used before fills in its category.
  const pickName = (v: string) => {
    setName(v)
    const prev = [...state.activities].reverse().find((a) => a.name.toLowerCase() === v.trim().toLowerCase())
    if (prev) setCategory(prev.category)
  }

  const totals = useMemo(() => {
    const m = new Map<string, { name: string; category: string; hours: number; sessions: number; last: string }>()
    for (const a of state.activities) {
      const k = a.name.toLowerCase()
      const t = m.get(k) ?? { name: a.name, category: a.category, hours: 0, sessions: 0, last: a.date }
      t.hours += a.hours
      t.sessions++
      if (a.date > t.last) t.last = a.date
      m.set(k, t)
    }
    return [...m.values()].sort((a, b) => b.hours - a.hours)
  }, [state.activities])

  const all = totals.reduce((n, t) => n + t.hours, 0)
  const max = totals[0]?.hours ?? 0
  const thisMonth = state.activities.filter((a) => a.date.slice(0, 7) === today.slice(0, 7)).reduce((n, a) => n + a.hours, 0)

  const byMonth = useMemo(() => {
    const m = new Map<string, ActivityEntry[]>()
    for (const a of [...state.activities].sort((x, y) => y.date.localeCompare(x.date))) {
      const k = a.date.slice(0, 7)
      m.set(k, [...(m.get(k) ?? []), a])
    }
    return [...m.entries()]
  }, [state.activities])

  const csv = () => {
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
    const rows = [['Date', 'Activity', 'Category', 'Hours', 'Note'], ...[...state.activities].sort((a, b) => a.date.localeCompare(b.date)).map((a) => [a.date, a.name, a.category, String(a.hours), a.note ?? ''])]
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const el = document.createElement('a')
    el.href = url
    el.download = `activity-hours-${today}.csv`
    el.click()
    URL.revokeObjectURL(url)
  }

  const remove = (a: ActivityEntry) => {
    set((s) => ({ ...s, activities: s.activities.filter((x) => x.id !== a.id) }))
    toast('Entry deleted', { label: 'Undo', run: () => set((s) => ({ ...s, activities: [...s.activities, a] })) })
  }

  return (
    <div>
      <PageHeader eyebrow="Hours" title="Activity" desc="Log clubs, sports, volunteering and work. Handy when an application asks for hours.">
        <Stats items={[['Total', `${fmtHours(all)} h`], ['This month', `${fmtHours(thisMonth)} h`], ['Activities', totals.length]]} />
      </PageHeader>

      <form onSubmit={add} className="border-t border-line bg-surface px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[200px] flex-[2] flex-col gap-1.5">
            <span className="label">Activity</span>
            <input id="add-activity" className="field" list="activity-names" placeholder="Debate club" value={name} maxLength={60} onChange={(e) => pickName(e.target.value)} />
            <datalist id="activity-names">
              {names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Category</span>
            <select className="field w-[140px]" value={category} onChange={(e) => setCategory(e.target.value)}>
              {ACTIVITY_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Hours</span>
            <input className="field num w-[84px]" type="number" min="0.25" max="24" step="0.25" value={hours} onChange={(e) => setHours(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Date</span>
            <input className="field num w-[150px]" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          <label className="flex min-w-[160px] flex-[2] flex-col gap-1.5">
            <span className="label">Note (optional)</span>
            <input className="field" value={note} maxLength={140} placeholder="What you did" onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary">
            <Icon name="plus" size={14} />
            Log
          </button>
        </div>
        {err && (
          <p role="alert" className="mt-2 text-[12.5px] text-danger">
            {err}
          </p>
        )}
      </form>

      {totals.length === 0 ? (
        <Empty>Nothing logged yet. Each entry adds to a running total per activity.</Empty>
      ) : (
        <>
          <section aria-label="Totals" className="border-t border-line">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="label px-6 py-2.5 font-normal sm:px-8">Activity</th>
                  <th className="label hidden py-2.5 font-normal sm:table-cell">Category</th>
                  <th className="label hidden w-[30%] py-2.5 font-normal md:table-cell">
                    <span className="sr-only">Share</span>
                  </th>
                  <th className="label py-2.5 text-right font-normal">Sessions</th>
                  <th className="label px-6 py-2.5 text-right font-normal sm:px-8">Hours</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((t) => (
                  <tr key={t.name} className="border-b border-line">
                    <td className="px-6 py-2.5 sm:px-8">
                      {t.name}
                      <span className="num ml-2 text-[11px] text-faint">last {shortDate(t.last)}</span>
                    </td>
                    <td className="hidden py-2.5 text-muted sm:table-cell">{t.category}</td>
                    <td className="hidden py-2.5 pr-6 md:table-cell">
                      <Squares value={t.hours} total={max} cells={24} tone="ink" />
                    </td>
                    <td className="num py-2.5 text-right text-muted">{t.sessions}</td>
                    <td className="num px-6 py-2.5 text-right sm:px-8">{fmtHours(t.hours)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end px-6 py-3 sm:px-8">
              <button type="button" className="btn btn-quiet text-[12.5px]" onClick={csv}>
                <Icon name="download" size={13} />
                Export CSV
              </button>
            </div>
          </section>

          <section aria-label="Log" className="border-t border-line pb-6">
            {byMonth.map(([month, rows]) => {
              const [y, m] = month.split('-').map(Number)
              return (
                <div key={month}>
                  <div className="flex items-baseline justify-between px-6 pt-5 pb-2 sm:px-8">
                    <h2 className="text-[15px] font-medium tracking-[-0.01em]">
                      {MONTHS[m - 1]} {y}
                    </h2>
                    <span className="num text-[11px] text-faint">{fmtHours(rows.reduce((n, r) => n + r.hours, 0))} h</span>
                  </div>
                  <ul>
                    {rows.map((a) => (
                      <li key={a.id} id={`activity-${a.id}`} className="group flex items-center gap-4 border-t border-line px-6 py-2.5 text-[13px] sm:px-8">
                        <span className="num w-[52px] shrink-0 text-[11.5px] text-faint">{shortDate(a.date)}</span>
                        <span className="min-w-0 flex-1 truncate">
                          {a.name}
                          {a.note && <span className="text-muted"> · {a.note}</span>}
                        </span>
                        <span className="hidden text-[12px] text-faint sm:inline">{a.category}</span>
                        <span className="num w-10 shrink-0 text-right">{fmtHours(a.hours)}h</span>
                        <button
                          type="button"
                          aria-label={`Delete ${a.name} on ${shortDate(a.date)}`}
                          onClick={() => remove(a)}
                          className="grid size-7 shrink-0 place-items-center text-faint opacity-100 hover:bg-raised hover:text-ink md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                        >
                          <Icon name="x" size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </section>
        </>
      )}
    </div>
  )
}

