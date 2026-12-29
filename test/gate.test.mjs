import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { CdpClient, launchPageCdp } from '../scripts/lib/cdp.mjs'
import { createKurofoamInitScript } from '../web/index.mjs'

const WEB = resolve(import.meta.dirname, '../web')

// The only blocks each shipped stylesheet may open at its top level. A new stylesheet has to be listed here.
const TOP_LEVEL = {
  'kurofoam.css': ['@layer kurofoam.tokens'],
  'shadcn.css': ['@layer kurofoam.tokens', '@layer kurofoam.base'],
  [join('compat', 'shelfwake.css')]: ['@layer kurofoam.tokens'],
  'components.css': ['@layer kurofoam.base', '@layer kurofoam.components'],
  'patterns.css': ['@layer kurofoam.components'],
  'editorial.css': ['@layer kurofoam.components'],
  'editorial-tokens.css': ['@layer kurofoam.tokens'],
  'font.css': ['@font-face'],
  'tailwind.css': ['@theme inline'],
}

test('every shipped stylesheet stays in its layers, with no !important and no transition: all', () => {
  const sheets = readdirSync(WEB, { recursive: true }).filter((file) => file.endsWith('.css'))
  assert.deepEqual(sheets.toSorted(), Object.keys(TOP_LEVEL).toSorted())
  for (const file of sheets) {
    const css = readFileSync(join(WEB, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.doesNotMatch(css, /!\s*important/i, `web/${file} uses !important`)
    assert.doesNotMatch(css, /transition(?:-property)?\s*:[^;}]*(?<![\w-])all(?![\w-])/i, `web/${file} transitions all properties`)
    const topLevel = new Set()
    let depth = 0
    let prelude = ''
    for (const ch of css) {
      if (ch === '{') {
        if (depth === 0) topLevel.add(prelude.trim())
        depth++
      } else if (ch === '}') {
        depth = Math.max(0, depth - 1)
        prelude = ''
      } else if (depth === 0) {
        prelude = ch === ';' ? '' : prelude + ch
      }
    }
    assert.deepEqual([...topLevel], TOP_LEVEL[file], `web/${file} opens a block outside its layers`)
  }
})

test('init script follows the OS color scheme only while the theme is system', () => {
  const script = createKurofoamInitScript({ syncDarkClass: true })
  const darkClass = (osDark, stored) => {
    let dark
    vm.runInNewContext(script, {
      localStorage: { getItem: () => JSON.stringify(stored) },
      matchMedia: (query) => ({ matches: osDark && query === '(prefers-color-scheme: dark)' }),
      document: {
        documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle: (_name, force) => (dark = force) } },
      },
    })
    return dark
  }
  assert.equal(darkClass(true, { theme: 'system' }), true)
  assert.equal(darkClass(false, { theme: 'system' }), false)
  assert.equal(darkClass(true, { theme: 'light' }), false)
})

test('a DevTools command fails instead of hanging when the socket closes or never answers', { timeout: 5000 }, async () => {
  const socket = () => Object.assign(new EventTarget(), { readyState: WebSocket.OPEN, send() {} })
  const closing = socket()
  const pending = new CdpClient(closing).send('Page.enable')
  closing.dispatchEvent(new Event('close'))
  await assert.rejects(pending, /closed the DevTools connection/)
  await assert.rejects(new CdpClient(socket(), 20).send('Page.enable'), /Page\.enable timed out after 20ms/)
})

test('a failed browser launch does not leave the browser running', { timeout: 10000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kurofoam-launch-'))
  let pid
  try {
    // Announces a DevTools address that refuses connections, then stays alive.
    const browser = join(dir, 'browser')
    writeFileSync(browser, `#!/bin/sh\necho $$ > '${dir}/pid'\necho 'DevTools listening on ws://127.0.0.1:1/devtools/browser/x' >&2\nexec sleep 60\n`)
    chmodSync(browser, 0o755)
    await assert.rejects(launchPageCdp(browser, dir))
    await assert.rejects(launchPageCdp(join(dir, 'missing'), dir), /ENOENT/, 'a binary that cannot start is a normal failure')
    pid = Number(readFileSync(join(dir, 'pid'), 'utf8'))
    const alive = () => {
      try {
        return process.kill(pid, 0)
      } catch {
        return false
      }
    }
    for (let i = 0; i < 100 && alive(); i++) await new Promise((r) => setTimeout(r, 20))
    assert.equal(alive(), false, 'The browser process outlived the failed launch')
    pid = undefined
  } finally {
    if (pid) process.kill(pid, 'SIGKILL')
    rmSync(dir, { recursive: true, force: true })
  }
})
