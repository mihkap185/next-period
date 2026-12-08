import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, isoDate, longDate, parseDate, shortDate, WEEKDAYS_SHORT } from '../../lib/dates'
import { uid, usePlanner } from '../../lib/store'
import type { DiaryEntry } from '../../lib/types'
import { Icon, useNow } from '../../components/ui'
import { PageHeader, Stats, useJumpTarget } from '../kit'

const MOODS = ['Rough', 'Meh', 'Okay', 'Good', 'Great']
const PROMPTS = [
  'What went well today?',
  'What’s on your mind?',
  'One thing you learned, one thing you’d redo.',
  'What are you looking forward to?',
  'What took more energy than it should have?',
]

/** Consecutive days with an entry, ending today or yesterday. */
function streak(entries: DiaryEntry[], today: string): number {
  const days = new Set(entries.filter((e) => e.text.trim()).map((e) => e.date))
  let d = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function Diary() {
  const [state, set] = usePlanner()
  const today = isoDate(useNow())
  const [date, setDate] = useState(() => (location.hash.startsWith('#diary-') ? location.hash.slice(7) : today))
  const [q, setQ] = useState('')
  const entry = state.diary.find((e) => e.date === date)
  const area = useRef<HTMLTextAreaElement>(null)
  useJumpTarget()

  // Search results and "jump to date" both arrive as #diary-YYYY-MM-DD.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (id.startsWith('diary-')) setDate(id.slice(6))
    }
    window.addEventListener('np:focus', on)
    return () => window.removeEventListener('np:focus', on)
  }, [])

  const write = (patch: Partial<DiaryEntry>) =>
    set((s) => {
      const now = new Date().toISOString()
      const has = s.diary.some((e) => e.date === date)
      const diary = has
        ? s.diary.map((e) => (e.date === date ? { ...e, ...patch, updatedAt: now } : e))
        : [...s.diary, { id: uid(), date, text: '', updatedAt: now, ...patch }]
      // Drop entries that end up empty so the list stays clean.
      return { ...s, diary: diary.filter((e) => e.text.trim() || e.mood) }
    })

  // Grow the textarea with its content.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(260, el.scrollHeight)}px`
  }, [entry?.text, date])

  const past = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return [...state.diary]
      .filter((e) => e.text.trim() && (!needle || e.text.toLowerCase().includes(needle)))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [state.diary, q])

  const words = entry?.text.trim() ? entry.text.trim().split(/\s+/).length : 0
  const prompt = PROMPTS[parseDate(date).getDate() % PROMPTS.length]
  const s = streak(state.diary, today)

  return (
    <div>
      <PageHeader eyebrow="Journal" title="Diary" desc="A few lines a day. Private to this browser.">
        <Stats items={[['Entries', state.diary.filter((e) => e.text.trim()).length], ['Streak', s ? `${s} ${s === 1 ? 'day' : 'days'}` : '—']]} />
      </PageHeader>

      <div className="grid border-t border-line lg:grid-cols-[1fr_340px] lg:divide-x lg:divide-line">
        <section aria-label={`Entry for ${longDate(date)}`} className="min-w-0">
          <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-3 sm:px-8">
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))} className="grid size-8 place-items-center text-muted hover:bg-raised hover:text-ink">
                <Icon name="arrow" size={14} className="rotate-180" />
              </button>
              <button
                type="button"
                aria-label="Next day"
                disabled={date >= today}
                onClick={() => setDate(addDays(date, 1))}
                className="grid size-8 place-items-center text-muted hover:bg-raised hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <Icon name="arrow" size={14} />
              </button>
              <h2 className="ml-2 text-[15px] font-medium tracking-[-0.01em]">{date === today ? 'Today' : longDate(date)}</h2>
              {date !== today && <span className="num ml-2 hidden text-[11px] text-faint sm:inline">{date}</span>}
            </div>
            {date !== today && (
              <button type="button" className="btn btn-quiet h-7 text-[12px]" onClick={() => setDate(today)}>
                Back to today
              </button>
            )}
          </div>

          <div className="px-6 pt-5 sm:px-8">
            <div role="radiogroup" aria-label="Mood" className="flex flex-wrap items-center gap-1.5">
              <span className="label mr-2">Mood</span>
              {MOODS.map((m, i) => {
                const v = i + 1
                const on = entry?.mood === v
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => write({ mood: on ? undefined : v })}
                    className={`flex h-7 items-center gap-1.5 border px-2 text-[12px] transition-colors ${on ? 'border-ink text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink'}`}
                  >
                    <span className="flex gap-[1px]" aria-hidden>
                      {Array.from({ length: 5 }, (_, k) => (
                        <span key={k} className={`h-2.5 w-[3px] ${k < v ? (on ? 'bg-accent' : 'bg-faint') : 'bg-line'}`} />
                      ))}
                    </span>
                    {m}
                  </button>
                )
              })}
            </div>
            <label htmlFor="add-diary" className="sr-only">
              Diary entry
            </label>
            <textarea
              id="add-diary"
              ref={area}
              value={entry?.text ?? ''}
              onChange={(e) => write({ text: e.target.value })}
              placeholder={prompt}
              className="mt-5 block w-full resize-none bg-transparent text-[15px] leading-[1.7] outline-none placeholder:text-faint"
            />
          </div>
          <p className="num border-t border-line px-6 py-2.5 text-[11px] text-faint sm:px-8">
            {words} {words === 1 ? 'word' : 'words'}
            {entry?.updatedAt && ` · saved ${new Date(entry.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}
          </p>
        </section>

        <aside aria-label="Past entries" className="border-t border-line lg:border-t-0">
          <div className="border-b border-line p-3">
            <input className="field w-full" placeholder="Search entries" aria-label="Search diary" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {past.length === 0 && <p className="px-5 py-5 text-[13px] text-faint">{q ? 'No entries match.' : 'Past entries will show up here.'}</p>}
          <ul className="max-h-[70vh] overflow-y-auto">
            {past.map((e) => {
              const d = parseDate(e.date)
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    id={`diary-${e.date}`}
                    onClick={() => setDate(e.date)}
                    className={`block w-full border-b border-line px-5 py-3 text-left transition-colors ${e.date === date ? 'bg-raised' : 'hover:bg-surface'}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="num text-[11px] text-muted">
                        {WEEKDAYS_SHORT[d.getDay()]} {shortDate(e.date)}
                        {e.date === today && ' · today'}
                      </span>
                      {e.mood && <span className="text-[11px] text-faint">{MOODS[e.mood - 1]}</span>}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[13px] leading-[1.5] text-ink/90">{e.text}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
    </div>
  )
}
