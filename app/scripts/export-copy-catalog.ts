/**
 * Export user-facing copy for review.
 * Run: cd app && npx vite-node scripts/export-copy-catalog.ts
 *
 * Outputs:
 *   docs/copy/COPY_CATALOG.tsv  — edit in spreadsheet (proposed_replacement column)
 *   docs/copy/COPY_CATALOG.md   — grouped by surface for reading
 */

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = join(__dirname, '..')
const repoRoot = join(appRoot, '..')
const srcRoot = join(appRoot, 'src')
const outDir = join(repoRoot, 'docs', 'copy')

type CopyKind =
  | 'attribute'
  | 'button'
  | 'config'
  | 'dialog'
  | 'heading'
  | 'hint'
  | 'label'
  | 'menu'
  | 'placeholder'
  | 'template-text'

interface CopyRow {
  id: string
  surface: string
  kind: CopyKind
  source: string
  line: number
  text: string
}

const ATTR_RE =
  /\b(placeholder|title|aria-label|aria-description|confirmLabel|cancelLabel|alt|label)=["']([^"']+)["']/g
const BIND_ATTR_RE =
  /\b(placeholder|title|aria-label|confirmLabel|cancelLabel)=\{[`'"]([^`'"]+)[`'"]\}/g
const CONFIG_STRING_RE = /\b(label|description|message|hint|title|confirmLabel|cancelLabel):\s*['"]([^'"]+)['"]/g
const TEMPLATE_TEXT_RE = />\s*([^<{][^<{}]{1,120}?)\s*</g
const MENU_ITEM_RE = /class="menu-item[^"]*"[^>]*>([^<]+)</g

const HINT_BLOCK_RE =
  /class="(context-form-hint|lead|config-note|empty|place-hint|notes-hint|warn-block|resolved|field-tag)"[^>]*>([^<]+)</g
const HEADING_RE = /<h[1-3][^>]*>([^<]+)<\/h[1-3]>/g
const STRING_LITERAL_RE = /['"]([^'"]{6,200})['"]/g

const STUDIO_MESSAGE_KEYS =
  /(message|label|title|hint|description|notice|confirmLabel|cancelLabel|placeholder|body)\s*[:=]/i

const SKIP_TEXT = new Set([
  '',
  '▾',
  '◀',
  '▶',
  '·',
  '—',
  '…',
  's',
  'm',
  'KB',
])

const SKIP_LINE_RE =
  /(console\.|import |export |from '|class:|--[a-z]|var\(--|#[0-9a-f]{3,8}|rgba?\(|url\(|bind:|onclick|onchange|type=|role=|id=|style=|class=active|display:|flex-|grid-|px|rem|vh|vw|\$derived|get\(|\.set\()/i

function inferSurface(relPath: string): string {
  const p = relPath.replace(/\\/g, '/')
  if (p.includes('WelcomeScreen')) return 'welcome'
  if (
    p.includes('ProgramMenu') ||
    p.includes('EditMenu') ||
    p.includes('StudioTopBar') ||
    p.includes('VersionHistory') ||
    p.includes('PaneLayoutSegment') ||
    p.includes('ProgramSegmentControl') ||
    p === 'App.svelte'
  )
    return 'chrome'
  if (p.includes('settingsShell') || p === 'lib/studio/settingsShell.ts') return 'settings-shell'
  if (p.includes('ThemeAppearanceDev')) return 'settings-dev'
  if (p.includes('ThemeAppearance') || p.includes('SettingsAppearance')) return 'settings-appearance'
  if (p.includes('settings/')) return 'settings'
  if (p.includes('ProgramSettings') || p.includes('ProgramNotes')) return 'context-program'
  if (p.includes('athlete/') || p.includes('AthletePane')) return 'context-athlete'
  if (p.includes('BuilderPane') || p.includes('design/')) return 'design'
  if (p.includes('ProtocolPanel') || p.includes('OptimizerAdvisor') || p.includes('ScoreForecast'))
    return 'protocol'
  if (
    p.includes('TrackTimeline') ||
    p.includes('Music') ||
    p.includes('Chapter') ||
    p.includes('Annotation') ||
    p.includes('NoteCreate')
  )
    return 'timeline'
  if (
    p.includes('PathDraw') ||
    p.includes('Rink') ||
    p.includes('ProgramMap') ||
    p.includes('IceCoverage') ||
    p.includes('Placement')
  )
    return 'rink'
  if (p.includes('ConfirmDialog') || p.includes('Dialog')) return 'dialog'
  if (p.includes('compliance/') || p.includes('Compliance')) return 'compliance'
  if (p.includes('governance/')) return 'governance'
  if (p.includes('lib/studio/shareExport') || p.includes('lib/studio/iceCoverage')) return 'engine-messages'
  if (p.includes('lib/studio/glyphRegistry')) return 'settings-glyphs'
  return 'other'
}

function inferKind(attrOrContext: string, text: string): CopyKind {
  if (attrOrContext === 'placeholder') return 'placeholder'
  if (attrOrContext === 'description' || attrOrContext === 'hint') return 'hint'
  if (attrOrContext === 'message' || attrOrContext === 'confirmLabel' || attrOrContext === 'cancelLabel')
    return 'dialog'
  if (attrOrContext === 'menu-item') return 'menu'
  if (attrOrContext === 'button') return 'button'
  if (attrOrContext === 'template') return 'template-text'
  if (attrOrContext === 'config') return 'config'
  if (attrOrContext === 'label' || attrOrContext === 'aria-label') return 'label'
  if (text.length < 24 && text === text.toUpperCase()) return 'heading'
  return 'attribute'
}

function shouldSkip(text: string): boolean {
  const t = text.trim()
  if (t.length < 2) return true
  if (SKIP_TEXT.has(t)) return true
  if (/^[\d.]+$/.test(t)) return true
  if (/^[^a-zA-Z]*$/.test(t)) return true
  if (/^(true|false|null|undefined)$/i.test(t)) return true
  if (/^[a-z][a-z0-9_-]*$/i.test(t) && t.length < 12 && !/\s/.test(t) && t === t.toLowerCase()) return true
  return false
}

function addRow(rows: CopyRow[], seen: Set<string>, row: Omit<CopyRow, 'id'>) {
  const key = `${row.source}:${row.line}:${row.text}`
  if (seen.has(key)) return
  seen.add(key)
  rows.push({ ...row, id: `C${String(rows.length + 1).padStart(4, '0')}` })
}

function scanMultilineBlocks(
  content: string,
  rel: string,
  surface: string,
  rows: CopyRow[],
  seen: Set<string>,
) {
  const relPath = `app/src/${rel}`
  const blockRe =
    /class="(context-form-hint|lead|config-note|empty|place-hint|notes-hint|warn-block)"[^>]*>([\s\S]*?)<\/p>/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(content))) {
    const text = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (shouldSkip(text)) continue
    const line = content.slice(0, m.index).split('\n').length
    addRow(rows, seen, {
      surface,
      kind: 'hint',
      source: relPath,
      line,
      text,
    })
  }

  const headingRe = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g
  while ((m = headingRe.exec(content))) {
    const text = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (shouldSkip(text)) continue
    const line = content.slice(0, m.index).split('\n').length
    addRow(rows, seen, {
      surface,
      kind: 'heading',
      source: relPath,
      line,
      text,
    })
  }

  const simplePRe = /<p>([^<]{8,})<\/p>/g
  while ((m = simplePRe.exec(content))) {
    const text = m[1].replace(/\s+/g, ' ').trim()
    if (shouldSkip(text)) continue
    const line = content.slice(0, m.index).split('\n').length
    addRow(rows, seen, {
      surface,
      kind: 'hint',
      source: relPath,
      line,
      text,
    })
  }

  const ternaryRe = /\? ['"]([^'"]+)['"] : ['"]([^'"]+)['"]/g
  while ((m = ternaryRe.exec(content))) {
    const line = content.slice(0, m.index).split('\n').length
    for (const text of [m[1], m[2]]) {
      if (shouldSkip(text)) continue
      addRow(rows, seen, {
        surface,
        kind: 'button',
        source: relPath,
        line,
        text,
      })
    }
  }
}

function scanFile(absPath: string, rows: CopyRow[], seen: Set<string>) {
  const rel = relative(srcRoot, absPath).replace(/\\/g, '/')
  const surface = inferSurface(rel)
  const content = readFileSync(absPath, 'utf8')
  const lines = content.split('\n')

  if (rel.endsWith('.svelte')) {
    scanMultilineBlocks(content, rel, surface, rows, seen)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNo = i + 1
    if (SKIP_LINE_RE.test(line) && !ATTR_RE.test(line) && !CONFIG_STRING_RE.test(line)) continue

    for (const re of [ATTR_RE, BIND_ATTR_RE]) {
      re.lastIndex = 0
      let m: RegExpExecArray | null
      while ((m = re.exec(line))) {
        const [, attr, text] = m
        if (shouldSkip(text)) continue
        addRow(rows, seen, {
          surface,
          kind: inferKind(attr, text),
          source: `app/src/${rel}`,
          line: lineNo,
          text,
        })
      }
    }

    CONFIG_STRING_RE.lastIndex = 0
    let cm: RegExpExecArray | null
    while ((cm = CONFIG_STRING_RE.exec(line))) {
      const [, key, text] = cm
      if (shouldSkip(text)) continue
      addRow(rows, seen, {
        surface,
        kind: inferKind(key, text),
        source: `app/src/${rel}`,
        line: lineNo,
        text,
      })
    }

    if (rel.endsWith('.svelte')) {
      HINT_BLOCK_RE.lastIndex = 0
      let hm: RegExpExecArray | null
      while ((hm = HINT_BLOCK_RE.exec(line))) {
        const text = hm[2].replace(/\s+/g, ' ').trim()
        if (shouldSkip(text)) continue
        addRow(rows, seen, {
          surface,
          kind: 'hint',
          source: `app/src/${rel}`,
          line: lineNo,
          text,
        })
      }

      HEADING_RE.lastIndex = 0
      let hm2: RegExpExecArray | null
      while ((hm2 = HEADING_RE.exec(line))) {
        const text = hm2[1].replace(/\s+/g, ' ').trim()
        if (shouldSkip(text)) continue
        addRow(rows, seen, {
          surface,
          kind: 'heading',
          source: `app/src/${rel}`,
          line: lineNo,
          text,
        })
      }

      MENU_ITEM_RE.lastIndex = 0
      let mm: RegExpExecArray | null
      while ((mm = MENU_ITEM_RE.exec(line))) {
        const text = mm[1].replace(/\s+/g, ' ').trim()
        if (shouldSkip(text)) continue
        addRow(rows, seen, {
          surface,
          kind: 'menu',
          source: `app/src/${rel}`,
          line: lineNo,
          text,
        })
      }

      if (
        /<button\b/i.test(line) &&
        !line.includes('class="chip"') &&
        !line.includes('design-segment')
      ) {
        TEMPLATE_TEXT_RE.lastIndex = 0
        let bt: RegExpExecArray | null
        while ((bt = TEMPLATE_TEXT_RE.exec(line))) {
          let text = bt[1].replace(/\s+/g, ' ').trim()
          text = text.replace(/\{[^}]+\}/g, '').trim()
          if (shouldSkip(text)) continue
          addRow(rows, seen, {
            surface,
            kind: 'button',
            source: `app/src/${rel}`,
            line: lineNo,
            text,
          })
        }
      }
    }

    if (rel.endsWith('.ts') && STUDIO_MESSAGE_KEYS.test(line) && !line.includes('import ')) {
      STRING_LITERAL_RE.lastIndex = 0
      let sm: RegExpExecArray | null
      while ((sm = STRING_LITERAL_RE.exec(line))) {
        const text = sm[1]
        if (shouldSkip(text)) continue
        if (text.includes('${') || text.includes('docs/') || text.includes('app/')) continue
        addRow(rows, seen, {
          surface,
          kind: 'config',
          source: `app/src/${rel}`,
          line: lineNo,
          text,
        })
      }
    }
  }
}

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name)
    const st = statSync(abs)
    if (st.isDirectory()) {
      if (name === 'generated' || name === 'node_modules') continue
      walk(abs, files)
    } else if (/\.(svelte|ts)$/.test(name) && !name.endsWith('.test.ts')) {
      files.push(abs)
    }
  }
  return files
}

