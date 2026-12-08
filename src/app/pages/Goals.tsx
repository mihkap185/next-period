import { useState, type FormEvent } from 'react'
import { isoDate } from '../../lib/dates'
import { uid, usePlanner } from '../../lib/store'
import type { College, CollegeStatus, Goal } from '../../lib/types'
import { Icon, Menu, useNow, useToast } from '../../components/ui'
import { Deadline, Empty, InlineSelect, PageHeader, Squares, useJumpTarget } from '../kit'

export const COLLEGE_STATUSES: { id: CollegeStatus; label: string }[] = [
  { id: 'researching', label: 'Researching' },
  { id: 'applying', label: 'Applying' },
  { id: 'applied', label: 'Applied' },
  { id: 'admitted', label: 'Admitted' },
  { id: 'waitlisted', label: 'Waitlisted' },
  { id: 'denied', label: 'Not admitted' },
]
const ROUNDS = ['', 'Early decision', 'Early action', 'Regular', 'Rolling']

export function Goals() {
  const [state] = usePlanner()
  useJumpTarget()
  const done = state.goals.filter((g) => g.done).length
  return (
    <div>
      <PageHeader eyebrow="Long term" title="Goals" desc="Bigger things than a to-do: this semester, this year, and the college list." />
      <div className="grid border-t border-line xl:grid-cols-2 xl:divide-x xl:divide-line">
        <GoalList />
        <Colleges />
      </div>
      <p className="sr-only">
        {done} of {state.goals.length} goals done
      </p>
    </div>
  )
}

