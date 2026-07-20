/**
 * Smoke test: open sample program, click Design Expression tab, report console errors.
 * Run: npx vite-node scripts/expression-tab-smoke.mjs (with dev server up)
 */
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const PORT = Number(process.env.VITE_PORT ?? 4173)
const URL = `http://localhost:${PORT}/`
const DEBUG_PORT = Number(process.env.DEBUG_PORT ?? 9333)
const USER_DATA = process.env.CHROME_USER_DATA ?? `/tmp/edges-chrome-${DEBUG_PORT}`
const CHROME =
  process.env.CHROME_PATH ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

let msgId = 0
const pending = new Map()

function cdpSend(ws, method, params = {}) {
  const id = ++msgId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}

async function main() {
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${USER_DATA}`,
      '--window-size=1400,900',
      URL,
    ],
    { stdio: 'ignore' },
  )

  const errors = []
  try {
    await sleep(2500)
    const tabs = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`).then((r) => r.json())
    const page = tabs.find((t) => t.type === 'page' && t.url.startsWith('http'))
    if (!page?.webSocketDebuggerUrl) {
      console.error('[FAIL] No debuggable page tab')
      process.exit(1)
    }

    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve)
      ws.addEventListener('error', reject)
    })

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')
        errors.push(`[console.${msg.params.type}] ${text}`)
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails
        const text = d.exception?.description ?? d.text ?? 'exception'
        errors.push(`[exception] ${text}`)
      }
    })

    await cdpSend(ws, 'Runtime.enable')
    await cdpSend(ws, 'Page.enable')

    // Open sample program from welcome screen
    const boot = await cdpSend(ws, 'Runtime.evaluate', {
      expression: `
        (async () => {
          const sample = [...document.querySelectorAll('button')].find((b) => /open sample/i.test(b.textContent ?? ''))
          if (sample) {
            sample.click()
            for (let i = 0; i < 40; i++) {
              await new Promise((r) => setTimeout(r, 250))
              if (document.querySelector('.builder-pane')) return 'studio'
            }
            return 'timeout'
          }
          if (document.querySelector('.builder-pane')) return 'already'
          return 'no-sample'
        })()
      `,
      awaitPromise: true,
      returnByValue: true,
    })
    console.log('[INFO] boot:', boot.result?.value)

    const before = await cdpSend(ws, 'Runtime.evaluate', {
      expression: `
        (() => {
          const tabs = [...document.querySelectorAll('.builder-pane .tabs button')]
          return tabs.map((b) => ({ text: b.textContent?.trim(), active: b.classList.contains('active') }))
        })()
      `,
      returnByValue: true,
    })

    const click = await cdpSend(ws, 'Runtime.evaluate', {
      expression: `
        (() => {
          const btn = [...document.querySelectorAll('.builder-pane .tabs button')].find((b) => /expression/i.test(b.textContent ?? ''))
          if (!btn) return { ok: false, reason: 'no button' }
          btn.click()
          return { ok: true }
        })()
      `,
      returnByValue: true,
    })

    await sleep(500)

    const after = await cdpSend(ws, 'Runtime.evaluate', {
      expression: `
        (() => {
          const tabs = [...document.querySelectorAll('.builder-pane .tabs button')]
          const active = tabs.find((b) => b.classList.contains('active'))?.textContent?.trim()
          const hasExprBuilder = !!document.querySelector('.builder-pane .expr-inline')
          const hasSegment = !!document.querySelector('.builder-pane .design-segment-control')
          return { active, hasExprBuilder, hasSegment, tabs: tabs.map((b) => b.textContent?.trim()) }
        })()
      `,
      returnByValue: true,
    })

    console.log('[INFO] tabs before:', JSON.stringify(before.result?.value))
    console.log('[INFO] click:', JSON.stringify(click.result?.value))
    console.log('[INFO] after:', JSON.stringify(after.result?.value))
    if (errors.length) {
      console.log('[INFO] console errors:', errors)
    }

    const active = after.result?.value?.active
    const mounted = after.result?.value?.hasExprBuilder || after.result?.value?.hasSegment
    if (active === 'Expression' && mounted) {
      console.log('[SUCCESS] Expression tab selected and builder mounted')
      process.exit(0)
    }
    console.error('[FAIL] Expression tab not active or builder missing', { active, mounted })
    process.exit(1)
  } finally {
    chrome.kill('SIGKILL')
  }
}

main().catch((e) => {
  console.error('[ERROR]', e)
  process.exit(1)
})
