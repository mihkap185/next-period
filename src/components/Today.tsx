import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  addDays, blocksFor, clock, currentBlock, daysBetween, fromMinutes, greeting, isoDate, longDate, relativeDay,
  resolveDay, toMinutes, type BlockSpan, WEEKDAYS_SHORT, parseDate,
} from '../lib/dates'
import { eventsOn } from '../lib/events'
import { uid, usePlanner } from '../lib/store'
import { ago, useSync } from '../lib/sync'
import type { Block, ClassTag, RecurringEvent, State, Task } from '../lib/types'
import { Dot, Icon, Menu, useNow, useOnline, useToast } from './ui'

const BLOCK_NAMES: Record<Block, string> = { morning: 'Morning', school: 'In school', evening: 'Evening' }

/** Undated, due today, or pulled into today with "Do today". Overdue work goes to Missing instead. */
export function isOnToday(t: Task, today: string): boolean {
  if (t.done) return !!t.doneAt && isoDate(new Date(t.doneAt)) === today
  return !t.due || t.due === today || (!!t.plannedFor && t.plannedFor <= today)
}

export function isMissing(t: Task, today: string): boolean {
  return !t.done && !isOnToday(t, today) && (!!t.missing || (!!t.due && t.due < today))
}

const blockAt = (spans: BlockSpan[], min: number): Block => (min < spans[1].from ? 'morning' : min < spans[1].to ? 'school' : 'evening')

function sortTasks(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.done) return (a.doneAt ?? '').localeCompare(b.doneAt ?? '')
  const ad = a.due ?? '9999', bd = b.due ?? '9999'
  return ad === bd ? a.createdAt.localeCompare(b.createdAt) : ad.localeCompare(bd)
}

export function Today() {
  const [state, set] = usePlanner()
  const now = useNow()
  const today = isoDate(now)
  const minutes = now.getHours() * 60 + now.getMinutes()
  const day = resolveDay(today, state.schedule, state.overrides)
  const spans = blocksFor(day)
  const current = currentBlock(spans, minutes)

  const todays = useMemo(() => state.tasks.filter((t) => isOnToday(t, today)).sort(sortTasks), [state.tasks, today])
  const missing = useMemo(() => state.tasks.filter((t) => isMissing(t, today)).sort(sortTasks), [state.tasks, today])
  const upcoming = useMemo(
    () => state.tasks.filter((t) => !t.done && !isOnToday(t, today) && !isMissing(t, today)).sort(sortTasks),
    [state.tasks, today],
  )
  const events = useMemo(() => eventsOn(state.events, today), [state.events, today])
  const nextEvent = events.find((e) => toMinutes(e.end) > minutes)
  const left = todays.filter((t) => !t.done).length
  const name = state.profile.name.trim()

  const dayLine = day.school
    ? `School ${clock(day.start)}–${clock(day.end)}`
    : 'No school'

  return (
    <div className="flex flex-col">
      {/* Greeting */}
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-6 pt-8 pb-6 sm:px-8">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-faint">
            <span className="num">{longDate(today)}</span>
            <SyncLine />
          </p>
          <h1 className="mt-2 text-[30px] leading-[1.1] font-normal tracking-[-0.03em] sm:text-[34px]">
            {greeting(minutes)}
            {name ? `, ${name}` : ''}.
          </h1>
        </div>
        <dl className="flex items-stretch divide-x divide-line border border-line text-[12px]">
          <Stat label="Today" value={dayLine} note={day.label} />
          <Stat label="Left" value={left === 0 && todays.length > 0 ? 'All done' : `${left} ${left === 1 ? 'task' : 'tasks'}`} />
          {nextEvent ? (
            <Stat
              label={toMinutes(nextEvent.start) <= minutes ? 'Happening now' : 'Next up'}
              value={nextEvent.title}
              note={toMinutes(nextEvent.start) <= minutes ? `until ${clock(nextEvent.end)}` : clock(nextEvent.start)}
              noteTone="muted"
            />
          ) : (
            <Stat label="This week" value={`${upcoming.filter((t) => t.due && daysBetween(today, t.due) <= 7).length} due`} />
          )}
        </dl>
      </header>

      <Timeline spans={spans} minutes={minutes} current={current} tasks={todays} events={events} />

      {/* Three parts of the day */}
      <div className="grid border-y border-line md:grid-cols-3 md:divide-x md:divide-line">
        {spans.map((s) => (
          <Column
            key={s.block}
            span={s}
            isNow={s.block === current}
            tasks={todays.filter((t) => t.block === s.block)}
            events={events.filter((e) => blockAt(spans, toMinutes(e.start)) === s.block)}
            minutes={minutes}
            today={today}
            state={state}
            set={set}
          />
        ))}
      </div>

      {missing.length > 0 && <Missing tasks={missing} today={today} state={state} set={set} />}

      <Upcoming tasks={upcoming} today={today} state={state} set={set} />
    </div>
  )
}