function GoalList() {
  const [state, set] = usePlanner()
  const toast = useToast()
  const today = isoDate(useNow())
  const [title, setTitle] = useState('')
  const [area, setArea] = useState('')
  const [due, setDue] = useState('')

  const areas = [...new Set(state.goals.map((g) => g.area).filter(Boolean) as string[])].sort()
  const done = state.goals.filter((g) => g.done).length

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    set((s) => ({ ...s, goals: [...s.goals, { id: uid(), title: title.trim(), area: area.trim() || undefined, due: due || undefined, done: false, createdAt: new Date().toISOString() }] }))
    setTitle('')
    setDue('')
  }
  const update = (id: string, patch: Partial<Goal>) => set((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }))
  const remove = (g: Goal) => {
    set((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))
    toast('Goal deleted', { label: 'Undo', run: () => set((s) => ({ ...s, goals: [...s.goals, g] })) })
  }

  // Group by area; goals without one go last.
  const groups = [...areas, ''].map((a) => [a, state.goals.filter((g) => (g.area ?? '') === a).sort((x, y) => Number(x.done) - Number(y.done) || (x.due ?? '9').localeCompare(y.due ?? '9'))] as const).filter(([, gs]) => gs.length)

  return (
    <section aria-labelledby="goals-h" className="border-b border-line xl:border-b-0">
      <div className="px-6 pt-5 pb-4 sm:px-8">
        <div className="flex items-baseline justify-between">
          <h2 id="goals-h" className="text-[15px] font-medium tracking-[-0.01em]">
            Goals
          </h2>
          <span className="num text-[11px] text-faint">
            {done}/{state.goals.length} done
          </span>
        </div>
        {state.goals.length > 0 && (
          <div className="mt-3">
            <Squares value={done} total={state.goals.length} cells={32} />
          </div>
        )}
      </div>
      <form onSubmit={add} className="flex flex-wrap items-end gap-2 border-y border-line bg-surface px-6 py-3 sm:px-8">
        <label className="flex min-w-[180px] flex-[2] flex-col gap-1">
          <span className="sr-only">New goal</span>
          <input id="add-goals" className="field" value={title} maxLength={100} placeholder="Add a goal" onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="sr-only">Area</span>
          <input className="field w-[120px]" list="goal-areas" value={area} maxLength={24} placeholder="Area" onChange={(e) => setArea(e.target.value)} />
          <datalist id="goal-areas">
            {['School', 'Health', 'Skills', 'College', 'Money', ...areas].filter((v, i, a) => a.indexOf(v) === i).map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          <span className="sr-only">By</span>
          <input className="field num w-[146px]" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Target date" />
        </label>
        <button type="submit" className="btn btn-ghost" disabled={!title.trim()}>
          <Icon name="plus" size={14} />
          Add
        </button>
      </form>
      {groups.length === 0 && <Empty>No goals yet. Give each one an area and a date to keep it honest.</Empty>}
      {groups.map(([a, gs]) => (
        <div key={a || 'none'}>
          <p className="label px-6 pt-4 pb-1.5 sm:px-8">{a || 'Other'}</p>
          <ul>
            {gs.map((g) => (
              <li key={g.id} id={`goal-${g.id}`} className="group flex items-center gap-3 border-b border-line px-6 py-2.5 sm:px-8">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={g.done}
                  aria-label={g.done ? `Mark “${g.title}” not done` : `Mark “${g.title}” done`}
                  onClick={() => update(g.id, g.done ? { done: false, doneAt: undefined } : { done: true, doneAt: new Date().toISOString() })}
                  className={`grid size-[16px] shrink-0 place-items-center border transition-colors ${g.done ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong hover:border-muted'}`}
                >
                  {g.done && <Icon name="check" size={12} />}
                </button>
                <span className={`min-w-0 flex-1 text-[13.5px] ${g.done ? 'text-faint line-through decoration-faint/70' : ''}`}>{g.title}</span>
                {g.due && <Deadline date={g.due} today={today} done={g.done} />}
                <Menu
                  label={`Options for ${g.title}`}
                  items={[
                    ...(g.due ? [{ label: 'Remove date', onSelect: () => update(g.id, { due: undefined }) }] : []),
                    ...(g.area ? [{ label: 'Remove area', onSelect: () => update(g.id, { area: undefined }) }] : []),
                    { label: 'Delete', danger: true, onSelect: () => remove(g) },
                  ]}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

function Colleges() {
  const [state, set] = usePlanner()
  const toast = useToast()
  const today = isoDate(useNow())
  const [name, setName] = useState('')
  const [round, setRound] = useState('')
  const [deadline, setDeadline] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    set((s) => ({ ...s, colleges: [...s.colleges, { id: uid(), name: name.trim(), round: round || undefined, deadline: deadline || undefined, status: 'researching' }] }))
    setName('')
    setDeadline('')
  }
  const update = (id: string, patch: Partial<College>) => set((s) => ({ ...s, colleges: s.colleges.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
  const remove = (c: College) => {
    set((s) => ({ ...s, colleges: s.colleges.filter((x) => x.id !== c.id) }))
    toast(`Removed ${c.name}`, { label: 'Undo', run: () => set((s) => ({ ...s, colleges: [...s.colleges, c] })) })
  }
  const rows = [...state.colleges].sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9') || a.name.localeCompare(b.name))
  const applied = state.colleges.filter((c) => ['applied', 'admitted', 'waitlisted', 'denied'].includes(c.status)).length

  return (
    <section aria-labelledby="colleges-h">
      <div className="px-6 pt-5 pb-4 sm:px-8">
        <div className="flex items-baseline justify-between">
          <h2 id="colleges-h" className="text-[15px] font-medium tracking-[-0.01em]">
            College list
          </h2>
          <span className="num text-[11px] text-faint">
            {applied}/{state.colleges.length} applied
          </span>
        </div>
        {state.colleges.length > 0 && (
          <div className="mt-3">
            <Squares value={applied} total={state.colleges.length} cells={32} tone="ink" />
          </div>
        )}
      </div>
      <form onSubmit={add} className="flex flex-wrap items-end gap-2 border-y border-line bg-surface px-6 py-3 sm:px-8">
        <label className="flex min-w-[160px] flex-[2] flex-col">
          <span className="sr-only">College</span>
          <input id="add-colleges" className="field" value={name} maxLength={80} placeholder="Add a college" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="flex flex-col">
          <span className="sr-only">Round</span>
          <select className="field w-[140px]" value={round} onChange={(e) => setRound(e.target.value)} aria-label="Round">
            {ROUNDS.map((r) => (
              <option key={r} value={r}>
                {r || 'Round'}
              </option>
            ))}
          </select>
        </label>
        <input className="field num w-[146px]" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label="Application deadline" />
        <button type="submit" className="btn btn-ghost" disabled={!name.trim()}>
          <Icon name="plus" size={14} />
          Add
        </button>
      </form>
      {rows.length === 0 ? (
        <Empty>Add schools as you research them. Status and deadline live on each row.</Empty>
      ) : (
        <ul>
          {rows.map((c) => (
            <li key={c.id} id={`college-${c.id}`} className="group flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-6 py-2 sm:px-8">
              <span className={`min-w-0 flex-1 text-[13.5px] ${c.status === 'denied' ? 'text-faint' : ''}`}>
                {c.name}
                {c.round && <span className="ml-2 text-[11.5px] text-faint">{c.round}</span>}
              </span>
              {c.deadline && <Deadline date={c.deadline} today={today} done={!['researching', 'applying'].includes(c.status)} />}
              <InlineSelect label={`Status for ${c.name}`} value={c.status} options={COLLEGE_STATUSES} onChange={(v) => update(c.id, { status: v })} />
              <button
                type="button"
                aria-label={`Remove ${c.name}`}
                onClick={() => remove(c)}
                className="grid size-7 place-items-center text-faint opacity-100 hover:bg-raised hover:text-ink md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
              >
                <Icon name="x" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
