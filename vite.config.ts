import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { relay } from './server/relay.ts'

/** Runs the same relay as the Pages Function during `npm run dev` / `preview`. */
function devRelay(): Plugin {
  const mount = (server: { middlewares: { use: (...args: any[]) => void } }): void => {
    // Same as public/_redirects: /app/<page> serves the planner.
    server.middlewares.use((req: any, _res: any, next: () => void) => {
      if (/^\/app\/[\w-]+\/?(\?.*)?$/.test(req.url ?? '')) req.url = '/app/index.html'
      next()
    })
    server.middlewares.use('/api/relay', async (req, res) => {
      const url = new URL(req.originalUrl ?? req.url, `http://${req.headers.host}`)
      const headers = new Headers()
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
      const out = await relay(new Request(url, { method: req.method, headers }))
      res.statusCode = out.status
      out.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await out.arrayBuffer()))
    })
  }
  return { name: 'dev-relay', configureServer: mount, configurePreviewServer: mount }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devRelay()],
  build: {
    rollupOptions: {
      input: {
        site: resolve(import.meta.dirname, 'index.html'),
        app: resolve(import.meta.dirname, 'app/index.html'),
      },
    },
  },
})
