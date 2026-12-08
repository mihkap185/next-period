import { useState, type FormEvent } from 'react'
import { isoDate, shortDate, toMinutes, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/dates'
import { describe } from '../lib/events'
import { CLASS_COLORS, uid, usePlanner } from '../lib/store'
import type { Freq, RecurringEvent } from '../lib/types'
import { Dot, Icon, useToast } from '../components/ui'
import { Section } from './Section'

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const FREQS: { id: Freq; label: string }[] = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'biweekly', label: 'Every 2 weeks' },
  { id: 'daily', label: 'Every day' },
  { id: 'monthly', label: 'Monthly' },
]

interface Draft {
  title: string
  freq: Freq
  days: number[]
  start: string
  end: string
  from: string
  until: string
  color: string
}

const blank = (): Draft => ({ title: '', freq: 'weekly', days: [], start: '16:00', end: '17:00', from: isoDate(new Date()), until: '', color: CLASS_COLORS[1] })

export function EventsSection() {
  const [state, set] = usePlanner()
  const toast = useToast()
  const [draft, setDraft] = useState<Draft>(blank)
  const [editing, setEditing] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const d = (patch: Partial<Draft>) => setDraft((x) => ({ ...x, ...patch }))

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.title.trim()) return setErr('Give it a name.')
    if ((draft.freq === 'weekly' || draft.freq === 'biweekly') && draft.days.length === 0) return setErr('Pick at least one day.')
    if (toMinutes(draft.end) <= toMinutes(draft.start)) return setErr('It ends before it starts.')
    if (draft.until && draft.until < draft.from) return setErr('The end date is before the start date.')
    setErr('')
    const ev: RecurringEvent = {
      id: editing ?? uid(),
      title: draft.title.trim(),
      freq: draft.freq,
      days: [...draft.days].sort(),
      start: draft.start,
      end: draft.end,
      from: draft.from,
      until: draft.until || undefined,
      skips: editing ? (state.events.find((x) => x.id === editing)?.skips ?? []) : [],
      color: draft.color,
    }
    set((s) => ({ ...s, events: editing ? s.events.map((x) => (x.id === editing ? ev : x)) : [...s.events, ev] }))
    toast(editing ? `Updated ${ev.title}` : `Added ${ev.title}`)
    setEditing(null)
    setDraft(blank())
  }

  const edit = (ev: RecurringEvent) => {
    setEditing(ev.id)
    setErr('')
    setDraft({ title: ev.title, freq: ev.freq, days: ev.days, start: ev.start, end: ev.end, from: ev.from, until: ev.until ?? '', color: ev.color })
  }

  const remove = (ev: RecurringEvent) => {
    set((s) => ({ ...s, events: s.events.filter((x) => x.id !== ev.id) }))
    if (editing === ev.id) {
      setEditing(null)
      setDraft(blank())
    }
    toast(`Deleted ${ev.title}`, { label: 'Undo', run: () => set((s) => ({ ...s, events: [...s.events, ev] })) })
  }

  const needsDays = draft.freq === 'weekly' || draft.freq === 'biweekly'

  return (
    <Section id="s-events" title="Repeating events" desc="Practices, lessons, clubs, a standing shift. They show up in the right part of the day on Today, and you can skip one day at a time.">
      {state.events.length > 0 && (
        <ul className="mb-4 border border-line">
          {state.events.map((ev) => {
            const ended = ev.until && ev.until < isoDate(new Date())
            return (
              <li key={ev.id} className={`flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 ${editing === ev.id ? 'bg-raised' : ''}`}>
                <Dot color={ev.color} size={8} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[13.5px] ${ended ? 'text-faint' : ''}`}>{ev.title}</p>
                  <p className="num mt-0.5 truncate text-[11.5px] text-faint">
                    {describe(ev)}
                    {ev.until ? ` · until ${shortDate(ev.until)}` : ''}
                    {ev.skips.length ? ` · ${ev.skips.length} skipped` : ''}
                  </p>
                </div>
                <button type="button" className="btn btn-quiet h-7 text-[12px]" onClick={() => edit(ev)}>
                  Edit
                </button>
                <button type="button" aria-label={`Delete ${ev.title}`} onClick={() => remove(ev)} className="grid size-7 shrink-0 place-items-center text-faint hover:bg-raised hover:text-ink">
                  <Icon name="x" size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <form onSubmit={save} className="border border-line p-4">
        <p className="mb-4 text-[13px] font-medium">{editing ? 'Edit event' : 'New event'}</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[200px] flex-1 flex-col gap-1.5">
            <span className="label">Name</span>
            <input className="field" value={draft.title} maxLength={50} placeholder="Soccer practice" onChange={(e) => d({ title: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Repeats</span>
            <select className="field w-[150px]" value={draft.freq} onChange={(e) => d({ freq: e.target.value as Freq })}>
              {FREQS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="label">Time</span>
            <div className="flex items-center gap-2">
              <input type="time" aria-label="Start time" className="field num w-[134px]" value={draft.start} onChange={(e) => e.target.value && d({ start: e.target.value })} />
              <span className="text-faint">–</span>
              <input type="time" aria-label="End time" className="field num w-[134px]" value={draft.end} onChange={(e) => e.target.value && d({ end: e.target.value })} />
            </div>
          </div>
        </div>

        {needsDays && (
          <div className="mt-4">
            <span className="label">On</span>
            <div role="group" aria-label="Days" className="mt-1.5 flex flex-wrap gap-1.5">
              {ORDER.map((i) => {
                const on = draft.days.includes(i)
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    aria-label={WEEKDAYS[i]}
                    onClick={() => d({ days: on ? draft.days.filter((x) => x !== i) : [...draft.days, i] })}
                    className={`h-8 w-11 border text-[12.5px] transition-colors ${on ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong text-muted hover:text-ink'}`}
                  >
                    {WEEKDAYS_SHORT[i]}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="label">{draft.freq === 'monthly' ? 'First date' : 'Starts'}</span>
            <input type="date" className="field num w-[150px]" value={draft.from} onChange={(e) => e.target.value && d({ from: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Ends (optional)</span>
            <input type="date" className="field num w-[150px]" value={draft.until} min={draft.from} onChange={(e) => d({ until: e.target.value })} />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="label">Color</span>
            <div role="radiogroup" aria-label="Color" className="flex h-[34px] items-center gap-1">
              {CLASS_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={draft.color === c}
                  aria-label={c}
                  onClick={() => d({ color: c })}
                  className={`grid size-7 place-items-center border ${draft.color === c ? 'border-ink' : 'border-transparent hover:border-line-strong'}`}
                >
                  <Dot color={c} size={12} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-ghost">
            {editing ? (
              'Save changes'
            ) : (
              <>
                <Icon name="plus" size={14} />
                Add event
              </>
            )}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                setEditing(null)
                setDraft(blank())
                setErr('')
              }}
            >
              Cancel
            </button>
          )}
          {err && (
            <p role="alert" className="text-[12.5px] text-danger">
              {err}
            </p>
          )}
        </div>
      </form>
    </Section>
  )
}