function Stat({ label, value, note, noteTone = 'accent' }: { label: string; value: string; note?: string; noteTone?: 'accent' | 'muted' }) {
  return (
    <div className="flex min-w-0 max-w-[220px] flex-col justify-center gap-0.5 px-3.5 py-2">
      <dt className="label !text-[10px]">{label}</dt>
      <dd className="truncate text-[13px] font-medium">
        {value}
        {note && <span className={`font-normal ${noteTone === 'accent' ? 'text-accent-text' : 'text-muted'}`}> · {note}</span>}
      </dd>
    </div>
  )
}

/** "Canvas · synced 4 min ago · Sync now", only inside the app and only once Canvas is connected. */
function SyncLine() {
  const api = useSync()
  const [state] = usePlanner()
  const toast = useToast()
  const online = useOnline()
  useNow()
  const c = state.canvas
  if (!api || !c) return null
  if (!online)
    return (
      <span className="flex items-center gap-2">
        <span aria-hidden className="text-line-strong">/</span>
        <span>Offline · Canvas syncs when you’re back</span>
      </span>
    )
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="text-line-strong">/</span>
      {c.lastError && !api.syncing ? (
        <span className="text-danger" title={c.lastError}>Canvas sync failed</span>
      ) : (
        <span>{api.syncing ? 'Syncing Canvas…' : c.lastSync ? `Canvas synced ${ago(c.lastSync)}` : 'Canvas'}</span>
      )}
      <button
        type="button"
        disabled={api.syncing}
        onClick={async () => {
          const r = await api.sync()
          if (r) toast(r.added || r.updated ? `Canvas: ${r.added} new, ${r.updated} updated` : 'Canvas: already up to date')
          else toast('Canvas sync failed. Details are in Customize.')
        }}
        className="text-muted underline decoration-line-strong underline-offset-[3px] transition-colors hover:text-ink hover:decoration-muted disabled:opacity-50"
      >
        Sync now
      </button>
    </span>
  )
}

// ---------- Timeline: the day as a row of 15-minute squares ----------

