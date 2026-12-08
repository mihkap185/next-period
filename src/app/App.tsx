import { useEffect, useMemo, useState } from 'react'
import { isoDate } from '../lib/dates'
import { demoState } from '../lib/demo'
import { createStore, defaultState, StoreContext, usePlanner, useSaveStatus, useStoreApi } from '../lib/store'
import { applyAppearance } from '../lib/themes'
import { isOnToday, Today } from '../components/Today'
import { SyncProvider } from '../lib/sync'
import { Icon, ToastHost, useNow, useToast, Wordmark } from '../components/ui'
import { Customize } from './Customize'
import { Link, useRoute, type Route } from './router'

export function App() {
  const store = useMemo(() => createStore(defaultState(), { persist: true }), [])
  return (
    <StoreContext.Provider value={store}>
      <ToastHost>
        <SyncProvider>
          <Shell />
        </SyncProvider>
      </ToastHost>
    </StoreContext.Provider>
  )
}

function Shell() {
  const [state] = usePlanner()
  const status = useSaveStatus()
  const route = useRoute()
  const [menu, setMenu] = useState(false)

  useEffect(() => applyAppearance(state.appearance), [state.appearance])
  useEffect(() => {
    document.title = route === 'today' ? 'Today · Next Period' : 'Customize · Next Period'
    setMenu(false)
  }, [route])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <a href="#main" className="sr-only z-50 bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      {/* Phone top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <a href="/" aria-label="Next Period home">
          <Wordmark size={26} />
        </a>
        <button type="button" className="grid size-9 place-items-center hover:bg-raised" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon name={menu ? 'x' : 'menu'} />
        </button>
      </div>

      <aside
        className={`${menu ? 'fixed inset-x-0 top-14 bottom-0 z-30 flex' : 'hidden'} flex-col border-r border-line bg-bg lg:sticky lg:top-0 lg:flex lg:h-dvh`}
      >
        <a href="/" aria-label="Next Period home" className="hidden h-[60px] items-center border-b border-line px-5 lg:flex">
          <Wordmark size={26} />
        </a>
        <nav aria-label="Planner" className="flex flex-col p-3">
          <NavItem to="today" icon="today" label="Today" route={route} count={<TodayCount />} />
          <NavItem to="customize" icon="sliders" label="Customize" route={route} />
        </nav>
        <div className="mt-auto border-t border-line p-5">
          <p className="flex items-center gap-2 text-[12px] text-muted">
            <span className={`size-1.5 ${status === 'memory' ? 'bg-danger' : 'bg-accent'}`} aria-hidden />
            {status === 'memory' ? 'Not saving: storage blocked' : status === 'saving' ? 'Saving…' : 'Saved in this browser'}
          </p>
          <p className="mt-1.5 text-[11.5px] leading-[1.5] text-faint">
            {status === 'memory'
              ? 'Your browser is blocking storage (private window?). Changes vanish when you close the tab.'
              : 'Nothing leaves your device. Export a backup from Customize.'}
          </p>
        </div>
      </aside>

      <main id="main" className="min-w-0">
        {status === 'loading' ? null : route === 'today' ? <TodayPage /> : <Customize />}
      </main>
    </div>
  )
}

function TodayCount() {
  const [state] = usePlanner()
  const today = isoDate(useNow())
  const n = state.tasks.filter((t) => !t.done && isOnToday(t, today)).length
  return n ? <span className="num text-[11px] text-faint">{n}</span> : null
}

function NavItem({ to, icon, label, route, count }: { to: Route; icon: string; label: string; route: Route; count?: React.ReactNode }) {
  const active = route === to
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 items-center gap-3 px-3 text-[13.5px] transition-colors ${active ? 'bg-raised text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}
    >
      <Icon name={icon} className={active ? 'text-accent-text' : ''} />
      <span className="flex-1">{label}</span>
      {count}
    </Link>
  )
}

function TodayPage() {
  const [state] = usePlanner()
  const fresh = !state.profile.name && state.tasks.length === 0 && state.classes.length === 0
  return (
    <div className="max-w-[1400px] 2xl:border-r 2xl:border-line">
      {fresh && <Welcome />}
      <Today />
    </div>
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
            store.replace(demoState())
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
