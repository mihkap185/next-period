import { useMemo, useState } from 'react'
import { addDays, isoDate, parseDate, shortDate, WEEKDAYS_SHORT } from '../../lib/dates'
import { usePlanner } from '../../lib/store'
import { useNow } from '../../components/ui'
import { Link } from '../router'
import { PageHeader, Tag } from '../kit'

export function Profile() {
  const [state, set] = usePlanner()
  const today = isoDate(useNow())
  const [interest, setInterest] = useState('')
  const p = state.profile
  const setP = (patch: Partial<typeof p>) => set((s) => ({ ...s, profile: { ...s.profile, ...patch } }))

  // Tasks finished per day over the last 12 weeks, as a grid of squares.
  const weeks = 12
  const grid = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of state.tasks) if (t.done && t.doneAt) counts.set(isoDate(new Date(t.doneAt)), (counts.get(isoDate(new Date(t.doneAt))) ?? 0) + 1)
    // Columns are Monday-to-Sunday weeks; the last column is this week.
    const monday = addDays(today, -((parseDate(today).getDay() + 6) % 7))
    const start = addDays(monday, -(weeks - 1) * 7)
    const days: { date: string; n: number }[] = []
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i)
      days.push({ date: d, n: d > today ? -1 : counts.get(d) ?? 0 })
    }
    return days
  }, [state.tasks, today])

  const weekAgo = addDays(today, -6)
  const doneWeek = state.tasks.filter((t) => t.done && t.doneAt && isoDate(new Date(t.doneAt)) >= weekAgo).length
  const hours = state.activities.reduce((n, a) => n + a.hours, 0)
  const stats: [string, string | number, string][] = [
    ['Tasks done, last 7 days', doneWeek, 'today'],
    ['Open tasks', state.tasks.filter((t) => !t.done).length, 'today'],
    ['Activity hours', Number.isInteger(hours) ? hours : hours.toFixed(1), 'activity'],
    ['Diary entries', state.diary.filter((d) => d.text.trim()).length, 'diary'],
    ['Open opportunities', state.opportunities.filter((o) => o.status === 'interested' || o.status === 'applying').length, 'opportunities'],
    ['Goals done', `${state.goals.filter((g) => g.done).length}/${state.goals.length}`, 'goals'],
  ]

  return (
    <div>
      <PageHeader eyebrow="You" title={p.name.trim() || 'Profile'} desc={[p.year, p.school].filter(Boolean).join(' · ') || 'Stays in this browser; nothing here is shared.'} />

      <section aria-label="Overview" className="grid grid-cols-2 border-t border-line md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([k, v, to]) => (
          <Link key={k} to={to as never} className="flex flex-col gap-1 border-r border-b border-line px-6 py-5 transition-colors hover:bg-surface sm:px-8">
            <span className="num text-[26px] leading-none tracking-[-0.02em]">{v}</span>
            <span className="text-[12px] text-muted">{k}</span>
          </Link>
        ))}
      </section>

      <section aria-labelledby="streak-h" className="border-b border-line px-6 py-6 sm:px-8">
        <div className="flex items-baseline justify-between">
          <h2 id="streak-h" className="text-[15px] font-medium tracking-[-0.01em]">
            Last 12 weeks
          </h2>
          <span className="text-[11.5px] text-faint">Tasks finished each day</span>
        </div>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
          <div className="num grid grid-rows-7 gap-[3px] pt-[1px] text-[9.5px] leading-[14px] text-faint" aria-hidden>
            {[1, 2, 3, 4, 5, 6, 0].map((d, i) => (
              <span key={d}>{i % 2 === 0 ? WEEKDAYS_SHORT[d] : ''}</span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`${doneWeek} tasks finished in the last 7 days`}>
            {grid.map((c) => (
              <span
                key={c.date}
                title={c.n >= 0 ? `${shortDate(c.date)}: ${c.n} done` : undefined}
                className={`size-[14px] ${c.n < 0 ? 'bg-transparent' : c.n === 0 ? 'bg-line' : c.n === 1 ? 'bg-accent/40' : c.n <= 3 ? 'bg-accent/70' : 'bg-accent'} ${c.date === today ? 'outline outline-1 outline-offset-1 outline-ink/40' : ''}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="about-h" className="grid gap-5 px-6 py-8 sm:px-8 lg:grid-cols-[260px_1fr] lg:gap-12">
        <div>
          <h2 id="about-h" className="text-[15px] font-medium tracking-[-0.01em]">
            About you
          </h2>
          <p className="mt-1.5 text-[13px] leading-[1.55] text-muted">Shown here and in the greeting. Kept in this browser only.</p>
        </div>
        <div className="grid max-w-[640px] gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="label">First name</span>
            <input className="field" value={p.name} maxLength={40} autoComplete="given-name" placeholder="Alex" onChange={(e) => setP({ name: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Class of</span>
            <input className="field" value={p.year ?? ''} maxLength={20} placeholder="Class of 2028" onChange={(e) => setP({ year: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="label">School</span>
            <input className="field" value={p.school ?? ''} maxLength={60} placeholder="Optional" onChange={(e) => setP({ school: e.target.value })} />
          </label>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="label">Interests</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {p.interests.map((t) => (
                <Tag key={t} onRemove={() => setP({ interests: p.interests.filter((x) => x !== t) })}>
                  {t}
                </Tag>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const v = interest.trim()
                  if (v && !p.interests.includes(v)) setP({ interests: [...p.interests, v] })
                  setInterest('')
                }}
              >
                <input
                  aria-label="Add interest"
                  value={interest}
                  maxLength={30}
                  onChange={(e) => setInterest(e.target.value)}
                  placeholder="+ add"
                  className="h-[22px] w-24 border border-dashed border-line bg-transparent px-1.5 text-[11.5px] outline-none focus:border-accent"
                />
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
