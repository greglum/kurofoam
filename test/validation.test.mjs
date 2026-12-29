import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { buildDocsOutputs } from '../scripts/emit-docs.mjs'
import { ROLES, assertExactKeys } from '../scripts/lib/model.mjs'
import { validateSource } from '../scripts/lib/validate.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const BASE_SOURCE = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))
const cloneSource = () => structuredClone(BASE_SOURCE)

test('validateSource passes on canonical tokens/source.json', () => {
  assert.doesNotThrow(() => validateSource(cloneSource()))
})

test('validateSource rejects malformed hex literal', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.primary = '#12345'
  assert.throws(() => validateSource(s), /Invalid hex/)
})

test('validateSource rejects missing required color role', () => {
  const s = cloneSource()
  delete s.surfaces.slate.dark.aiSubtle
  assert.throws(() => validateSource(s), /Invalid hex.*aiSubtle/)
})

test('validateSource rejects failing AA body text contrast (< 4.5:1)', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.mutedForeground = '#9ca8a4'
  assert.throws(() => validateSource(s), /< 4\.5:1/)
})

test('validateSource rejects failing High Contrast AAA text contrast (< 7.0:1)', () => {
  const s = cloneSource()
  s.surfaces.slate.lightHighContrast.primary = '#3f7d77'
  assert.throws(() => validateSource(s), /< 7:1/)
})

test('validateSource checks surface status roles against the editorial grounds', () => {
  const s = cloneSource()
  // Editorial ink still passes on this muted ground; the Oceanic success role does not.
  s.editorial.roles.muted.lightHighContrast = '#cecece'
  assert.throws(() => validateSource(s), /editorial on oceanic\.lightHighContrast: success .* on muted/)
  const r = cloneSource()
  r.editorial.display.maxPx = r.editorial.display.minPx * 4
  assert.throws(() => validateSource(r), /must not scale in proportion/)
  // Fractional sizes whose products differ only by float rounding.
  Object.assign(r.editorial, { viewportPx: { min: 320, max: 900 }, display: { ...r.editorial.display, minPx: 35.2, maxPx: 99 } })
  assert.throws(() => validateSource(r), /must not scale in proportion/)
})

test('validateSource rejects failing AA control border contrast (< 3.0:1)', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.input = '#e0e6e4'
  assert.throws(() => validateSource(s), /< 3:1/)
})

test('validateSource rejects failing hover button contrast (dangerForeground on dangerHover)', () => {
  const s = cloneSource()
  s.surfaces.slate.light.dangerHover = '#f2a19b'
  assert.throws(() => validateSource(s), /dangerForeground.*dangerHover/)
})

test('validateSource rejects failing subtle semantic surface contrast', () => {
  const s = cloneSource()
  s.surfaces.oceanic.dark.successSubtle = '#77c299'
  assert.throws(() => validateSource(s), /successSubtle/)
})

test('validateSource rejects failing visualization chart contrast', () => {
  const s = cloneSource()
  s.surfaces.slate.light.chart5 = '#dce3e6'
  assert.throws(() => validateSource(s), /chart5/)
})

test('validateSource rejects chart series that color-blind readers cannot tell apart', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.chart3 = s.surfaces.oceanic.light.warning
  s.surfaces.oceanic.light.chart5 = s.surfaces.oceanic.light.warm
  assert.throws(() => validateSource(s), /chart3 and chart5 are .* apart/)
})

test('validateSource rejects invalid cubic-bezier motion curve', () => {
  const s = cloneSource()
  s.motion.easeCalm = [0.22, 1]
  assert.throws(() => validateSource(s), /4 control points/)

  const outOfRange = cloneSource()
  outOfRange.motion.easeCalm = [1.1, 0, 0.36, 1]
  assert.throws(() => validateSource(outOfRange), /x1\/x2 must be in \[0, 1\]/)
})

