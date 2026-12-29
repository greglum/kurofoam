import assert from 'node:assert/strict'
import { VISION_TYPES, contrastRatio, parseCssRgbColor, parseCssShadowList, perceivedDistance } from './color.mjs'
import { CHART_ROLES, EDITORIAL_ROLES, MODES, ROLES, SURFACES, assertExactKeys, editorialPalette } from './model.mjs'

const GROUNDS = ['background', 'panel', 'surface', 'muted', 'elevated']
const INK_ROLES = [
  'foreground',
  'mutedForeground',
  'primary',
  'accent',
  'success',
  'warning',
  'danger',
  'ai',
  'warm',
]
const CONTROL_ROLES = ['input', 'ring']
const PAIR_ROLES = [
  ['primaryForeground', 'primary'],
  ['primaryForeground', 'primaryHover'],
  ['accentForeground', 'accent'],
  ['accentForeground', 'accentHover'],
  ['successForeground', 'success'],
  ['warningForeground', 'warning'],
  ['dangerForeground', 'danger'],
  ['dangerForeground', 'dangerHover'],
  ['aiForeground', 'ai'],
  ['warmForeground', 'warm'],
]
const SUBTLE_PAIRS = [
  ['primary', 'primarySubtle'],
  ['accent', 'accentSubtle'],
  ['success', 'successSubtle'],
  ['warning', 'warningSubtle'],
  ['danger', 'dangerSubtle'],
  ['ai', 'aiSubtle'],
  ['warm', 'warmSubtle'],
]

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const present = (value, label) => assert.ok(isObject(value), `Missing ${label}`)

// Value checks run before the key check so a missing key keeps its own message; the key check then rejects unknown keys.
function checkShape(value, label, spec) {
  present(value, label)
  for (const [key, check] of Object.entries(spec)) check(value[key], `${label}.${key}`)
  assertExactKeys(Object.keys(value), Object.keys(spec), label)
}
const shape = (spec) => (value, label) => checkShape(value, label, spec)
const each = (keys, check) => Object.fromEntries(keys.map((key) => [key, check]))

const u16 = (min = 0) => (value, label) =>
  assert.ok(Number.isInteger(value) && value >= min && value <= 65535, `${label} must be an integer in ${min}..65535`)
const text = (value, label) =>
  assert.ok(typeof value === 'string' && value.trim().length > 0, `${label} must be non-empty string`)
const pattern = (regex, rule) => (value, label) => assert.match(value ?? '', regex, `${label} must be ${rule}`)
const positive = (value, label) =>
  assert.ok(typeof value === 'number' && Number.isFinite(value) && value > 0, `${label} must be > 0`)
const finite = (value, label) => assert.ok(typeof value === 'number' && Number.isFinite(value), `${label} must be finite`)
const weight = (value, label) =>
  assert.ok(Number.isInteger(value) && value >= 100 && value <= 900, `${label} must be integer in 100..900`)
const css = (parse) => (value, label) => {
  assert.ok(typeof value === 'string', `Missing ${label}`)
  parse(value)
}

function easing(curve, label) {
  assert.ok(Array.isArray(curve) && curve.length === 4, `${label} must have 4 control points`)
  for (const num of curve) assert.ok(typeof num === 'number' && Number.isFinite(num), `Invalid point in ${label}`)
  assert.ok(curve[0] >= 0 && curve[0] <= 1 && curve[2] >= 0 && curve[2] <= 1, `${label} x1/x2 must be in [0, 1]`)
}

function scaleEntry(entry, label) {
  present(entry, label)
  // letterSpacingEm is optional and reads as 0.
  checkShape({ letterSpacingEm: 0, ...entry }, label, { sizePx: positive, lineHeight: positive, letterSpacingEm: finite })
}

