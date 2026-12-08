import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clock, isoDate, shortDate, toMinutes, WEEKDAYS, WEEKDAYS_SHORT, parseDate } from '../lib/dates'
import { demoState } from '../lib/demo'
import { CLASS_COLORS, defaultState, normalize, uid, usePlanner, useStoreApi } from '../lib/store'
import { contrast, ensureFont, FONTS, isHex, PRESETS, themeColors, themeVars } from '../lib/themes'
import type { Appearance, DayHours, State, ThemeColors } from '../lib/types'
import { Dot, Icon, useToast } from '../components/ui'

export function Customize() {
  return (
    <div className="max-w-[1400px] 2xl:border-r 2xl:border-line">
      <header className="px-6 pt-8 pb-6 sm:px-8">
        <p className="num text-[12px] text-faint">Settings</p>
        <h1 className="mt-2 text-[30px] leading-[1.1] font-normal tracking-[-0.03em] sm:text-[34px]">Customize</h1>
        <p className="mt-2 max-w-[56ch] text-[14px] text-muted">Changes save as you make them, in this browser only.</p>
      </header>
      <Profile />
      <Schedule />
      <Exceptions />
      <Classes />
      <Theme />
      <Data />
    </div>
  )
}

function Section({ id, title, desc, children }: { id: string; title: string; desc: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-5 border-t border-line px-6 py-8 sm:px-8 lg:grid-cols-[260px_1fr] lg:gap-12">
      <div>
        <h2 id={id} className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2>
        <p className="mt-1.5 text-[13px] leading-[1.55] text-muted">{desc}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

// ---------- Profile ----------

function Profile() {
  const [state, set] = usePlanner()
  return (
    <Section id="s-profile" title="Your name" desc="Used in the greeting on Today. Leave it blank if you like.">
      <label className="flex max-w-sm flex-col gap-1.5">
        <span className="label">First name</span>
        <input
          className="field"
          value={state.profile.name}
          maxLength={40}
          autoComplete="given-name"
          placeholder="Alex"
          onChange={(e) => set((s) => ({ ...s, profile: { ...s.profile, name: e.target.value } }))}
        />
      </label>
    </Section>
  )
}

// ---------- Weekly hours ----------

const ORDER = [1, 2, 3, 4, 5, 6, 0]

function Schedule() {
  const [state, set] = usePlanner()
  const update = (i: number, patch: Partial<DayHours>) =>
    set((s) => {
      const schedule = [...s.schedule] as State['schedule']
      schedule[i] = { ...schedule[i], ...patch }
      return { ...s, schedule }
    })
  const copyMonday = () =>
    set((s) => {
      const schedule = [...s.schedule] as State['schedule']
      for (const i of [2, 3, 4, 5]) schedule[i] = { ...s.schedule[1] }
      return { ...s, schedule }
    })

  return (
    <Section id="s-hours" title="School hours" desc="When school starts and ends each day. Today splits into before, during and after these times.">
      <div className="border border-line">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-line bg-surface px-4 py-2 sm:grid-cols-[120px_90px_1fr]">
          <span className="label">Day</span>
          <span className="label hidden sm:block">School</span>
          <span className="label text-right sm:text-left">Hours</span>
        </div>
        {ORDER.map((i) => {
          const h = state.schedule[i]
          const bad = h.school && toMinutes(h.end) <= toMinutes(h.start)
          return (
            <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5 last:border-b-0 sm:grid-cols-[120px_90px_1fr]">
              <label className="flex items-center gap-3 text-[13.5px]">
                <Toggle checked={h.school} onChange={(v) => update(i, { school: v })} label={`School on ${WEEKDAYS[i]}`} className="sm:hidden" />
                {WEEKDAYS[i]}
              </label>
              <span className="hidden sm:block">
                <Toggle checked={h.school} onChange={(v) => update(i, { school: v })} label={`School on ${WEEKDAYS[i]}`} />
              </span>
              <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1">
                {h.school ? (
                  <>
                    <input type="time" aria-label={`${WEEKDAYS[i]} start`} className="field num w-[118px]" value={h.start} onChange={(e) => e.target.value && update(i, { start: e.target.value })} />
                    <span className="text-faint">–</span>
                    <input type="time" aria-label={`${WEEKDAYS[i]} end`} className={`field num w-[118px] ${bad ? '!border-danger' : ''}`} value={h.end} onChange={(e) => e.target.value && update(i, { end: e.target.value })} />
                    {bad && <span className="text-[12px] text-danger">Ends before it starts</span>}
                  </>
                ) : (
                  <span className="text-[13px] text-faint">No school</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <button type="button" onClick={copyMonday} className="btn btn-quiet mt-3 -ml-2">
        Copy Monday to Tuesday–Friday
      </button>
    </Section>
  )
}

function Toggle({ checked, onChange, label, className = '' }: { checked: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[18px] w-[32px] shrink-0 border transition-colors ${checked ? 'border-accent bg-accent' : 'border-line-strong bg-raised'} ${className}`}
    >
      <span className={`absolute top-[2px] size-[12px] transition-[left,background-color] ${checked ? 'left-[16px] bg-accent-ink' : 'left-[2px] bg-faint'}`} />
    </button>
  )
}

// ---------- Exceptions ----------

const SUGGESTIONS = ['Late start', 'Minimum day', 'Finals', 'Holiday', 'Teacher work day', 'Field trip']

function Exceptions() {
  const [state, set] = usePlanner()
  const today = isoDate(new Date())
  const [date, setDate] = useState('')
  const [school, setSchool] = useState(true)
  const [start, setStart] = useState('10:00')
  const [end, setEnd] = useState('15:00')
  const [label, setLabel] = useState('')
  const [err, setErr] = useState('')

  const upcoming = [...state.overrides].filter((o) => o.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const past = state.overrides.length - upcoming.length

  const add = () => {
    if (!date) return setErr('Pick a date.')
    if (school && toMinutes(end) <= toMinutes(start)) return setErr('End time is before the start time.')
    setErr('')
    set((s) => ({
      ...s,
      overrides: [...s.overrides.filter((o) => o.date !== date), { id: uid(), date, school, start, end, label: label.trim() }],
    }))
    setDate('')
    setLabel('')
  }

  return (
    <Section id="s-exceptions" title="Special days" desc="Late starts, finals, days off. These replace the weekly hours for one date.">
      {upcoming.length > 0 && (
        <ul className="mb-4 border border-line">
          {upcoming.map((o) => {
            const d = parseDate(o.date)
            return (
              <li key={o.id} className="flex items-center gap-4 border-b border-line px-4 py-2.5 text-[13.5px] last:border-b-0">
                <span className="num w-[86px] shrink-0 text-[12px] text-muted">
                  {WEEKDAYS_SHORT[d.getDay()]} {shortDate(o.date)}
                </span>
                <span className="min-w-0 flex-1 truncate">{o.label || (o.school ? 'Different hours' : 'Day off')}</span>
                <span className="num shrink-0 text-[12px] text-faint">{o.school ? `${clock(o.start)}–${clock(o.end)}` : 'No school'}</span>
                <button
                  type="button"
                  aria-label={`Remove ${o.label || 'special day'} on ${shortDate(o.date)}`}
                  onClick={() => set((s) => ({ ...s, overrides: s.overrides.filter((x) => x.id !== o.id) }))}
                  className="grid size-7 shrink-0 place-items-center text-faint hover:bg-raised hover:text-ink"
                >
                  <Icon name="x" size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="label">Date</span>
          <input type="date" className="field num w-[150px]" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Kind</span>
          <select className="field w-[150px]" value={school ? 'hours' : 'off'} onChange={(e) => setSchool(e.target.value === 'hours')}>
            <option value="hours">Different hours</option>
            <option value="off">No school</option>
          </select>
        </label>
        {school && (
          <div className="flex flex-col gap-1.5">
            <span className="label">Hours</span>
            <div className="flex items-center gap-2">
              <input type="time" aria-label="Start" className="field num w-[118px]" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
              <span className="text-faint">–</span>
              <input type="time" aria-label="End" className="field num w-[118px]" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} />
            </div>
          </div>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="label">Label</span>
          <input className="field w-[170px]" list="exception-labels" placeholder="Late start" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} />
          <datalist id="exception-labels">
            {SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <button type="submit" className="btn btn-ghost">
          <Icon name="plus" size={14} />
          Add
        </button>
      </form>
      {err && <p className="mt-2 text-[12px] text-danger">{err}</p>}
      {past > 0 && (
        <button
          type="button"
          className="btn btn-quiet mt-3 -ml-2 text-[12px]"
          onClick={() => set((s) => ({ ...s, overrides: s.overrides.filter((o) => o.date >= today) }))}
        >
          Clear {past} past {past === 1 ? 'day' : 'days'}
        </button>
      )}
    </Section>
  )
}

// ---------- Classes ----------

function Classes() {
  const [state, set] = usePlanner()
  const [name, setName] = useState('')
  const toast = useToast()

  const add = () => {
    const n = name.trim()
    if (!n) return
    const used = new Set(state.classes.map((c) => c.color))
    const color = CLASS_COLORS.find((c) => !used.has(c)) ?? CLASS_COLORS[state.classes.length % CLASS_COLORS.length]
    set((s) => ({ ...s, classes: [...s.classes, { id: uid(), name: n, color }] }))
    setName('')
  }

  return (
    <Section id="s-classes" title="Classes" desc="Tag tasks with a class. Each one gets a colour you can change.">
      {state.classes.length > 0 && (
        <ul className="mb-4 border border-line">
          {state.classes.map((c) => {
            const count = state.tasks.filter((t) => t.classId === c.id && !t.done).length
            return (
              <li key={c.id} className="flex items-center gap-3 border-b border-line px-3 py-2 last:border-b-0">
                <ColorPick
                  value={c.color}
                  label={`Colour for ${c.name}`}
                  onChange={(color) => set((s) => ({ ...s, classes: s.classes.map((x) => (x.id === c.id ? { ...x, color } : x)) }))}
                />
                <input
                  aria-label="Class name"
                  className="h-8 min-w-0 flex-1 border border-transparent bg-transparent px-2 text-[13.5px] outline-none hover:border-line focus:border-accent"
                  value={c.name}
                  maxLength={30}
                  onChange={(e) => set((s) => ({ ...s, classes: s.classes.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) }))}
                  onBlur={(e) => {
                    if (!e.target.value.trim()) set((s) => ({ ...s, classes: s.classes.map((x) => (x.id === c.id ? { ...x, name: 'Untitled' } : x)) }))
                  }}
                />
                <span className="num shrink-0 text-[11px] text-faint">{count ? `${count} open` : ''}</span>
                <button
                  type="button"
                  aria-label={`Delete ${c.name}`}
                  className="grid size-7 shrink-0 place-items-center text-faint hover:bg-raised hover:text-ink"
                  onClick={() => {
                    const before = state
                    set((s) => ({
                      ...s,
                      classes: s.classes.filter((x) => x.id !== c.id),
                      tasks: s.tasks.map((t) => (t.classId === c.id ? { ...t, classId: undefined } : t)),
                    }))
                    toast(`Deleted ${c.name}`, { label: 'Undo', run: () => set((s) => ({ ...s, classes: before.classes, tasks: before.tasks })) })
                  }}
                >
                  <Icon name="x" size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form
        className="flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input aria-label="New class name" className="field min-w-0 flex-1" placeholder="Add a class, e.g. Chemistry" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn btn-ghost" disabled={!name.trim()}>
          <Icon name="plus" size={14} />
          Add
        </button>
      </form>
    </Section>
  )
}

function ColorPick({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div ref={root} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="grid size-8 place-items-center hover:bg-raised">
        <Dot color={value} size={12} />
      </button>
      {open && (
        <div className="absolute top-9 left-0 z-20 grid grid-cols-4 gap-1 border border-line-strong bg-bg p-2 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.5)]">
          {CLASS_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Use ${c}`}
              onClick={() => {
                onChange(c)
                setOpen(false)
              }}
              className={`grid size-7 place-items-center border ${c === value ? 'border-ink' : 'border-transparent hover:border-line-strong'}`}
            >
              <Dot color={c} size={14} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Theme ----------

function Swatch({ colors, name, active, onClick }: { colors: ThemeColors; name: string; active: boolean; onClick: () => void }) {
  const v = themeVars(colors)
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`group flex flex-col border text-left transition-colors ${active ? 'border-accent' : 'border-line hover:border-line-strong'}`}
    >
      <span aria-hidden className="flex h-[72px] flex-col gap-[7px] p-3" style={{ background: colors.bg }}>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5" style={{ background: colors.accent }} />
          <span className="h-[3px] w-10" style={{ background: colors.text, opacity: 0.85 }} />
        </span>
        <span className="h-[3px] w-[70%]" style={{ background: colors.text, opacity: 0.35 }} />
        <span className="h-[3px] w-[52%]" style={{ background: colors.text, opacity: 0.35 }} />
        <span className="mt-auto h-[6px] w-6" style={{ background: colors.accent, color: v['--t-accent-ink'] }} />
      </span>
      <span className={`flex items-center justify-between border-t px-3 py-2 text-[12.5px] ${active ? 'border-accent text-ink' : 'border-line text-muted group-hover:text-ink'}`}>
        {name}
        {active && <Icon name="check" size={12} className="text-accent-text" />}
      </span>
    </button>
  )
}

function Theme() {
  const [state, set] = usePlanner()
  const a = state.appearance
  const setA = (patch: Partial<Appearance>) => set((s) => ({ ...s, appearance: { ...s.appearance, ...patch } }))
  useEffect(() => FONTS.forEach((f) => ensureFont(f.id)), [])

  return (
    <Section id="s-theme" title="Appearance" desc="Pick a theme or build your own from three colours. Lines and greys are mixed from them automatically.">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {PRESETS.map((p) => (
          <Swatch key={p.id} colors={p} name={p.name} active={a.theme === p.id} onClick={() => setA({ theme: p.id })} />
        ))}
        <Swatch
          colors={a.custom}
          name="Custom"
          active={a.theme === 'custom'}
          onClick={() => setA({ theme: 'custom', custom: a.theme === 'custom' ? a.custom : { ...themeColors(a) } })}
        />
      </div>

      {a.theme === 'custom' && <CustomBuilder colors={a.custom} onChange={(custom) => setA({ custom })} />}

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div role="radiogroup" aria-label="Font">
          <span className="label">Font</span>
          <div className="mt-2 border border-line">
            {FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={a.font === f.id}
                onClick={() => setA({ font: f.id })}
                className={`flex w-full items-center justify-between border-b border-line px-3.5 py-2.5 text-left last:border-b-0 ${a.font === f.id ? 'bg-raised' : 'hover:bg-surface'}`}
                style={{ fontFamily: f.stack }}
              >
                <span className="text-[14px]">{f.name}</span>
                {a.font === f.id && <Icon name="check" size={12} className="text-accent-text" />}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">Density</span>
          <div role="radiogroup" aria-label="Density" className="mt-2 flex border border-line">
            {(['comfortable', 'compact'] as const).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={a.density === d}
                onClick={() => setA({ density: d })}
                className={`h-9 flex-1 border-r border-line text-[13px] capitalize last:border-r-0 ${a.density === d ? 'bg-raised text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}
              >
                {d}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-faint">Compact fits more tasks on screen.</p>
        </div>
      </div>
    </Section>
  )
}

function CustomBuilder({ colors, onChange }: { colors: ThemeColors; onChange: (c: ThemeColors) => void }) {
  const fields: { key: keyof ThemeColors; label: string }[] = [
    { key: 'bg', label: 'Background' },
    { key: 'text', label: 'Text' },
    { key: 'accent', label: 'Accent' },
  ]
  const ratio = contrast(colors.bg, colors.text)
  return (
    <div className="mt-4 border border-line p-4">
      <div className="flex flex-wrap gap-4">
        {fields.map((f) => (
          <HexField key={f.key} label={f.label} value={colors[f.key]} onChange={(v) => onChange({ ...colors, [f.key]: v })} />
        ))}
      </div>
      <p className={`mt-3 text-[12px] ${ratio < 4.5 ? 'text-danger' : 'text-faint'}`}>
        <span className="num">{ratio.toFixed(1)}:1</span> text contrast{ratio < 4.5 ? ', hard to read. Aim for 4.5:1 or more.' : ', easy to read.'}
      </p>
    </div>
  )
}

function HexField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label">{label}</span>
      <span className="flex items-center gap-0">
        <span className="relative size-[34px] shrink-0 border border-r-0 border-line-strong" style={{ background: value }}>
          <input type="color" aria-label={`${label} colour picker`} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </span>
        <input
          className="field num w-[104px] uppercase"
          value={draft}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
            setDraft(v)
            if (isHex(v)) onChange(v.toLowerCase())
          }}
          onBlur={() => setDraft(value)}
        />
      </span>
    </label>
  )
}

// ---------- Data ----------

function Data() {
  const store = useStoreApi()
  const [state] = usePlanner()
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'' | 'sample' | 'erase'>('')

  useEffect(() => {
    if (!confirm) return
    const t = window.setTimeout(() => setConfirm(''), 4000)
    return () => window.clearTimeout(t)
  }, [confirm])

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `next-period-${isoDate(new Date())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (f: File) => {
    try {
      const next = normalize(JSON.parse(await f.text()))
      const before = store.get()
      store.replace(next)
      toast(`Imported ${next.tasks.length} tasks`, { label: 'Undo', run: () => store.replace(before) })
    } catch {
      toast('That file is not a Next Period backup.')
    }
  }

  const twice = (kind: 'sample' | 'erase', run: () => void) => () => {
    if (confirm !== kind) return setConfirm(kind)
    setConfirm('')
    run()
  }

  return (
    <Section
      id="s-data"
      title="Your data"
      desc={
        <>
          Everything is stored in this browser with IndexedDB. There is no account and no server copy, so export a backup now and then.
        </>
      }
    >
      <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
        <DataCell title="Export" desc="Download everything as a JSON file.">
          <button type="button" className="btn btn-ghost" onClick={exportJson}>
            <Icon name="download" size={14} />
            Export backup
          </button>
        </DataCell>
        <DataCell title="Import" desc="Replace what's here with a backup file.">
          <button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}>
            <Icon name="upload" size={14} />
            Import file
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importJson(f)
              e.target.value = ''
            }}
          />
        </DataCell>
        <DataCell title="Sample data" desc="Replace everything with a made-up student's week.">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={twice('sample', () => {
              const before = store.get()
              store.replace({ ...demoState(), appearance: before.appearance })
              toast('Sample data loaded', { label: 'Undo', run: () => store.replace(before) })
            })}
          >
            {confirm === 'sample' ? 'Click again to replace' : 'Load sample data'}
          </button>
        </DataCell>
        <DataCell title="Erase" desc="Delete every task, class and setting here.">
          <button
            type="button"
            className={`btn ${confirm === 'erase' ? 'border-danger text-danger' : 'btn-ghost'}`}
            onClick={twice('erase', () => {
              const before = store.get()
              store.replace(defaultState())
              toast('Everything erased', { label: 'Undo', run: () => store.replace(before) })
            })}
          >
            {confirm === 'erase' ? 'Click again to erase' : 'Erase everything'}
          </button>
        </DataCell>
      </div>
      <p className="num mt-3 text-[11px] text-faint">
        {state.tasks.length} tasks · {state.classes.length} classes · {state.overrides.length} special days
      </p>
    </Section>
  )
}

function DataCell({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 bg-bg p-4">
      <div>
        <p className="text-[13.5px] font-medium">{title}</p>
        <p className="mt-0.5 text-[12.5px] text-muted">{desc}</p>
      </div>
      <div>{children}</div>
    </div>
  )
}
