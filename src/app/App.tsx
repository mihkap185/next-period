import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { daysBetween, isoDate } from '../lib/dates'
import { demoState } from '../lib/demo'
import { createStore, defaultState, StoreContext, usePlanner, useSaveStatus, useStoreApi } from '../lib/store'
import { applyAppearance } from '../lib/themes'
import { Today } from '../components/Today'
import { isMissing, isOnToday, whenOf } from '../lib/when'
import { SyncProvider } from '../lib/sync'
import { Icon, ToastHost, useNow, useOnline, useToast, Wordmark } from '../components/ui'
import { Customize } from './Customize'
import { PaletteHost, useOpenPalette } from './Palette'
import { Link, navigate, TITLES, useRoute, type Route } from './router'
import { useJumpTarget } from './kit'
import { Activity } from './pages/Activity'
import { Diary } from './pages/Diary'
import { Goals } from './pages/Goals'
import { Grades } from './pages/Grades'
import { Ideas } from './pages/Ideas'
import { Opportunities } from './pages/Opportunities'
import { Profile } from './pages/Profile'

export function App() {
  const store = useMemo(() => createStore(defaultState(), { persist: true }), [])
  return (
    <StoreContext.Provider value={store}>
      <ToastHost>
        <SyncProvider>
          <PaletteHost>
            <Shell />
          </PaletteHost>
        </SyncProvider>
      </ToastHost>
    </StoreContext.Provider>
  )
}

const PAGES: Record<Route, () => ReactNode> = {
  today: () => <TodayPage />,
  grades: () => <Grades />,
  diary: () => <Diary />,
  activity: () => <Activity />,
  ideas: () => <Ideas />,
  opportunities: () => <Opportunities />,
  goals: () => <Goals />,
  profile: () => <Profile />,
  customize: () => <Customize />,
}

const NAV: { to: Route; icon: string }[][] = [
  [
    { to: 'today', icon: 'today' },
    { to: 'grades', icon: 'grades' },
  ],
  [
    { to: 'diary', icon: 'diary' },
    { to: 'activity', icon: 'activity' },
    { to: 'ideas', icon: 'idea' },
    { to: 'opportunities', icon: 'flag' },
    { to: 'goals', icon: 'target' },
  ],
  [
    { to: 'profile', icon: 'user' },
    { to: 'customize', icon: 'sliders' },
  ],
]

