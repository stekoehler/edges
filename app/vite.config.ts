import { fileURLToPath, URL } from 'node:url'
import type { Connect } from 'vite'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

/** Dev/preview: /studio, /rinkside and /open → their index.html (MPA has no implicit directory index). */
const MPA_ENTRIES = ['studio', 'rinkside', 'open'] as const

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

/**
 * Desktop (Tauri) build flavour, set by `EDGES_TARGET=desktop`. Two reasons it exists:
 *
 * 1. A desktop app that opens on the marketing landing page is absurd — it should be Studio and
 *    nothing else.
 * 2. Rinkside is the commercial tier (see LICENSING.md). Shipping its source inside a freely
 *    distributed binary would blur the boundary E5 calls architectural. Excluding the entry keeps
 *    it out by construction rather than by policy.
 *
 * It writes to its own `dist-desktop/` so a desktop build can never leave `dist/` in a
 * Studio-only state that a later deploy might pick up. Unset (the default, and what CI and
 * Cloudflare run) is unchanged: all three entries into `dist/`.
 */
const DESKTOP = process.env.EDGES_TARGET === 'desktop'

export default defineConfig({
  plugins: [svelte(), mpaEntryRewrite()],
  resolve: {
    alias: {
      '@data': fileURLToPath(new URL('../data', import.meta.url)),
      // Desktop swaps the one platform-specific module in the storage seam. WKWebView has no
      // File System Access API, so the browser backend cannot work there. Everything else in
      // nativeFile.ts — permissions, atomic write, error translation, mock handles — is shared,
      // because it all works through the FileSystemFileHandle interface.
      //
      // Capability is decided by what gets imported at build time, never by an `if (isTauri)`
      // branch (R4). A web build cannot reach the Tauri bridge because it does not contain it.
      ...(DESKTOP
        ? {
            './filePickerBackend': fileURLToPath(
              new URL('./src/lib/document/storage/filePickerBackend.desktop.ts', import.meta.url),
            ),
          }
        : {}),
    },
  },
  server: {
    fs: { allow: ['..'] },
  },
  build: {
    outDir: DESKTOP ? 'dist-desktop' : 'dist',
    rollupOptions: {
      input: DESKTOP
        ? { studio: fileURLToPath(new URL('./studio/index.html', import.meta.url)) }
        : {
            // `/` is the landing page; Studio, Rinkside and the receive surface are their own
            // entries. `/open` is web-only — the desktop app is handed files by the OS and has no
            // use for a page whose job is to get bytes across a navigation.
            main: fileURLToPath(new URL('./index.html', import.meta.url)),
            studio: fileURLToPath(new URL('./studio/index.html', import.meta.url)),
            rinkside: fileURLToPath(new URL('./rinkside/index.html', import.meta.url)),
            open: fileURLToPath(new URL('./open/index.html', import.meta.url)),
          },
    },
  },
})