function Timeline({ spans, minutes, current, tasks, events }: { spans: BlockSpan[]; minutes: number; current: Block; tasks: Task[]; events: RecurringEvent[] }) {
  const first = spans[0].from
  const last = spans[2].to
  const step = useWide() ? 15 : 60
  return (
    <section aria-label="Your day" className="border-t border-line px-6 py-5 sm:px-8">
      <div
        className="grid grid-cols-3 gap-3 sm:flex sm:gap-[5px]"
        role="img"
        aria-label={`It is ${clock(fromMinutes(minutes), true)}, ${BLOCK_NAMES[current].toLowerCase()}`}
      >
        {spans.map((s) => {
          const n = tasks.filter((t) => t.block === s.block && !t.done).length
          const range =
            s.block === 'morning' ? `until ${clock(fromMinutes(s.to))}` : s.block === 'evening' ? `after ${clock(fromMinutes(s.from))}` : `${clock(fromMinutes(s.from))}–${clock(fromMinutes(s.to))}`
          const cells = Math.max(1, Math.round((s.to - s.from) / step))
          return (
            <div key={s.block} className="flex min-w-0 flex-col sm:min-w-[132px]" style={{ flex: `${s.to - s.from} 1 0` }}>
              <div className="flex items-center gap-2">
                <span className={`truncate text-[13px] ${s.block === current ? 'font-medium text-ink' : 'text-muted'}`}>{s.label}</span>
                {s.block === current && (
                  <span className="bg-accent px-1.5 py-px font-mono text-[10px] font-medium tracking-[0.04em] text-accent-ink uppercase">Now</span>
                )}
              </div>
              <div className="num mt-0.5 text-[11px] leading-[1.45] text-faint">
                {range}
                <span className="hidden sm:inline"> · </span>
                <br className="sm:hidden" />
                {n} left
              </div>
              {/* one square per 15 minutes (per hour on phones) */}
              <div className="mt-3 flex gap-[2px]" aria-hidden>
                {Array.from({ length: cells }, (_, i) => {
                  const start = s.from + i * step
                  const isNow = minutes >= start && minutes < start + step
                  const past = start + step <= minutes
                  const busy = events.some((e) => toMinutes(e.start) < start + step && toMinutes(e.end) > start)
                  return (
                    <span
                      key={i}
                      className={`h-3 flex-1 ${isNow ? 'bg-accent' : busy ? (past ? 'bg-faint/60' : 'bg-faint') : past ? 'bg-line-strong' : 'bg-line'}`}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="num mt-1.5 flex justify-between text-[10px] text-faint">
        <span>{clock(fromMinutes(first))}</span>
        <span>{clock(fromMinutes(last), true)}</span>
      </div>
    </section>
  )
}

function useWide(): boolean {
  const q = '(min-width: 640px)'
  const [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

// ---------- Column ----------

type Setter = ReturnType<typeof usePlanner>[1]

function Column({ span, isNow, tasks, events, minutes, today, state, set }: {
  span: BlockSpan
  isNow: boolean
  tasks: Task[]
  events: RecurringEvent[]
  minutes: number
  today: string
  state: State
  set: Setter
}) {
  const left = tasks.filter((t) => !t.done).length
  return (
    <section aria-label={span.label} className={`relative flex flex-col md:min-h-[260px] border-t border-line md:order-none md:border-t-0 ${isNow ? 'order-first border-t-0 bg-surface' : ''}`}>
      {isNow && <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-accent" />}
      <div className="flex items-baseline justify-between px-5 pt-4 pb-2 sm:px-6">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">{span.label}</h2>
        <span className="num text-[11px] text-faint">{left === 0 ? (tasks.length ? 'done' : '') : `${left} left`}</span>
      </div>
      {events.length > 0 && (
        <ul aria-label={`Events, ${span.label.toLowerCase()}`} className="flex flex-col">
          {events.map((e) => (
            <EventRow key={e.id} event={e} minutes={minutes} today={today} set={set} />
          ))}
        </ul>
      )}
      <ul className="flex flex-col">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} today={today} classes={state.classes} set={set} />
        ))}
      </ul>
      {tasks.length === 0 && events.length === 0 && <p className="px-5 py-2 text-[13px] text-faint sm:px-6">Nothing here yet.</p>}
      <div className="mt-auto">
        <AddTask block={span.block} classes={state.classes} today={today} set={set} />
      </div>
    </section>
  )
}

// ---------- Event row ----------

function EventRow({ event, minutes, today, set }: { event: RecurringEvent; minutes: number; today: string; set: Setter }) {
  const toast = useToast()
  const inApp = useSync() !== null
  const start = toMinutes(event.start)
  const end = toMinutes(event.end)
  const now = minutes >= start && minutes < end
  const over = minutes >= end
  const skip = (add: boolean) =>
    set((s) => ({
      ...s,
      events: s.events.map((e) =>
        e.id === event.id ? { ...e, skips: add ? [...e.skips, today] : e.skips.filter((d) => d !== today) } : e,
      ),
    }))
  return (
    <li className="group flex items-start gap-3 px-5 sm:px-6" style={{ paddingTop: 'var(--row-y)', paddingBottom: 'var(--row-y)' }}>
      <span aria-hidden className="mt-[2px] flex h-4 w-4 shrink-0 justify-center">
        <span className={`h-full w-[3px] ${over ? 'opacity-40' : ''}`} style={{ background: event.color }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-[13.5px] leading-[20px] break-words ${over ? 'text-faint' : 'text-ink'}`}>{event.title}</p>
        <p className="mt-1 flex items-center gap-2 text-[11.5px] text-faint">
          <span className="num">
            {clock(event.start)}–{clock(event.end, true)}
          </span>
          {now && <span className="text-accent-text">happening now</span>}
        </p>
      </div>
      <div className="shrink-0 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        <Menu
          label={`Options for ${event.title}`}
          items={[
            {
              label: 'Skip today',
              onSelect: () => {
                skip(true)
                toast(`Skipped ${event.title} today`, { label: 'Undo', run: () => skip(false) })
              },
            },
            ...(inApp ? [{ label: 'Edit repeating events', onSelect: () => window.dispatchEvent(new CustomEvent('np:navigate', { detail: ['customize', 's-events'] })) }] : []),
          ]}
        />
      </div>
    </li>
  )
}

// ---------- Task row ----------

export function TaskRow({ task, today, classes, set, showBlock = false, pullToToday = false, hideDue = false }: {
  task: Task
  today: string
  classes: ClassTag[]
  set: Setter
  showBlock?: boolean
  pullToToday?: boolean
  hideDue?: boolean
}) {
  const showDue = !!task.due && !hideDue
  const [editing, setEditing] = useState(false)
  const toast = useToast()
  const cls = classes.find((c) => c.id === task.classId)
  const late = !task.done && task.due && task.due < today ? daysBetween(task.due, today) : 0

  const update = (patch: Partial<Task>) =>
    set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, ...patch } : t)) }))

  const toggle = () => update(task.done ? { done: false, doneAt: undefined } : { done: true, doneAt: new Date().toISOString() })

  const remove = () => {
    // Canvas items are remembered as hidden so the next sync doesn't bring them back.
    const src = task.source?.id
    set((s) => ({
      ...s,
      tasks: s.tasks.filter((t) => t.id !== task.id),
      hiddenCanvas: src ? [...s.hiddenCanvas, src] : s.hiddenCanvas,
    }))
    toast(src ? 'Hidden from Canvas sync' : 'Task deleted', {
      label: 'Undo',
      run: () => set((s) => ({ ...s, tasks: [...s.tasks, task], hiddenCanvas: s.hiddenCanvas.filter((h) => h !== src) })),
    })
  }
  const dueClock = task.dueTime ? clock(task.dueTime, true) : ''

  const blocks: Block[] = ['morning', 'school', 'evening']

  return (
    <li id={`task-${task.id}`} className="group relative flex items-start gap-3 px-5 hover:bg-raised/60 sm:px-6" style={{ paddingTop: 'var(--row-y)', paddingBottom: 'var(--row-y)' }}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Mark “${task.title}” not done` : `Mark “${task.title}” done`}
        onClick={toggle}
        className={`mt-[2px] grid size-[16px] shrink-0 place-items-center border transition-colors ${task.done ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong hover:border-muted'}`}
      >
        {task.done && <Icon name="check" size={12} />}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            defaultValue={task.title}
            aria-label="Task title"
            className="-my-px w-full border-b border-accent bg-transparent text-[13.5px] leading-[20px] outline-none"
            onBlur={(e) => {
              const v = e.currentTarget.value.trim()
              if (v && v !== task.title) update({ title: v, titleEdited: !!task.source })
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') setEditing(false)
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Click to edit"
            className={`block w-full text-left text-[13.5px] leading-[20px] break-words ${task.done ? 'text-faint line-through decoration-faint/70' : 'text-ink'}`}
          >
            {task.title}
          </button>
        )}
        {(cls || showDue || showBlock || task.source || (hideDue && dueClock)) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-faint">
            {cls && (
              <span className="flex items-center gap-1.5 text-muted">
                <Dot color={cls.color} size={6} />
                {cls.name}
              </span>
            )}
            {showDue && task.due && (
              <span className={`num ${late ? 'text-danger' : task.due === today && !task.done ? 'text-accent-text' : ''}`}>
                {late ? `${late} ${late === 1 ? 'day' : 'days'} late` : `due ${relativeDay(task.due, today)}${dueClock ? ` ${dueClock}` : ''}`}
              </span>
            )}
            {hideDue && dueClock && <span className="num">{dueClock}</span>}
            {task.missing && !task.done && !late && <span className="text-danger">missing</span>}
            {task.source &&
              (task.source.url ? (
                <a
                  href={task.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-faint underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink"
                >
                  Canvas
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <span>Canvas</span>
              ))}
            {showBlock && <span>{BLOCK_NAMES[task.block]}</span>}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        {pullToToday && (
          <button type="button" onClick={() => update({ plannedFor: today })} className="btn btn-quiet h-7 text-[12px]">
            Do today
          </button>
        )}
        <Menu
          label={`Options for “${task.title}”`}
          items={[
            { label: 'Edit title', onSelect: () => setEditing(true) },
            ...blocks
              .filter((b) => b !== task.block)
              .map((b) => ({ label: `Move to ${BLOCK_NAMES[b].toLowerCase()}`, onSelect: () => update({ block: b }) })),
            ...(task.plannedFor && task.due && task.due > today && !task.done
              ? [{ label: 'Not today', onSelect: () => update({ plannedFor: undefined }) }]
              : []),
            ...(task.due && !task.source ? [{ label: 'Remove due date', onSelect: () => update({ due: undefined, dueTime: undefined }) }] : []),
            'sep' as const,
            { label: 'Delete', danger: true, onSelect: remove },
          ]}
        />
      </div>
    </li>
  )
}

// ---------- Add a task ----------

function AddTask({ block, classes, today, set }: { block: Block; classes: ClassTag[]; today: string; set: Setter }) {
  const [title, setTitle] = useState('')
  const [classId, setClassId] = useState<string | undefined>()
  const [due, setDue] = useState('')
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLFormElement>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    set((s) => ({
      ...s,
      tasks: [
        ...s.tasks,
        {
          id: uid(),
          title: t,
          block,
          classId,
          due: due || undefined,
          plannedFor: due && due > today ? today : undefined,
          done: false,
          createdAt: new Date().toISOString(),
        },
      ],
    }))
    setTitle('')
    input.current?.focus()
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setTitle('')
      setOpen(false)
      input.current?.blur()
    }
  }

  const quick: { label: string; value: string }[] = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
  ]

  return (
    <form
      ref={wrap}
      onSubmit={submit}
      onKeyDown={onKey}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node) && !title) setOpen(false)
      }}
      className={`border-t border-line ${open ? 'bg-bg' : ''}`}
    >
      <label className="flex items-center gap-3 px-5 py-3 sm:px-6">
        <Icon name="plus" size={14} className={open ? 'text-accent-text' : 'text-faint'} />
        <span className="sr-only">Add a task to {BLOCK_NAMES[block].toLowerCase()}</span>
        <input
          ref={input}
          id={`add-task-${block}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-faint"
        />
        {title && (
          <kbd className="hidden font-mono text-[10px] text-faint sm:block">↵</kbd>
        )}
      </label>
      {open && (
        <div className="flex flex-col gap-2.5 px-5 pb-3.5 sm:px-6">
          {classes.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Class">
              {classes.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={classId === c.id}
                  onClick={() => setClassId(classId === c.id ? undefined : c.id)}
                  className={`flex h-6 items-center gap-1.5 border px-2 text-[11.5px] transition-colors ${classId === c.id ? 'border-ink text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink'}`}
                >
                  <Dot color={c.color} size={6} />
                  {c.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="label mr-1 !text-[10px]">Due</span>
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setDue(due === q.value ? '' : q.value)}
                className={`h-6 border px-2 transition-colors ${due === q.value ? 'border-ink text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink'}`}
              >
                {q.label}
              </button>
            ))}
            <input
              type="date"
              aria-label="Due date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className={`num h-6 border bg-transparent px-1.5 text-[11px] outline-none focus:border-accent ${due && !quick.some((q) => q.value === due) ? 'border-ink text-ink' : 'border-line text-muted'}`}
            />
          </div>
        </div>
      )}
    </form>
  )
}

// ---------- Missing ----------

function Missing({ tasks, today, state, set }: { tasks: Task[]; today: string; state: State; set: Setter }) {
  return (
    <section aria-label="Missing" className="border-b border-line">
      <div className="flex items-baseline justify-between px-5 pt-5 pb-2 sm:px-6">
        <h2 className="flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em]">
          Missing
          <span className="num bg-danger/15 px-1.5 py-px text-[11px] font-normal text-danger">{tasks.length}</span>
        </h2>
        <span className="hidden text-[11.5px] text-faint sm:block">Past due and not done. “Do today” moves one up.</span>
      </div>
      <ul className="grid pb-2 md:grid-cols-2">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} today={today} classes={state.classes} set={set} pullToToday />
        ))}
      </ul>
    </section>
  )
}

// ---------- Coming up ----------

function Upcoming({ tasks, today, state, set }: { tasks: Task[]; today: string; state: State; set: Setter }) {
  const week = tasks.filter((t) => t.due && daysBetween(today, t.due) <= 7)
  const later = tasks.filter((t) => !week.includes(t))
  return (
    <div className="grid md:grid-cols-2 md:divide-x md:divide-line">
      <DueList title="This week" empty="Nothing due in the next seven days." tasks={week} today={today} state={state} set={set} />
      <DueList title="Coming up" empty="Nothing further out yet." tasks={later} today={today} state={state} set={set} />
    </div>
  )
}

function DueList({ title, empty, tasks, today, state, set }: { title: string; empty: string; tasks: Task[]; today: string; state: State; set: Setter }) {
  // Group by due date so each day reads as one ruled entry.
  const groups = useMemo(() => {
    const m = new Map<string, Task[]>()
    for (const t of tasks) m.set(t.due!, [...(m.get(t.due!) ?? []), t])
    return [...m.entries()]
  }, [tasks])

  return (
    <section aria-label={title} className="border-b border-line pb-2 md:border-b-0">
      <div className="flex items-baseline justify-between px-5 pt-5 pb-2 sm:px-6">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2>
        <span className="num text-[11px] text-faint">{tasks.length || ''}</span>
      </div>
      {groups.length === 0 && <p className="px-5 pb-4 text-[13px] text-faint sm:px-6">{empty}</p>}
      {groups.map(([date, ts]) => {
        const d = parseDate(date)
        const r = relativeDay(date, today)
        const resolved = resolveDay(date, state.schedule, state.overrides)
        return (
          <div key={date} className="border-t border-line first-of-type:border-t-0">
            <div className="flex items-center gap-2 px-5 pt-3 sm:px-6">
              <span className="num text-[11px] text-muted">
                {WEEKDAYS_SHORT[d.getDay()]} {d.getMonth() + 1}/{d.getDate()}
              </span>
              {r !== WEEKDAYS_SHORT[d.getDay()] && !/^[A-Z][a-z]{2} \d/.test(r) && <span className="text-[11px] text-faint">· {r}</span>}
              {resolved.label && <span className="text-[11px] text-accent-text">· {resolved.label}</span>}
            </div>
            <ul>
              {ts.map((t) => (
                <TaskRow key={t.id} task={t} today={today} classes={state.classes} set={set} pullToToday hideDue showBlock />
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