const hex = pattern(/^#[0-9a-f]{6}$/i, 'a #rrggbb hex color')

// Fluid type grows from minPx at the narrowest viewport to maxPx at the widest.
function fluidType(entry, label) {
  checkShape(entry, label, { ...each(['minPx', 'maxPx', 'lineHeight'], positive), ...each(['trackingAtMinEm', 'trackingAtMaxEm'], finite) })
  assert.ok(entry.minPx < entry.maxPx, `${label}.minPx must be below maxPx`)
}

function viewportRange(range, label) {
  checkShape(range, label, { min: u16(1), max: u16(1) })
  assert.ok(range.min < range.max, `${label}.min must be below max`)
}

// The one strict boundary: emitters iterate these objects, so each must hold exactly these keys.
const SOURCE_SHAPE = {
  meta: shape({
    ...each(['name', 'package', 'swiftModule', 'rustCrate'], text),
    version: pattern(/^\d+\.\d+\.\d+$/, 'semver'),
    prefix: pattern(/^[a-z][a-z0-9-]*$/, 'lowercase slug'),
    displayFont: text,
  }),
  space: shape(each(['0', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16'], u16())),
  radius: shape(each(['none', 'xs', 'sm', 'md', 'lg', 'xl', 'editorial', 'pill'], u16())),
  border: shape({ hairline: u16(1), focusWidth: u16(2), focusOffset: u16() }),
  density: shape(
    each(
      ['comfortable', 'compact'],
      shape({
        fontSizeBodyPx: u16(10),
        rowPadYPx: u16(),
        cardPadPx: u16(4),
        controlPadYPx: u16(2),
        controlPadXPx: u16(4),
        controlHeightPx: u16(24),
        tableHeadHeightPx: u16(20),
        tableCellPadYPx: u16(2),
      }),
    ),
  ),
  typography: shape({
    ...each(['display', 'ui', 'prose', 'mono'], text),
    weights: shape(each(['regular', 'medium', 'semibold', 'bold'], weight)),
    scale: shape(each(['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', 'display'], scaleEntry)),
  }),
  motion: shape({
    ...each(['durationInstantMs', 'durationFastMs', 'durationBaseMs', 'durationSlowMs'], u16()),
    ...each(['easeCalm', 'easeOut'], easing),
  }),
  elevation: shape(
    each(['light', 'dark'], shape({ ...each(['sm', 'md', 'lg'], css(parseCssShadowList)), scrim: css(parseCssRgbColor) })),
  ),
  breakpoints: shape(each(['sm', 'md', 'lg', 'xl'], u16(1))),
  zIndex: shape(each(['base', 'sticky', 'popover', 'modal', 'toast'], u16())),
  // The editorial style replaces the ground, ink, and action roles on either surface.
  editorial: shape({
    viewportPx: viewportRange,
    display: fluidType,
    roles: shape(each(EDITORIAL_ROLES, shape(each(MODES.map((mode) => mode.key), hex)))),
  }),
  // Palettes get their hex, role, contrast, and chart checks in validateSource.
  surfaces: shape(each(SURFACES, shape(each(MODES.map((mode) => mode.key), present)))),
}

export function collectContrastMetrics(palette, isHC) {
  const textMin = isHC ? 7.0 : 4.5
  const ctrlMin = isHC ? 4.5 : 3.0
  const textEntries = []
  const controlEntries = []

  for (const bg of GROUNDS) {
    for (const fg of INK_ROLES) textEntries.push({ fg, bg, ratio: contrastRatio(palette[fg], palette[bg]) })
    for (const ctrl of CONTROL_ROLES) controlEntries.push({ fg: ctrl, bg, ratio: contrastRatio(palette[ctrl], palette[bg]) })
  }
  if (isHC) {
    for (const bg of ['background', 'panel', 'surface']) {
      controlEntries.push({ fg: 'borderStrong', bg, ratio: contrastRatio(palette.borderStrong, palette[bg]) })
    }
  }
  for (const [fg, bg] of PAIR_ROLES) {
    textEntries.push({ fg, bg, ratio: contrastRatio(palette[fg], palette[bg]) })
  }
  for (const [ink, subtleBg] of SUBTLE_PAIRS) {
    for (const fg of ['foreground', ink]) {
      textEntries.push({ fg, bg: subtleBg, ratio: contrastRatio(palette[fg], palette[subtleBg]) })
    }
  }
  for (const chartRole of CHART_ROLES) {
    for (const bg of ['background', 'surface']) {
      controlEntries.push({ fg: chartRole, bg, ratio: contrastRatio(palette[chartRole], palette[bg]) })
    }
  }

  return {
    textMin,
    ctrlMin,
    minTextContrastWcag: Number(Math.min(...textEntries.map((e) => e.ratio)).toFixed(2)),
    minControlContrastWcag: Number(Math.min(...controlEntries.map((e) => e.ratio)).toFixed(2)),
    textEntries,
    controlEntries,
  }
}

// Closest chart pair per vision type. Series identity needs 15 in normal vision and 8 under dichromacy (OKLab x 100).
export function collectChartSeparation(palette) {
  const pairs = CHART_ROLES.flatMap((a, i) => CHART_ROLES.slice(i + 1).map((b) => [a, b]))
  return VISION_TYPES.map((vision) => {
    const ranked = pairs.map((pair) => ({ pair, distance: perceivedDistance(...pair.map((r) => palette[r]), vision) }))
    const closest = ranked.sort((x, y) => x.distance - y.distance)[0]
    return { vision, min: vision === 'normal' ? 15 : 8, ...closest }
  })
}

export function validateSource(source) {
  assert.ok(isObject(source), 'Token source must be an object')
  for (const [section, check] of Object.entries(SOURCE_SHAPE)) check(source[section], section)
  assertExactKeys(Object.keys(source), Object.keys(SOURCE_SHAPE), 'Token source')

  // Size growing in proportion to the viewport leaves the em + vw tracking equation without a solution.
  const { display, viewportPx } = source.editorial
  assert.ok(display.minPx * viewportPx.max !== display.maxPx * viewportPx.min, 'editorial.display must not scale in proportion to viewportPx')

  for (const surfaceName of SURFACES) {
    for (const { key: mode, isHighContrast } of MODES) {
      const palette = source.surfaces[surfaceName][mode]
      for (const role of ROLES) {
        assert.match(
          palette[role] ?? '',
          /^#[0-9a-f]{6}$/i,
          `Invalid hex for ${surfaceName}.${mode}.${role}: ${palette[role]}`,
        )
      }
      assertExactKeys(Object.keys(palette), ROLES, `${surfaceName}.${mode}`)
      checkPalette(palette, `${surfaceName}.${mode}`, isHighContrast)
      // Status and chart roles stay with the surface, so they must also hold on the editorial grounds.
      checkPalette(editorialPalette(source, surfaceName, mode), `editorial on ${surfaceName}.${mode}`, isHighContrast)
    }
  }
}

function checkPalette(palette, label, isHighContrast) {
  const metrics = collectContrastMetrics(palette, isHighContrast)
  for (const [entries, min] of [[metrics.textEntries, metrics.textMin], [metrics.controlEntries, metrics.ctrlMin]]) {
    for (const entry of entries) {
      assert.ok(
        entry.ratio >= min,
        `${label}: ${entry.fg} (${palette[entry.fg]}) on ${entry.bg} (${palette[entry.bg]}) is ${entry.ratio.toFixed(2)}:1 < ${min}:1`,
      )
    }
  }
  for (const { vision, min, pair, distance } of collectChartSeparation(palette)) {
    assert.ok(distance >= min, `${label}: ${pair.join(' and ')} are ${distance.toFixed(1)} apart in ${vision} vision < ${min}`)
  }
}