test('validateSource rejects missing scale keys, wrong types, u16 overflows, and bad elevation', () => {
  const missingSpace = cloneSource()
  delete missingSpace.space['4']
  assert.throws(() => validateSource(missingSpace), /space\.4/)

  const stringFocus = cloneSource()
  stringFocus.border.focusWidth = '2'
  assert.throws(() => validateSource(stringFocus), /border\.focusWidth/)

  const zeroHairline = cloneSource()
  zeroHairline.border.hairline = 0
  assert.throws(() => validateSource(zeroHairline), /border\.hairline/)

  const hugeDuration = cloneSource()
  hugeDuration.motion.durationBaseMs = 65536
  assert.throws(() => validateSource(hugeDuration), /motion\.durationBaseMs/)

  const badShadow = cloneSource()
  badShadow.elevation.light.sm = '0 2px invalid'
  assert.throws(() => validateSource(badShadow), /Missing rgb/)

  const emptyShadowLayer = cloneSource()
  emptyShadowLayer.elevation.light.sm = '0 1px 2px rgb(0 0 0 / 0.1), '
  assert.throws(() => validateSource(emptyShadowLayer), /Empty layer/)

  const negBlurShadow = cloneSource()
  negBlurShadow.elevation.light.sm = '0 1px -2px rgb(0 0 0 / 0.1)'
  assert.throws(() => validateSource(negBlurShadow), /Negative shadow blur/)

  const zeroFont = cloneSource()
  zeroFont.density.comfortable.fontSizeBodyPx = 0
  assert.throws(() => validateSource(zeroFont), /density\.comfortable\.fontSizeBodyPx/)
})

test('validateSource rejects unknown keys in every object the emitters iterate', () => {
  const plant = (path) => {
    const s = cloneSource()
    path.reduce((node, key) => node[key], s).extra = 1
    return s
  }
  const paths = [
    [[], /Token source keys do not match.*unknown or repeated: \[extra\]/],
    [['meta'], /meta keys/],
    [['space'], /space keys/],
    [['radius'], /radius keys/],
    [['border'], /border keys/],
    [['density'], /density keys/],
    [['density', 'compact'], /density\.compact keys/],
    [['typography'], /typography keys/],
    [['typography', 'weights'], /typography\.weights keys/],
    [['typography', 'scale'], /typography\.scale keys/],
    [['typography', 'scale', 'md'], /typography\.scale\.md keys/],
    [['motion'], /motion keys/],
    [['elevation', 'dark'], /elevation\.dark keys/],
    [['breakpoints'], /breakpoints keys/],
    [['zIndex'], /zIndex keys/],
    [['surfaces'], /surfaces keys/],
    [['surfaces', 'slate'], /surfaces\.slate keys/],
    [['surfaces', 'slate', 'dark'], /slate\.dark keys/],
  ]
  for (const [path, message] of paths) assert.throws(() => validateSource(plant(path)), message)

  const missingMeta = cloneSource()
  delete missingMeta.meta.rustCrate
  assert.throws(() => validateSource(missingMeta), /meta\.rustCrate/)

  const noTracking = cloneSource()
  delete noTracking.typography.scale.md.letterSpacingEm
  assert.doesNotThrow(() => validateSource(noTracking))
})

test('assertExactKeys rejects a role table that misses, invents, or repeats a role', () => {
  assert.doesNotThrow(() => assertExactKeys([...ROLES].reverse(), ROLES, 'table'))
  assert.throws(() => assertExactKeys(ROLES.slice(1), ROLES, 'table'), /table keys do not match \(missing: \[background\];/)
  assert.throws(() => assertExactKeys([...ROLES, 'glow'], ROLES, 'table'), /unknown or repeated: \[glow\]/)
  assert.throws(() => assertExactKeys([...ROLES, 'ring'], ROLES, 'table'), /unknown or repeated: \[ring\]/)
})

test('buildDocsOutputs fails loudly when DESIGN.md or its color-table markers are missing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'kurofoam-docs-'))
  try {
    assert.throws(() => buildDocsOutputs(BASE_SOURCE, dir), /ENOENT.*DESIGN\.md/)
    writeFileSync(join(dir, 'DESIGN.md'), '# Design\n<!-- generated:color-table:start -->\n')
    assert.throws(() => buildDocsOutputs(BASE_SOURCE, dir), /DESIGN\.md must contain .*start --> \(found\).*end --> \(missing\)/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
