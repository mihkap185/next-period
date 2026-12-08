import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Today } from '../components/Today'
import { Icon, Mark, ToastHost, useNow, Wordmark } from '../components/ui'
import { addDays, clock, isoDate, shortDate, WEEKDAYS, WEEKDAYS_SHORT, parseDate } from '../lib/dates'
import { demoState } from '../lib/demo'
import { createStore, StoreContext } from '../lib/store'
import { PRESETS, themeVars } from '../lib/themes'

const REPO = 'https://github.com/mihkap185/next-period'

/*
  Ruled ledger, on a dark page. Two hairlines run the full height at the container
  edges; horizontal hairlines cross at every section boundary. Radius is 0 everywhere
  except the product panel.
*/
export function Landing() {
  const [theme, setTheme] = useState('midnight')
  return (
    <div className="min-h-dvh overflow-x-clip bg-bg text-ink">
      <a href="#product" className="sr-only z-50 bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to the demo
      </a>
      <Nav />
      <main>
        <Hero theme={theme} />
        <Features theme={theme} setTheme={setTheme} />
        <Next />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}

function Rules({ children, className = '', id, style }: { children: ReactNode; className?: string; id?: string; style?: CSSProperties }) {
  return (
    <div id={id} style={style} className={`mx-auto max-w-[1280px] border-x border-line ${className}`}>
      {children}
    </div>
  )
}

// ---------- Nav ----------

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/[0.88] backdrop-blur-md">
      <Rules className="flex h-[68px] items-center justify-between px-5 sm:px-10">
        <a href="/" aria-label="Next Period home">
          <Wordmark />
        </a>
        <nav aria-label="Main" className="flex items-center gap-8">
          <div className="hidden items-center gap-8 text-[15px] text-muted md:flex">
            <a className="transition-colors hover:text-ink" href="#product">Product</a>
            <a className="transition-colors hover:text-ink" href="#schedule">Schedule</a>
            <a className="transition-colors hover:text-ink" href="#privacy">Privacy</a>
            <a className="transition-colors hover:text-ink" href={REPO}>GitHub</a>
          </div>
          <a href="/app/" className="flex h-[38px] items-center bg-accent px-4 text-[15px] font-medium text-accent-ink transition-colors hover:bg-accent/90">
            Open planner
          </a>
        </nav>
      </Rules>
    </header>
  )
}

// ---------- First screen ----------

function Hero({ theme }: { theme: string }) {
  return (
    <section aria-labelledby="hero-title">
      <Rules className="px-5 pt-14 pb-12 sm:px-10 lg:pt-[90px] lg:pb-[64px]">
        <div className="grid gap-10 lg:grid-cols-[1fr_430px] lg:items-end lg:gap-16">
          <div>
            <p className="text-[14px] text-muted">A free planner for students. It runs in your browser.</p>
            <h1 id="hero-title" className="mt-5 text-[40px] leading-[1.06] font-normal tracking-[-0.04em] sm:text-[52px] lg:text-[60px] lg:leading-[1.04]">
              <span className="box-decoration-clone bg-accent px-[0.08em] text-accent-ink">What’s due,</span> what’s next,
              <br className="hidden sm:block" /> and when the bell rings.
            </h1>
          </div>
          <div className="lg:pb-1.5">
            <p className="max-w-[430px] text-[18px] leading-[1.5] text-muted">
              Next Period lays your tasks and Canvas assignments out around your school hours. No account, nothing to install, and your planner stays in your browser.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/app/" className="flex h-12 items-center gap-2 bg-accent px-6 text-[16px] font-medium text-accent-ink transition-colors hover:bg-accent/90">
                Open the planner
              </a>
              <a href={REPO} className="flex h-12 items-center gap-2.5 border border-line-strong px-6 text-[16px] font-medium transition-colors hover:bg-raised">
                <Icon name="github" size={16} />
                View source
              </a>
            </div>
          </div>
        </div>
      </Rules>

      <Strip />

      <Rules id="product" className="scroll-mt-[68px] px-3 pt-12 sm:px-10 lg:pt-14">
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="label">Live demo</span>
          <span className="text-[12px] text-faint">Sample student, saved nowhere. Tick things off.</span>
        </div>
        <Demo theme={theme} />
      </Rules>
    </section>
  )
}

