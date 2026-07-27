import { fileURLToPath, URL } from 'node:url'
import type { Connect } from 'vite'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

/** Dev/preview: /rinkside → rinkside/index.html (MPA has no implicit directory index). */
function rinksideEntryRewrite(): import('vite').Plugin {
  const rewrite: Connect.NextHandleFunction = (req, res, next) => {
    const raw = req.url ?? ''
    const q = raw.indexOf('?')
    const pathname = q === -1 ? raw : raw.slice(0, q)
    const search = q === -1 ? '' : raw.slice(q)
    if (pathname === '/rinkside') {
      res.statusCode = 302
      res.setHeader('Location', `/rinkside/${search}`)
      res.end()
      return
    }
    if (pathname === '/rinkside/') {
      req.url = `/rinkside/index.html${search}`
    }
    next()
  }
  return {
    name: 'rinkside-entry-rewrite',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

export default defineConfig({
  plugins: [svelte(), rinksideEntryRewrite()],
  resolve: {
    alias: {
      '@data': fileURLToPath(new URL('../data', import.meta.url)),
    },
  },
  server: {
    fs: { allow: ['..'] },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        rinkside: fileURLToPath(new URL('./rinkside/index.html', import.meta.url)),
      },
    },
  },
})
