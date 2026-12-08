import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { CanvasError, merge, pull } from './canvas'
import { isoDate } from './dates'
import { useSaveStatus, useStoreApi } from './store'

export interface SyncApi {
  sync: (opts?: { quiet?: boolean }) => Promise<{ added: number; updated: number } | null>
  syncing: boolean
}

const SyncCtx = createContext<SyncApi | null>(null)
/** null outside the app (the landing demo has no Canvas). */
export const useSync = () => useContext(SyncCtx)

const STALE = 20 * 60_000

export function SyncProvider({ children }: { children: ReactNode }) {
  const store = useStoreApi()
  const status = useSaveStatus()
  const [syncing, setSyncing] = useState(false)
  const busy = useRef(false)

  const sync = useCallback<SyncApi['sync']>(async () => {
    const c = store.get().canvas
    if (!c || busy.current || (c.mode === 'token' ? !c.token : !c.feedUrl)) return null
    busy.current = true
    setSyncing(true)
    try {
      const pulled = await pull(c, isoDate(new Date()))
      let result = { added: 0, updated: 0 }
      store.set((s) => {
        if (!s.canvas) return s // disconnected while we were waiting
        const r = merge(s, pulled)
        result = { added: r.added, updated: r.updated }
        return { ...r.state, canvas: { ...s.canvas, lastSync: new Date().toISOString(), lastError: undefined } }
      })
      return result
    } catch (e) {
      const msg = e instanceof CanvasError ? e.message : 'Sync failed. Try again in a minute.'
      store.set((s) => (s.canvas ? { ...s, canvas: { ...s.canvas, lastError: msg } } : s))
      return null
    } finally {
      busy.current = false
      setSyncing(false)
    }
  }, [store])

  // Sync when the app opens, when you come back to the tab, and every 20 minutes while it's open.
  useEffect(() => {
    if (status === 'loading') return
    const maybe = () => {
      const c = store.get().canvas
      if (!c || document.visibilityState !== 'visible' || !navigator.onLine) return
      if (!c.lastSync || Date.now() - new Date(c.lastSync).getTime() > STALE) sync({ quiet: true })
    }
    maybe()
    const t = window.setInterval(maybe, 60_000)
    document.addEventListener('visibilitychange', maybe)
    window.addEventListener('online', maybe)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', maybe)
      window.removeEventListener('online', maybe)
    }
  }, [status, store, sync])

  return <SyncCtx.Provider value={{ sync, syncing }}>{children}</SyncCtx.Provider>
}

/** "just now", "4 min ago", "2 h ago", "Dec 3" */
export function ago(iso: string, now = Date.now()): string {
  const m = Math.round((now - new Date(iso).getTime()) / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