function Strip() {
  const cells = [
    { name: 'Morning', note: 'until the bell' },
    { name: 'In school', note: 'your hours' },
    { name: 'Evening', note: 'after school' },
  ]
  return (
    <div className="border-y border-line">
      <Rules className="grid grid-cols-3 lg:h-[54px] lg:grid-cols-[240px_1fr_1fr_1fr_220px]">
        <div className="col-span-3 flex items-center border-b border-line px-5 py-3 text-[13px] text-faint sm:px-10 lg:col-span-1 lg:border-r lg:border-b-0 lg:py-0">
          Each day, split three ways
        </div>
        {cells.map((c, i) => (
          <div key={c.name} className="flex flex-col justify-center gap-1 border-r border-line px-3 py-3 last:border-r-0 sm:flex-row sm:items-center sm:gap-2.5 sm:px-6 lg:py-0 lg:last:border-r">
            <span className="flex items-center gap-2 whitespace-nowrap sm:gap-2.5">
              <span className="flex gap-[2px]" aria-hidden>
                {[0, 1, 2].map((k) => (
                  <span key={k} className={`size-[6px] ${k === i ? 'bg-accent' : 'bg-line-strong'}`} />
                ))}
              </span>
              <span className="text-[14px] sm:text-[15px] lg:text-[16px]">{c.name}</span>
            </span>
            <span className="text-[12px] text-faint sm:text-[13px]">{c.note}</span>
          </div>
        ))}
        <div className="hidden items-center justify-end px-10 text-[13px] text-faint lg:flex">Free and open source</div>
      </Rules>
    </div>
  )
}