function tsvEscape(s: string): string {
  return `"${s.replace(/"/g, '""').replace(/\t/g, ' ').replace(/\r?\n/g, ' ↵ ')}"`
}

function buildTsv(rows: CopyRow[]): string {
  const header = ['id', 'surface', 'kind', 'source', 'line', 'text', 'reviewed', 'proposed_replacement']
  const lines = [header.join('\t')]
  for (const r of rows) {
    lines.push(
      [r.id, r.surface, r.kind, r.source, String(r.line), tsvEscape(r.text), '', ''].join('\t'),
    )
  }
  return lines.join('\n') + '\n'
}

function buildMd(rows: CopyRow[]): string {
  const bySurface = new Map<string, CopyRow[]>()
  for (const r of rows) {
    const list = bySurface.get(r.surface) ?? []
    list.push(r)
    bySurface.set(r.surface, list)
  }

  const surfaceOrder = [
    'welcome',
    'chrome',
    'context-athlete',
    'context-program',
    'design',
    'protocol',
    'rink',
    'timeline',
    'settings-shell',
    'settings',
    'settings-appearance',
    'settings-dev',
    'settings-glyphs',
    'compliance',
    'dialog',
    'governance',
    'engine-messages',
    'other',
  ]

  const parts: string[] = [
    '# EDGES copy catalog',
    '',
    `*Generated ${new Date().toISOString().slice(0, 10)} by \`app/scripts/export-copy-catalog.ts\`. Do not hand-edit — regenerate after code changes.*`,
    '',
    '**Review workflow:** edit `COPY_CATALOG.tsv` in a spreadsheet (`proposed_replacement` column), then apply in source. Re-run export to verify drift.',
    '',
    `**Total strings:** ${rows.length}`,
    '',
  ]

  for (const surface of surfaceOrder) {
    const list = bySurface.get(surface)
    if (!list?.length) continue
    parts.push(`## ${surface} (${list.length})`, '')
    parts.push('| ID | Kind | Source | Text |')
    parts.push('|----|------|--------|------|')
    for (const r of list) {
      const text = r.text.replace(/\|/g, '\\|').replace(/\n/g, ' ')
      parts.push(`| ${r.id} | ${r.kind} | \`${r.source}:${r.line}\` | ${text} |`)
    }
    parts.push('')
  }

  return parts.join('\n')
}

const rows: CopyRow[] = []
const seen = new Set<string>()
const files = walk(srcRoot).sort()

for (const file of files) {
  scanFile(file, rows, seen)
}

rows.sort((a, b) => a.surface.localeCompare(b.surface) || a.source.localeCompare(b.source) || a.line - b.line)

mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'COPY_CATALOG.tsv'), buildTsv(rows))
writeFileSync(join(outDir, 'COPY_CATALOG.md'), buildMd(rows))

const bySurface = rows.reduce<Record<string, number>>((acc, r) => {
  acc[r.surface] = (acc[r.surface] ?? 0) + 1
  return acc
}, {})

console.log(`[SUCCESS]: exported ${rows.length} strings to docs/copy/`)
for (const [surface, count] of Object.entries(bySurface).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${surface}: ${count}`)
}
