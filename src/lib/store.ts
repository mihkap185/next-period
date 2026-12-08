import { createContext, useContext, useSyncExternalStore } from 'react'
import type { State } from './types'

export const CLASS_COLORS = ['#f5d547', '#6aa8ff', '#ff7a8a', '#5fd4c8', '#b18cff', '#ff9f5a', '#9bd67f', '#c9ced6']

export function defaultState(): State {
  const weekday = { school: true, start: '08:00', end: '15:00' }
  const off = { school: false, start: '08:00', end: '15:00' }
  return {
    version: 1,
    profile: { name: '', interests: [] },
    classes: [],
    tasks: [],
    schedule: [off, { ...weekday }, { ...weekday }, { ...weekday }, { ...weekday }, { ...weekday }, off],
    overrides: [],
    events: [],
    hiddenCanvas: [],
    grades: [],
    diary: [],
    activities: [],
    ideas: [],
    opportunities: [],
    goals: [],
    colleges: [],
    appearance: {
      theme: 'midnight',
      custom: { bg: '#0c0c14', text: '#e8e6f0', accent: '#b18cff' },
      font: 'schibsted',
      density: 'comfortable',
    },
  }
}

export const uid = () => crypto.randomUUID().slice(0, 8)

/** A copy that is safe to save as a file: Canvas credentials are left out. */
export function forExport(s: State): State {
  return s.canvas ? { ...s, canvas: { ...s.canvas, token: '', feedUrl: '' } } : s
}

/** Fill in fields a file from an older or hand-edited export might be missing. */
export function normalize(raw: unknown): State {
  const base = defaultState()
  if (!raw || typeof raw !== 'object') throw new Error('Not a Next Period file')
  const r = raw as Partial<State>
  if (r.version !== 1 || !Array.isArray(r.tasks)) throw new Error('Not a Next Period file')
  return {
    ...base,
    ...r,
    appearance: { ...base.appearance, ...r.appearance, custom: { ...base.appearance.custom, ...r.appearance?.custom } },
    schedule: Array.isArray(r.schedule) && r.schedule.length === 7 ? r.schedule : base.schedule,
    classes: Array.isArray(r.classes) ? r.classes : [],
    overrides: Array.isArray(r.overrides) ? r.overrides : [],
    events: Array.isArray(r.events) ? r.events : [],
    hiddenCanvas: Array.isArray(r.hiddenCanvas) ? r.hiddenCanvas : [],
    ...Object.fromEntries(
      (['grades', 'diary', 'activities', 'ideas', 'opportunities', 'goals', 'colleges'] as const).map((k) => [k, Array.isArray(r[k]) ? r[k] : []]),
    ),
    profile: { ...base.profile, ...r.profile, interests: Array.isArray(r.profile?.interests) ? r.profile.interests : [] },
  } as State
}

// ---------- IndexedDB (one record holds the whole planner) ----------

const DB = 'next-period'
const STORE = 'kv'
const KEY = 'state'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbGet(): Promise<unknown> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbSet(value: State): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// ---------- Store ----------

export type SaveStatus = 'loading' | 'saved' | 'saving' | 'memory'

export interface Store {
  get: () => State
  set: (fn: (s: State) => State) => void
  replace: (s: State) => void
  status: () => SaveStatus
  subscribe: (fn: () => void) => () => void
}

export function createStore(initial: State, opts: { persist: boolean }): Store {
  let state = initial
  let status: SaveStatus = opts.persist ? 'loading' : 'memory'
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  const channel = opts.persist && 'BroadcastChannel' in window ? new BroadcastChannel(DB) : null
  let timer: number | undefined

  const save = () => {
    if (!opts.persist || status === 'memory') return
    status = 'saving'
    window.clearTimeout(timer)
    timer = window.setTimeout(async () => {
      try {
        await idbSet(state)
        status = 'saved'
        channel?.postMessage('changed')
      } catch {
        status = 'memory'
      }
      emit()
    }, 250)
  }

  const store: Store = {
    get: () => state,
    status: () => status,
    set(fn) {
      state = fn(state)
      save()
      emit()
    },
    replace(s) {
      state = s
      save()
      emit()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }

  if (opts.persist) {
    const load = async () => {
      try {
        const raw = await idbGet()
        if (raw) state = normalize(raw)
        status = 'saved'
      } catch {
        status = 'memory'
      }
      emit()
    }
    load()
    // Another tab saved: pick up its copy so the two never overwrite each other.
    if (channel) channel.onmessage = () => load()
    window.addEventListener('beforeunload', () => {
      if (status === 'saving') idbSet(state)
    })
  }
  return store
}

export const StoreContext = createContext<Store | null>(null)

export function useStoreApi(): Store {
  const s = useContext(StoreContext)
  if (!s) throw new Error('StoreContext missing')
  return s
}

export function usePlanner(): [State, Store['set']] {
  const store = useStoreApi()
  const state = useSyncExternalStore(store.subscribe, store.get)
  return [state, store.set]
}

export function useSaveStatus(): SaveStatus {
  const store = useStoreApi()
  return useSyncExternalStore(store.subscribe, store.status)
}