/** The real Today screen, running on a made-up student's week in memory. */
function Demo({ theme }: { theme: string }) {
  const store = useMemo(() => createStore(demoState(), { persist: false }), [])
  const preset = PRESETS.find((p) => p.id === theme) ?? PRESETS[0]
  const vars = themeVars(preset) as CSSProperties
  return (
    <StoreContext.Provider value={store}>
      <ToastHost>
        <div
          style={{ ...vars, colorScheme: themeVars(preset)['--t-scheme'] } as CSSProperties}
          className="relative overflow-hidden rounded-[18px] border border-line bg-bg text-ink transition-colors duration-300"
        >
          <div className="lg:grid lg:grid-cols-[200px_1fr]">
            <aside aria-hidden className="hidden flex-col border-r border-line lg:flex">
              <div className="flex h-[60px] items-center border-b border-line px-5">
                <Mark size={24} />
              </div>
              <div className="flex flex-col p-3 text-[13.5px]">
                <span className="flex h-9 items-center gap-3 rounded-[6px] bg-raised px-3">
                  <Icon name="today" className="text-accent-text" />
                  Today
                </span>
                <span className="flex h-9 items-center gap-3 px-3 text-muted">
                  <Icon name="sliders" />
                  Customize
                </span>
              </div>
              <div className="mt-auto border-t border-line p-5 text-[12px] text-faint">Sample data</div>
            </aside>
            <div className="min-w-0 max-h-[880px] overflow-hidden lg:max-h-[760px]">
              <Today />
            </div>
          </div>
          {/* Runs off the bottom: the rest of the page continues below. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24" style={{ background: `linear-gradient(transparent, ${preset.bg})` }} />
        </div>
      </ToastHost>
    </StoreContext.Provider>
  )
}

// ---------- Four tiles ----------

function Features({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  return (
    <section aria-labelledby="features-title" className="mt-0 border-t border-line">
      <Rules className="px-5 py-[76px] sm:px-10">
        <h2 id="features-title" className="max-w-[720px] text-[32px] leading-[1.12] font-normal tracking-[-0.035em] sm:text-[46px]">
          Built around your bell schedule,
          <br className="hidden sm:block" /> not a generic calendar.
        </h2>
        <div className="mt-12 grid gap-4 lg:grid-cols-[613fr_411fr]">
          <Tile id="schedule" tone="bg-surface" title="Your hours, day by day" body="Late start on Wednesdays, out early on Fridays. Set each weekday once and Today splits around it.">
            <WeekTable />
          </Tile>
          <Tile tone="bg-raised" title="Special days" body="Finals, minimum days, a day off. One date gets its own hours without touching the rest.">
            <Overrides />
          </Tile>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[411fr_613fr]">
          <Tile tone="bg-surface" title="Six themes, or your own" body="Pick one here and the demo above changes. Or build a theme from three colors.">
            <Themes theme={theme} setTheme={setTheme} />
          </Tile>
          <Tile id="privacy" tone="bg-accent-soft" title="It stays on your device" body="Your planner lives in this browser’s storage. There is no account to make and no copy on a server.">
            <PrivacyList />
          </Tile>
        </div>
      </Rules>
    </section>
  )
}

function Tile({ id, tone, title, body, children }: { id?: string; tone: string; title: string; body: string; children: ReactNode }) {
  return (
    <article id={id} className={`flex scroll-mt-[90px] flex-col gap-7 p-7 sm:p-8 ${tone}`}>
      <div>
        <h3 className="text-[22px] leading-[1.2] font-normal tracking-[-0.02em] sm:text-[26px]">{title}</h3>
        <p className="mt-2 max-w-[52ch] text-[16px] leading-[1.5] text-muted">{body}</p>
      </div>
      <div className="mt-auto">{children}</div>
    </article>
  )
}

function WeekTable() {
  const s = useMemo(() => demoState().schedule, [])
  const today = useNow().getDay()
  return (
    <table className="w-full border-collapse text-[13px]">
      <caption className="sr-only">Example weekly school hours</caption>
      <thead>
        <tr className="border-b border-line-strong text-left">
          <th className="label py-2 font-normal">Day</th>
          <th className="label py-2 font-normal">Starts</th>
          <th className="label py-2 font-normal">Ends</th>
          <th className="label hidden py-2 text-right font-normal sm:table-cell">Day</th>
        </tr>
      </thead>
      <tbody>
        {[1, 2, 3, 4, 5].map((i) => {
          const h = s[i]
          const start = (parseInt(h.start) - 6) * 60 + parseInt(h.start.slice(3))
          const end = (parseInt(h.end) - 6) * 60 + parseInt(h.end.slice(3))
          const odd = h.start !== '08:00' || h.end !== '15:10'
          return (
            <tr key={i} className="border-b border-line last:border-b-0">
              <td className="py-2.5">
                {WEEKDAYS[i]}
                {i === today && <span className="ml-2 text-[11px] text-faint">today</span>}
              </td>
              <td className={`num py-2.5 ${h.start !== '08:00' ? 'text-accent-text' : 'text-muted'}`}>{clock(h.start)}</td>
              <td className={`num py-2.5 ${h.end !== '15:10' ? 'text-accent-text' : 'text-muted'}`}>{clock(h.end)}</td>
              <td className="hidden py-2.5 sm:table-cell">
                {/* 6 am to 6 pm as 24 half-hour squares */}
                <span className="ml-auto flex w-fit gap-[2px]" aria-hidden>
                  {Array.from({ length: 24 }, (_, k) => {
                    const m = k * 30
                    const on = m >= start && m < end
                    return <span key={k} className={`h-2.5 w-[7px] ${on ? (odd ? 'bg-accent' : 'bg-ink/70') : 'bg-line'}`} />
                  })}
                </span>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Overrides() {
  const today = isoDate(useNow())
  const rows = [
    { d: addDays(today, 6), label: 'Teacher work day', hours: 'no school' },
    { d: addDays(today, 10), label: 'Late start', hours: `${clock('10:00')}–${clock('15:10')}` },
    { d: addDays(today, 15), label: 'Finals', hours: `${clock('08:00')}–${clock('11:30')}` },
  ]
  return (
    <ul className="border-t border-line-strong font-mono text-[12.5px]">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[88px_1fr_auto] gap-3 border-b border-line py-2.5 last:border-b-0">
          <span className="text-faint">
            {WEEKDAYS_SHORT[parseDate(r.d).getDay()]} {shortDate(r.d)}
          </span>
          <span className="truncate">{r.label}</span>
          <span className={r.hours === 'no school' ? 'text-accent-text' : 'text-muted'}>{r.hours}</span>
        </li>
      ))}
    </ul>
  )
}

function Themes({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Demo theme" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          aria-checked={theme === p.id}
          aria-label={p.name}
          title={p.name}
          onClick={() => {
            setTheme(p.id)
            document.getElementById('product')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
          }}
          className={`group flex flex-col border p-1 transition-colors ${theme === p.id ? 'border-ink' : 'border-line-strong hover:border-muted'}`}
        >
          <span className="relative block aspect-square" style={{ background: p.bg }}>
            <span className="absolute top-[18%] left-[18%] size-[26%]" style={{ background: p.accent }} />
            <span className="absolute bottom-[22%] left-[18%] h-[7%] w-[56%]" style={{ background: p.text, opacity: 0.6 }} />
          </span>
          <span className={`mt-1.5 truncate text-center text-[11px] ${theme === p.id ? 'text-ink' : 'text-faint group-hover:text-muted'}`}>{p.name}</span>
        </button>
      ))}
    </div>
  )
}

