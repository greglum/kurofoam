import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { checkText, loadVocabulary } from '../bin/source-check.mjs'
import { kurofoamDesignLintPreset } from '../web/design-lint.preset.mjs'
import { applyKurofoamTheme, readKurofoamTheme } from '../web/index.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const vocabulary = loadVocabulary()
const found = (text, file) => checkText(text, file, vocabulary).map((f) => `${f.line} ${f.rule} ${f.found}`)

// A nested element: it is never document.documentElement, so applyKurofoamTheme treats it as non-root.
function mockElement(attributes = {}, classNames = []) {
  const attrs = new Map(Object.entries(attributes))
  const classes = new Set(classNames)
  return {
    attrs,
    classes,
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
    getAttribute: (k) => attrs.get(k) ?? null,
    classList: {
      remove: (...ks) => ks.forEach((k) => classes.delete(k)),
      toggle: (k, force) => (force ? classes.add(k) : classes.delete(k)),
      contains: (k) => classes.has(k),
    },
  }
}

function withDarkSystem(run) {
  const previous = globalThis.window
  globalThis.window = { matchMedia: () => ({ matches: true }) }
  try {
    run()
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
}

test('syncDarkClass does not turn a nested element dark from the OS when it has no theme of its own', () => {
  withDarkSystem(() => {
    const bare = mockElement()
    applyKurofoamTheme(bare, { density: 'compact', syncDarkClass: true })
    assert.deepEqual([...bare.classes], [], 'a density update must not add .dark')

    const consumerDark = mockElement({}, ['dark'])
    applyKurofoamTheme(consumerDark, { density: 'compact', syncDarkClass: true })
    assert.deepEqual([...consumerDark.classes], ['dark'], 'a .dark the app set itself is left alone')

    const cleared = mockElement({ 'data-theme': 'dark' }, ['dark'])
    applyKurofoamTheme(cleared, { theme: null, syncDarkClass: true })
    assert.deepEqual([...cleared.classes], [], 'clearing the theme hands the element back to its parent')
    assert.equal(cleared.attrs.has('data-theme'), false)

    const system = mockElement({ 'data-theme': 'system' })
    applyKurofoamTheme(system, { density: 'compact', syncDarkClass: true })
    assert.deepEqual([...system.classes], ['dark'], 'an element that asks for the system theme still follows the OS')
  })
})

test('applyKurofoamTheme changes nothing when any value is invalid', () => {
  const el = mockElement({ 'data-surface': 'oceanic', 'data-kurofoam-theme': 'dark' }, ['design-theme-dark'])
  assert.throws(() => applyKurofoamTheme(el, { surface: 'slate', theme: 'bogus' }), /Unsupported Kurofoam theme: bogus/)
  assert.throws(() => applyKurofoamTheme(el, { theme: 'light', density: 'tiny' }), /Unsupported Kurofoam density: tiny/)
  assert.deepEqual(Object.fromEntries(el.attrs), { 'data-surface': 'oceanic', 'data-kurofoam-theme': 'dark' })
  assert.deepEqual([...el.classes], ['design-theme-dark'])
})

test('readKurofoamTheme reports the theme the stylesheet applies when markup sets more than one', () => {
  const el = mockElement({ 'data-theme': '', 'data-kurofoam-theme': 'light' }, ['design-theme-dark'])
  assert.equal(readKurofoamTheme(el).theme, 'dark', 'an empty value sets nothing, and dark beats light as in kurofoam.css')
})

test('design-lint preset never emits a region whose actions have no action contract', () => {
  const footer = '@/ui/dialog#DialogFooter'
  const withoutButton = kurofoamDesignLintPreset({ buttons: ['@/ui/button#Button'], dialogFooter: footer })
  assert.equal(Object.hasOwn(withoutButton, 'regions'), false)
  assert.deepEqual(withoutButton.buttons, ['@/ui/button#Button'])

  const withButton = kurofoamDesignLintPreset({ button: '@/ui/button#Button', buttons: ['@/ui/icon#IconButton'], dialogFooter: footer })
  assert.deepEqual(withButton.regions[footer].actions, ['@/ui/button#Button'])
  assert.deepEqual(Object.keys(withButton.actions), ['@/ui/button#Button'])
})

test('source check waivers need a reason on the same line and do not leak to the next line', () => {
  const cases = [
    ['a file waiver with no reason is not a waiver', 'a.ts', '// kurofoam-ignore-file:\nexport const sky = "#6c95d9"', ['2 raw-color #6c95d9']],
    ['a trailing waiver covers only its own line', 'a.css', '.a { color: #111111; } /* kurofoam-ignore: print ink */\n.b { color: #222222; }', ['2 raw-color #222222']],
    ['a waiver comment on its own line covers the next line', 'a.css', '.a {\n  /* kurofoam-ignore: print ink */\n  color: #111111;\n}', []],
    ['a JSX waiver comment on its own line covers the next line', 'a.tsx', '{/* kurofoam-ignore: brand art */}\n<p style={{ color: "#111111" }} />', []],
    ['a script waiver comment in HTML covers the next line', 'a.html', '<script>\n// kurofoam-ignore: canvas ink\nconst ink = "#111111"\n</script>', []],
  ]
  for (const [message, file, text, expected] of cases) assert.deepEqual(found(text, file), expected, message)
})

test('source check does not read accept="image/*" as the start of a comment', () => {
  const text = '<input type="file" accept="image/*" />\n<p style={{ color: "#123456" }} />\n{/* note */}'
  assert.deepEqual(found(text, 'a.tsx'), ['2 raw-color #123456'])
})

test('source check does not report ids, paths, selectors, issue numbers, or run-time names', () => {
  const clean = [
    ['a.tsx', 'const tone = `kf-badge-solid-${t}`'],
    ['a.tsx', 'const pad = `var(--kf-space-${n})`'],
    ['a.ts', "document.querySelector('#add')"],
    ['a.css', '#facade { color: var(--primary); }'],
    ['a.tsx', '<p>Fixed in (#123)</p>'],
    ['a.html', '<div id="kf-root"></div>'],
    ['a.ts', "import { Button } from './kf-button'"],
    ['a.vue', '<style>\n:root { --sky: #6c95d9; }\n</style>'],
    ['a.html', '<style>\n:root { --sky: #6c95d9; }\n</style>'],
    ['a.scss', '.x { padding: $kf-space-4; }'],
    ['a.ts', "el.className = 'kf-badge-' + tone"],
    ['a.css', '.a { color: inherit/* #f00 */ }'],
    ['a.tsx', '<a href="/issues/123">\n  #123\n</a>'],
    ['a.ts', 'class Bag { #bad = 1; #add (x) { return this.#bad } }'],
  ]
  for (const [file, text] of clean) assert.deepEqual(found(text, file), [], text)

  const stillReported = [
    ['a.tsx', 'const tone = `kf-hero ${t}`', ['1 unknown-class kf-hero']],
    ['a.tsx', 'const tone = `kf-chip-${t}`', ['1 unknown-class kf-chip-']],
    ['a.tsx', 'const pad = `var(--kf-bogus-${n})`', ['1 unknown-token --kf-bogus-']],
    ['a.html', '<span class="kf-badge-solid-"></span>', ['1 unknown-class kf-badge-solid-']],
    ['a.html', '<span class="kf-badge-solid-$"></span>', ['1 unknown-class kf-badge-solid-']],
    ['a.css', '.kf-badge-solid-{&:hover{opacity:0.8}}', ['1 unknown-class kf-badge-solid-']],
    ['a.html', '<div class="kf-cardDanger"></div>', ['1 unknown-class kf-cardDanger']],
    ['a.tsx', '<input accept={`image/*`} /><b className="kf-bogus" />{/* next */}', ['1 unknown-class kf-bogus']],
    ['a.tsx', '<div style={{ border: "1px solid #333" }} />', ['1 raw-color #333']],
    ['a.html', '<i style="border: SOLID thin #333"></i>', ['1 raw-color #333']],
    ['a.tsx', '<div style={{ background: "linear-gradient(to right, #111, #000)" }} />', ['1 raw-color #111', '1 raw-color #000']],
    ['a.css', '.x { padding: var(--kf-space-); }', ['1 unknown-token --kf-space-']],
    ['a.html', '<p style="color: #333">Fixed in #123</p>', ['1 raw-color #333']],
    ['a.html', '<div style="background:linear-gradient(#123,var(--background))"></div>', ['1 raw-color #123']],
    ['a.css', '.x { padding: var(--kf-space-7); }', ['1 unknown-token --kf-space-7']],
    ['a.ts', "chart.fill('#add')", ['1 raw-color #add']],
    ['a.css', '#facade { color: #facade; }', ['1 raw-color #facade']],
    ['a.scss', '.x { @include tint(#add) { opacity: 1; } }', ['1 raw-color #add']],
    ['a.tsx', 'const ink = "#123"', ['1 raw-color #123']],
    ['a.vue', '<style>\n.x { color: #6c95d9; }\n</style>\n<script>\nconst sky = "#6c95d9"\n</script>', ['2 raw-color #6c95d9', '5 raw-color #6c95d9']],
  ]
  for (const [file, text, expected] of stillReported) assert.deepEqual(found(text, file), expected, text)
})

test('kurofoam check says which named files it skipped, and counts each file once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kurofoam-cli-'))
  const run = (...args) => spawnSync(process.execPath, [resolve(ROOT, 'bin/kurofoam.mjs'), ...args], { encoding: 'utf8', cwd: dir })
  try {
    writeFileSync(join(dir, 'a.rs'), 'fn main() {}\n')
    writeFileSync(join(dir, 'b.css'), '.x { color: #123456; }\n')

    const unsupported = run('check', 'a.rs')
    assert.equal(unsupported.status, 2, 'an unsupported file alone is not a pass')
    assert.match(unsupported.stderr, /Skipped a\.rs: not a supported file type/)
    const mixed = run('check', 'b.css', 'a.rs')
    assert.equal(mixed.status, 1, 'the supported file is still checked')
    assert.match(mixed.stderr, /Skipped a\.rs/)
    assert.match(mixed.stdout, /^1 finding\(s\) in 1 file\(s\)\.$/m)

    const overlapping = run('check', '.', 'b.css', './b.css')
    assert.equal(overlapping.status, 1)
    assert.match(overlapping.stdout, /^1 finding\(s\) in 1 file\(s\)\.$/m)

    for (const args of [['--help'], ['check', '--help'], ['check', '.', '-h']]) {
      const help = run(...args)
      assert.equal(help.status, 0, args.join(' '))
      assert.match(help.stdout, /^Usage: kurofoam check/)
      assert.equal(help.stderr, '')
    }

    rmSync(join(dir, 'b.css'))
    for (const name of ['c.mts', 'd.cts', 'e.cjs']) writeFileSync(join(dir, name), 'export const ink = "#123456"\n')
    assert.match(run('check', '.').stdout, /^3 finding\(s\) in 3 file\(s\)\.$/m, '.mts, .cts, and .cjs files are checked')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
