import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { blocksFor, currentBlock, isoDate, resolveDay, shortDate } from '../lib/dates'
import { usePlanner } from '../lib/store'
import { Dot, Icon } from '../components/ui'
import { navigate, ROUTES, TITLES, type Route } from './router'

interface Result {
  id: string
  group: string
  label: string
  hint?: string
  color?: string
  run: () => void
}

type Mode = 'search' | 'create'
const Ctx = createContext<(mode?: Mode) => void>(() => {})
export const useOpenPalette = () => useContext(Ctx)

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

export function PaletteHost({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode | null>(null)
  const open = useCallback((m: Mode = 'search') => setMode(m), [])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMode((m) => (m ? null : 'search'))
      } else if (e.key === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && !document.querySelector('[role=dialog]')) {
        e.preventDefault()
        setMode('create')
      }
    }
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [])

  return (
    <Ctx.Provider value={open}>
      {children}
      {mode && <Palette mode={mode} onClose={() => setMode(null)} />}
    </Ctx.Provider>
  )
}

function matches(hay: string, words: string[]) {
  const h = hay.toLowerCase()
  return words.every((w) => h.includes(w))
}

function Palette({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const [state] = usePlanner()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const restore = useRef<HTMLElement | null>(document.activeElement as HTMLElement)

  useEffect(() => {
    input.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      restore.current?.focus?.()
    }
  }, [])

  const go = (r: Route, hash = '') => () => {
    onClose()
    // Let the dialog unmount (and focus return) before jumping, so focus lands on the target.
    window.setTimeout(() => navigate(r, hash), 0)
  }

  const results = useMemo<Result[]>(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const today = isoDate(new Date())
    const block = currentBlock(blocksFor(resolveDay(today, state.schedule, state.overrides)), new Date().getHours() * 60 + new Date().getMinutes())

    const create: Result[] = [
      { id: 'n-task', group: 'Create', label: 'New task', hint: 'Today', run: go('today', `add-task-${block}`) },
      { id: 'n-diary', group: 'Create', label: 'Write in diary', hint: 'Diary', run: go('diary', 'add-diary') },
      { id: 'n-idea', group: 'Create', label: 'New idea', hint: 'Ideas', run: go('ideas', 'add-ideas') },
      { id: 'n-opp', group: 'Create', label: 'New opportunity', hint: 'Opportunities', run: go('opportunities', 'add-opportunities') },
      { id: 'n-goal', group: 'Create', label: 'New goal', hint: 'Goals', run: go('goals', 'add-goals') },
      { id: 'n-hours', group: 'Create', label: 'Log activity hours', hint: 'Activity', run: go('activity', 'add-activity') },
      { id: 'n-grade', group: 'Create', label: 'Add a grade', hint: 'Grades', run: go('grades', 'add-grades') },
      { id: 'n-event', group: 'Create', label: 'New repeating event', hint: 'Customize', run: go('customize', 's-events') },
    ]
    const pages: Result[] = ROUTES.map((r) => ({ id: `p-${r}`, group: 'Go to', label: TITLES[r], run: go(r) }))

    if (!words.length) return mode === 'create' ? [...create, ...pages] : [...pages, ...create]

    const cls = (id?: string) => state.classes.find((c) => c.id === id)
    const found: Result[] = [
      ...pages.filter((p) => matches(p.label, words)),
      ...create.filter((c) => matches(`${c.label} ${c.hint}`, words)),
      ...state.tasks
        .filter((t) => matches(`${t.title} ${cls(t.classId)?.name ?? ''}`, words))
        .sort((a, b) => Number(a.done) - Number(b.done))
        .slice(0, 8)
        .map((t) => ({
          id: `t-${t.id}`,
          group: 'Tasks',
          label: t.title,
          hint: [cls(t.classId)?.name, t.done ? 'done' : t.due ? `due ${shortDate(t.due)}` : ''].filter(Boolean).join(' · '),
          color: cls(t.classId)?.color,
          run: go('today', `task-${t.id}`),
        })),
      ...state.classes.filter((c) => matches(c.name, words)).map((c) => ({ id: `c-${c.id}`, group: 'Classes', label: c.name, hint: 'Grades', color: c.color, run: go('grades', `grade-class-${c.id}`) })),
      ...state.events.filter((e) => matches(e.title, words)).map((e) => ({ id: `e-${e.id}`, group: 'Events', label: e.title, color: e.color, hint: 'Repeating', run: go('customize', 's-events') })),
      ...state.ideas.filter((i) => matches(`${i.title} ${i.note} ${i.tags.join(' ')}`, words)).slice(0, 6).map((i) => ({ id: `i-${i.id}`, group: 'Ideas', label: i.title, hint: i.status, run: go('ideas', `idea-${i.id}`) })),
      ...state.opportunities.filter((o) => matches(`${o.title} ${o.kind} ${o.org ?? ''}`, words)).slice(0, 6).map((o) => ({ id: `o-${o.id}`, group: 'Opportunities', label: o.title, hint: o.deadline ? `due ${shortDate(o.deadline)}` : o.kind, run: go('opportunities', `opp-${o.id}`) })),
      ...state.goals.filter((g) => matches(`${g.title} ${g.area ?? ''}`, words)).slice(0, 6).map((g) => ({ id: `g-${g.id}`, group: 'Goals', label: g.title, hint: g.done ? 'done' : g.area, run: go('goals', `goal-${g.id}`) })),
      ...state.colleges.filter((c) => matches(c.name, words)).slice(0, 6).map((c) => ({ id: `u-${c.id}`, group: 'Colleges', label: c.name, hint: c.status, run: go('goals', `college-${c.id}`) })),
      ...state.activities
        .filter((a) => matches(`${a.name} ${a.note ?? ''}`, words))
        .slice(-5)
        .reverse()
        .map((a) => ({ id: `a-${a.id}`, group: 'Activity', label: a.name, hint: `${a.hours}h · ${shortDate(a.date)}`, run: go('activity', `activity-${a.id}`) })),
      ...state.diary
        .filter((d) => matches(d.text, words))
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5)
        .map((d) => ({ id: `d-${d.id}`, group: 'Diary', label: d.text.replace(/\s+/g, ' ').slice(0, 80), hint: shortDate(d.date), run: go('diary', `diary-${d.date}`) })),
    ]
    return found
    // go() is stable enough for one open palette
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, state, mode])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(results.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      results[active]?.run()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Tab') {
      e.preventDefault() // keep focus in the dialog
    }
  }

  let lastGroup = ''
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={mode === 'create' ? 'Create' : 'Search'} className="w-full max-w-[600px] border border-line-strong bg-bg shadow-[0_24px_64px_-16px_rgb(0_0_0/0.7)]" onKeyDown={onKey}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Icon name={mode === 'create' ? 'plus' : 'search'} className="text-faint" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={mode === 'create' ? 'Create something…' : 'Search tasks, ideas, diary, or jump to a page'}
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `pal-${results[active].id}` : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <kbd className="font-mono text-[10.5px] text-faint">esc</kbd>
        </div>
        <ul ref={list} id="palette-list" role="listbox" className="max-h-[min(420px,60vh)] overflow-y-auto py-1.5">
          {results.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-faint">Nothing matches “{q}”.</li>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup
            lastGroup = r.group
            return (
              <li key={r.id} role="presentation">
                {head && <p className="label px-4 pt-2.5 pb-1 !text-[10px]">{r.group}</p>}
                <div
                  id={`pal-${r.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-i={i}
                  onMouseMove={() => i !== active && setActive(i)}
                  onClick={r.run}
                  className={`mx-1.5 flex cursor-pointer items-center gap-3 px-2.5 py-2 text-[13.5px] ${i === active ? 'bg-raised text-ink' : 'text-muted'}`}
                >
                  {r.color ? <Dot color={r.color} size={6} /> : <span className="w-1.5" />}
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  {r.hint && <span className="shrink-0 text-[11.5px] text-faint">{r.hint}</span>}
                  {i === active && <kbd className="font-mono text-[10.5px] text-faint">↵</kbd>}
                </div>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[11px] text-faint">
          <span>
            <kbd className="font-mono">↑↓</kbd> move
          </span>
          <span>
            <kbd className="font-mono">↵</kbd> open
          </span>
          <span className="ml-auto">
            <kbd className="font-mono">⌘K</kbd> search · <kbd className="font-mono">C</kbd> create
          </span>
        </div>
      </div>
    </div>
  )
}