function PrivacyList() {
  const rows: [string, string][] = [
    ['account', 'none'],
    ['server copy', 'none'],
    ['storage', 'IndexedDB, this browser'],
    ['backup', 'export to a JSON file'],
  ]
  return (
    <dl className="border-t border-ink/25 font-mono text-[12.5px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-ink/12 py-2.5 last:border-b-0">
          <dt className="text-muted">{k}</dt>
          <dd className={v === 'none' ? 'text-accent-text' : ''}>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

// ---------- What's next (honest roadmap) + run it yourself ----------

function Next() {
  const rows = [
    { name: 'Your day around school hours, special days', where: 'Today' },
    { name: 'Canvas assignments, due dates and missing work', where: 'Customize' },
    { name: 'Repeating events (practices, lessons, clubs)', where: 'Customize' },
    { name: 'Grades, from Canvas and your own scores', where: 'Grades' },
    { name: 'Diary, activity hours, ideas, opportunities, goals', where: '5 pages' },
    { name: 'Search everything, create anything', where: '⌘K · C' },
    { name: 'Works offline, installs like an app', where: 'Any browser' },
  ]
  return (
    <section aria-labelledby="next-title" className="border-t border-line">
      <Rules className="grid gap-12 px-5 py-[76px] sm:px-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <div>
          <h2 id="next-title" className="text-[32px] leading-[1.12] font-normal tracking-[-0.035em] sm:text-[46px]">Everything in it, today.</h2>
          <table className="mt-10 w-full border-collapse text-[14px]">
            <caption className="sr-only">Features and where to find them</caption>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line last:border-b">
                  <td className="py-3 pr-4">{r.name}</td>
                  <td className="py-3 text-right">
                    <span className="font-mono text-[12px] text-faint">{r.where}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col justify-end">
          <h3 className="text-[22px] leading-[1.2] font-normal tracking-[-0.02em] sm:text-[26px]">Run your own copy</h3>
          <p className="mt-2 max-w-[48ch] text-[16px] leading-[1.5] text-muted">The source is on GitHub. Clone it, change anything, and host it wherever you like.</p>
          <Code lines={['git clone https://github.com/mihkap185/next-period', 'cd next-period', 'npm install', 'npm run dev']} />
        </div>
      </Rules>
    </section>
  )
}

function Code({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-6 border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line py-1.5 pr-1.5 pl-4">
        <span className="label">Terminal</span>
        <button
          type="button"
          className="h-7 px-2.5 font-mono text-[11.5px] text-muted transition-colors hover:bg-raised hover:text-ink"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(lines.join(' && '))
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1600)
            } catch {
              /* clipboard blocked: the text is still selectable */
            }
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[13px] leading-[1.75]">
        {lines.map((l, i) => (
          <div key={i}>
            <span className="text-faint select-none">$ </span>
            {l.startsWith('npm run') ? (
              <>
                npm run <span className="text-accent-text">dev</span>
              </>
            ) : (
              l
            )}
          </div>
        ))}
      </pre>
    </div>
  )
}

// ---------- Closing + footer ----------

function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-line">
      <Rules className="px-5 py-[96px] sm:px-10">
        <h2 id="closing-title" className="text-[40px] leading-[1.04] font-normal tracking-[-0.04em] sm:text-[60px]">
          Start with <span className="bg-accent px-[0.08em] text-accent-ink">today.</span>
        </h2>
        <p className="mt-5 max-w-[46ch] text-[18px] leading-[1.5] text-muted">Set your school hours, add what’s due, and see the rest of the week underneath.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/app/" className="flex h-12 items-center gap-2 bg-accent px-6 text-[16px] font-medium text-accent-ink transition-colors hover:bg-accent/90">
            Open the planner
          </a>
          <a href={REPO} className="flex h-12 items-center gap-2.5 border border-line-strong px-6 text-[16px] font-medium transition-colors hover:bg-raised">
            <Icon name="github" size={16} />
            View source
          </a>
        </div>
      </Rules>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-line bg-[#040609]">
      <Rules className="flex flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <Wordmark size={24} />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px] text-faint">
          <span>Your planner is stored in your browser, not on a server.</span>
          <a href={REPO} className="transition-colors hover:text-ink">GitHub</a>
          <a href="/app/" className="transition-colors hover:text-ink">Open planner</a>
        </div>
      </Rules>
    </footer>
  )
}
