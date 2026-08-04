import { fileURLToPath, URL } from 'node:url'
import type { Connect } from 'vite'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

/** Dev/preview: /studio and /rinkside → their index.html (MPA has no implicit directory index). */
const MPA_ENTRIES = ['studio', 'rinkside'] as const

function mpaEntryRewrite(): import('vite').Plugin {
  const rewrite: Connect.NextHandleFunction = (req, res, next) => {
    const raw = req.url ?? ''
    const q = raw.indexOf('?')
    const pathname = q === -1 ? raw : raw.slice(0, q)
    const search = q === -1 ? '' : raw.slice(q)
    for (const entry of MPA_ENTRIES) {
      if (pathname === `/${entry}`) {
        res.statusCode = 302
        res.setHeader('Location', `/${entry}/${search}`)
        res.end()
        return
      }
      if (pathname === `/${entry}/`) {
        req.url = `/${entry}/index.html${search}`
        break
      }
    }
    next()
  }
  return {
    name: 'mpa-entry-rewrite',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

export default defineConfig({
  plugins: [svelte(), mpaEntryRewrite()],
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
        // `/` is the landing page; Studio and Rinkside are their own entries.
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        studio: fileURLToPath(new URL('./studio/index.html', import.meta.url)),
        rinkside: fileURLToPath(new URL('./rinkside/index.html', import.meta.url)),
      },
    },
  },
})
