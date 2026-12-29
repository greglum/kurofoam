import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { checkText, loadVocabulary } from '../bin/source-check.mjs'
import { validateUsage } from '../scripts/emit-agents.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')
const vocabulary = loadVocabulary()
const rules = (text, file) => checkText(text, file, vocabulary).map((f) => f.rule)

test('source check reports each planted violation', () => {
  const planted = [
    ['raw-color', 'a.css', '.x { color: #12ab9f; }'],
    ['raw-color', 'a.css', '.x { background: rgb(1 2 3 / 0.4); }'],
    ['raw-color', 'a.tsx', '<p style={{ color: "#fff" }} />'],
    ['raw-color', 'a.tsx', '<p className="bg-indigo-600 text-sm" />'],
    ['raw-color', 'a.swift', 'Text("Hi").foregroundStyle(.blue)'],
    ['raw-color', 'a.swift', 'let c = Color(red: 0.1, green: 0.2, blue: 0.3)'],
    ['transition-all', 'a.css', '.x { transition: all 1s; }'],
    ['uppercase', 'a.tsx', '<p className="text-xs uppercase tracking-wide" />'],
    ['side-stripe', 'a.css', '.x { border-left: 4px solid var(--primary); }'],
    ['gradient-text', 'a.tsx', '<h1 className="bg-clip-text" />'],
    ['hover-lift', 'a.tsx', '<a className="hover:-translate-y-1" />'],
    ['retired-name', 'a.html', '<div class="sw-card"></div>'],
    ['retired-name', 'a.swift', 'import Kuroform'],
    ['unknown-class', 'a.html', '<div class="kf-hero"></div>'],
    ['unknown-token', 'a.css', '.x { padding: var(--kf-space-7); }'],
  ]
  for (const [rule, file, text] of planted) assert.deepEqual(rules(text, file), [rule], text)
})

test('source check accepts system usage, definitions, plain numbers, and reasoned waivers', () => {
  const clean = [
    ['a.html', '<a class="kf-btn kf-btn-primary" href="#add">Add</a>'],
    ['a.css', '.x { color: var(--primary); padding: var(--kf-space-4); }'],
    ['a.css', ':root { --photo-sky: #6c95d9; }'],
    ['a.tsx', '<p>Issue #123 is fixed</p>'],
    ['a.ts', 'const label = "uppercase"'],
    ['a.css', '/* was #12ab9f */ .x { color: var(--primary); }'],
    ['a.css', '.x { color: #000; /* kurofoam-ignore: print ink */ }'],
    ['a.ts', '// kurofoam-ignore-file: photo palette data\nexport const sky = "#6c95d9"'],
    ['a.swift', 'Text("Hi").foregroundStyle(palette.primary)'],
  ]
  for (const [file, text] of clean) assert.deepEqual(rules(text, file), [], text)
  assert.deepEqual(rules('.x { color: #000; /* kurofoam-ignore: */ }', 'a.css'), ['raw-color'], 'a waiver needs a reason')
})

test('kurofoam check separates clean, findings, and could-not-check by exit code', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kurofoam-check-'))
  const run = (...args) => spawnSync(process.execPath, [resolve(ROOT, 'bin/kurofoam.mjs'), ...args], { encoding: 'utf8' })
  try {
    assert.equal(run('check', dir).status, 2, 'nothing to check is not a pass')
    writeFileSync(join(dir, 'a.css'), '.x { color: var(--primary); }')
    assert.equal(run('check', dir).status, 0)
    writeFileSync(join(dir, 'b.css'), '\n.x { color: #123456; }')
    const failed = run('check', dir)
    assert.equal(failed.status, 1)
    assert.match(failed.stdout, /b\.css:2 raw-color: #123456/)
    assert.equal(run('check', join(dir, 'missing')).status, 2)
    assert.equal(run().status, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('agent guide cannot drift from shipped classes and Swift API', () => {
  const usage = JSON.parse(read('agents/usage.json'))
  const css = read('web/components.css') + read('web/patterns.css') + read('web/editorial.css')
  const swift = read('Sources/Kurofoam/KurofoamModifiers.swift') + read('Sources/Kurofoam/Generated/KurofoamMetrics.swift')
  assert.doesNotThrow(() => validateUsage(usage, css, swift))
  assert.throws(() => validateUsage(usage, `${css} .kf-new {}`, swift), /Undocumented class \.kf-new/)
  assert.throws(() => validateUsage(usage, css.replaceAll('kf-facts', 'kf-gone'), swift), /missing class \.kf-facts/)
  assert.throws(() => validateUsage(usage, css, swift.replaceAll('kurofoamTint', 'gone')), /missing Swift API \.kurofoamTint/)
})

test('install instructions and package manifests carry the released version', () => {
  const { version } = JSON.parse(read('tokens/source.json')).meta
  const pins = ['README.md', 'docs/porting/web-react-tailwind.md', 'docs/porting/swiftui.md', 'docs/porting/rust-gpui-tauri.md'].flatMap((file) =>
    [...read(file).matchAll(/(?:kurofoam#v|from: "?|tag = "v)(\d+\.\d+\.\d+)/g)].map((m) => [file, m[1]]),
  )
  assert.ok(pins.length >= 6, 'expected install pins in every setup guide')
  const lock = JSON.parse(read('package-lock.json'))
  pins.push(
    ['package.json', JSON.parse(read('package.json')).version],
    ['package-lock.json', lock.version],
    ['package-lock.json root package', lock.packages[''].version],
    ['crates/kurofoam-tokens/Cargo.toml', read('crates/kurofoam-tokens/Cargo.toml').match(/^version = "([^"]+)"/m)?.[1]],
  )
  for (const [file, pin] of pins) assert.equal(pin, version, `${file} pins ${pin}`)
})