function Shell() {
  const [state] = usePlanner()
  const status = useSaveStatus()
  const route = useRoute()
  const openPalette = useOpenPalette()
  const online = useOnline()
  const [menu, setMenu] = useState(false)

  useEffect(() => applyAppearance(state.appearance), [state.appearance])
  useEffect(() => {
    document.title = `${TITLES[route]} · Next Period`
    setMenu(false)
  }, [route])
  // Shared components (Today) ask for navigation with an event, since they also run on the landing page.
  useEffect(() => {
    const on = (e: Event) => {
      const [r, hash] = (e as CustomEvent<[Route, string?]>).detail
      navigate(r, hash)
    }
    window.addEventListener('np:navigate', on)
    return () => window.removeEventListener('np:navigate', on)
  }, [])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <a href="#main" className="sr-only z-50 bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {/* Phone top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <a href="/" aria-label="Next Period home">
          <Wordmark size={26} />
        </a>
        <div className="flex items-center gap-1">
          <button type="button" className="grid size-9 place-items-center hover:bg-raised" aria-label="Search" onClick={() => openPalette('search')}>
            <Icon name="search" />
          </button>
          <button type="button" className="grid size-9 place-items-center hover:bg-raised" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Icon name={menu ? 'x' : 'menu'} />
          </button>
        </div>
      </header>

      <aside className={`${menu ? 'fixed inset-x-0 top-14 bottom-0 z-30 flex' : 'hidden'} flex-col overflow-y-auto border-r border-line bg-bg lg:sticky lg:top-0 lg:flex lg:h-dvh`}>
        <a href="/" aria-label="Next Period home" className="hidden h-[60px] shrink-0 items-center border-b border-line px-5 lg:flex">
          <Wordmark size={26} />
        </a>
        <div className="flex gap-2 border-b border-line p-3">
          <button type="button" onClick={() => openPalette('search')} className="flex h-8 min-w-0 flex-1 items-center gap-2 border border-line px-2.5 text-[12.5px] text-faint transition-colors hover:border-line-strong hover:text-muted">
            <Icon name="search" size={14} />
            <span className="flex-1 text-left">Search</span>
            <kbd className="font-mono text-[10.5px]">⌘K</kbd>
          </button>
          <button type="button" onClick={() => openPalette('create')} aria-label="Create (C)" title="Create (C)" className="grid size-8 place-items-center border border-line text-faint transition-colors hover:border-line-strong hover:text-ink">
            <Icon name="plus" size={14} />
          </button>
        </div>
        <nav aria-label="Planner" className="flex flex-col p-3">
          {NAV.map((group, gi) => (
            <div key={gi} className={gi ? 'mt-2 border-t border-line pt-2' : ''}>
              {group.map((n) => (
                <NavItem key={n.to} to={n.to} icon={n.icon} route={route} count={<Count to={n.to} />} />
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto border-t border-line p-5">
          <p className="flex items-center gap-2 text-[12px] text-muted">
            <span className={`size-1.5 ${status === 'memory' ? 'bg-danger' : 'bg-accent'}`} aria-hidden />
            {status === 'memory' ? 'Not saving: storage blocked' : status === 'saving' ? 'Saving…' : 'Saved in this browser'}
          </p>
          {!online && status !== 'memory' && <p className="mt-1.5 text-[11.5px] text-muted">You’re offline. Everything still works and saves.</p>}
          <p className="mt-1.5 text-[11.5px] leading-[1.5] text-faint">
            {status === 'memory' ? 'Your browser is blocking storage (private window?). Changes vanish when you close the tab.' : 'Nothing leaves your device. Export a backup from Customize.'}
          </p>
        </div>
      </aside>

      <main id="main" className="min-w-0">
        {status === 'loading' ? null : <div className="max-w-[1400px] 2xl:min-h-dvh 2xl:border-r 2xl:border-line">{PAGES[route]()}</div>}
      </main>
    </div>
  )
}

/** Small number beside a nav item: what needs attention there. */
function Count({ to }: { to: Route }) {
  const [state] = usePlanner()
  const nowDate = useNow()
  const today = isoDate(nowDate)
  const w = whenOf(state, nowDate)
  let n = 0
  let urgent = false
  if (to === 'today') {
    n = state.tasks.filter((t) => !t.done && isOnToday(t, w)).length
    urgent = state.tasks.some((t) => isMissing(t, w))
  } else if (to === 'opportunities') {
    const soon = state.opportunities.filter((o) => (o.status === 'interested' || o.status === 'applying') && o.deadline && daysBetween(today, o.deadline) >= 0 && daysBetween(today, o.deadline) <= 7)
    n = soon.length
    urgent = n > 0
  } else if (to === 'diary') {
    return state.diary.some((d) => d.date === today && d.text.trim()) ? <span className="size-1.5 bg-accent" aria-label="Written today" /> : null
  }
  if (!n && !urgent) return null
  return (
    <span className={`num text-[11px] ${urgent ? 'text-danger' : 'text-faint'}`} title={to === 'today' && urgent ? 'You have missing work' : undefined}>
      {n || '•'}
    </span>
  )
}

function NavItem({ to, icon, route, count }: { to: Route; icon: string; route: Route; count?: ReactNode }) {
  const active = route === to
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 items-center gap-3 px-3 text-[13.5px] transition-colors ${active ? 'bg-raised text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}
    >
      <Icon name={icon} className={active ? 'text-accent-text' : ''} />
      <span className="flex-1">{TITLES[to]}</span>
      {count}
    </Link>
  )
}

function TodayPage() {
  const [state] = usePlanner()
  useJumpTarget()
  const fresh = !state.profile.name && state.tasks.length === 0 && state.classes.length === 0
  return (
    <>
      {fresh && <Welcome />}
      <Today />
    </>
  )
}

function Welcome() {
  const store = useStoreApi()
  const toast = useToast()
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-accent-soft px-6 py-4 sm:px-8">
      <div>
        <p className="text-[14px] font-medium">Start with your school hours.</p>
        <p className="mt-0.5 text-[13px] text-muted">Add your bell times, classes and Canvas, or look around with sample data first.</p>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            store.replace({ ...demoState(), appearance: store.get().appearance })
            toast('Sample data loaded. Clear it any time in Customize.')
          }}
        >
          Load sample data
        </button>
        <Link to="customize" className="btn btn-primary">
          Set up
          <Icon name="arrow" size={14} />
        </Link>
      </div>
    </div>
  )
}
