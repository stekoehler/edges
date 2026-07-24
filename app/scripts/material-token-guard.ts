/** Fail if .svelte files reference material lighting tokens (sheen/specular/rim/gradient). */

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..', 'src')

/** Lighting tokens must only be consumed in materialShell.css */
const LIGHTING_TOKEN_RE =
  /--material-(chrome|paneHeader|paneBody|accent|overlay)-(sheen|specular|rim)|--material-(pane|accent)-gradient|--material-grain-/

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (name.endsWith('.svelte')) out.push(p)
  }
  return out
}

const violations: string[] = []
for (const file of walk(ROOT)) {
  const text = readFileSync(file, 'utf8')
  if (LIGHTING_TOKEN_RE.test(text)) {
    violations.push(file.replace(ROOT + '/', ''))
  }
}

if (violations.length) {
  throw new Error(`material-token-guard: lighting tokens in svelte:\n${violations.join('\n')}`)
}

const shellCss = readFileSync(join(import.meta.dirname, '..', 'src', 'lib', 'theme', 'materialShell.css'), 'utf8')
if (/:global\s*\(/.test(shellCss)) {
  throw new Error('material-token-guard: materialShell.css must not use :global() — imported via app.css, not Svelte')
}
if (!shellCss.includes(".studio-root[data-material-gradient='liquidGlass']")) {
  throw new Error(
    'material-token-guard: liquid glass selectors must gate on .studio-root[data-material-gradient]',
  )
}

console.log('[SUCCESS]: material-token-guard passed')
