import assert from 'node:assert/strict'

export const toKebab = (value) => value.replace(/([A-Z])/g, '-$1').toLowerCase()
export const toSnake = (value) => value.replace(/([A-Z])/g, '_$1').toLowerCase()

export const SURFACES = ['oceanic', 'slate']

export const MODES = [
  { key: 'light', slug: 'light', isDark: false, isHighContrast: false },
  { key: 'dark', slug: 'dark', isDark: true, isHighContrast: false },
  { key: 'lightHighContrast', slug: 'light-hc', isDark: false, isHighContrast: true },
  { key: 'darkHighContrast', slug: 'dark-hc', isDark: true, isHighContrast: true },
]

export const CHART_ROLES = ['chart1', 'chart2', 'chart3', 'chart4', 'chart5']

export const ROLES = [
  'background',
  'panel',
  'surface',
  'muted',
  'elevated',
  'foreground',
  'mutedForeground',
  'border',
  'borderStrong',
  'input',
  'primary',
  'primaryHover',
  'primaryForeground',
  'primarySubtle',
  'accent',
  'accentHover',
  'accentForeground',
  'accentSubtle',
  'ring',
  'success',
  'successForeground',
  'successSubtle',
  'warning',
  'warningForeground',
  'warningSubtle',
  'danger',
  'dangerHover',
  'dangerForeground',
  'dangerSubtle',
  'ai',
  'aiForeground',
  'aiSubtle',
  'warm',
  'warmForeground',
  'warmSubtle',
  ...CHART_ROLES,
]

// Roles the opt-in editorial style replaces. Its accent roles follow primary, so one teal does both jobs.
// Status, AI, warm, and chart roles stay with the surface.
export const EDITORIAL_ROLES = ROLES.slice(0, ROLES.indexOf('ring') + 1).filter((role) => !role.startsWith('accent'))
export const EDITORIAL_ACCENTS = ['accent', 'accentHover', 'accentForeground', 'accentSubtle']

// The palette a page sees with data-style="editorial" on the given surface and mode.
export function editorialPalette(source, surface, mode) {
  const palette = { ...source.surfaces[surface][mode] }
  for (const [role, modes] of Object.entries(source.editorial.roles)) palette[role] = modes[mode]
  for (const accent of EDITORIAL_ACCENTS) palette[accent] = palette[accent.replace('accent', 'primary')]
  return palette
}

// Fluid tracking is X em + Y vw, solved so it hits trackingAtMinEm at the narrowest viewport and
// trackingAtMaxEm at the widest. Returns null when type scales in proportion to the viewport (no solution).
export function solveFluidTracking({ minPx, maxPx, trackingAtMinEm: a, trackingAtMaxEm: b }, { min, max }) {
  const [b1, b2] = [min / 100, max / 100]
  const det = minPx * b2 - maxPx * b1
  if (Math.abs(det) <= 1e-6 * minPx * b2) return null
  const x = (a * minPx * b2 - b * maxPx * b1) / det
  const y = (minPx * b * maxPx - maxPx * a * minPx) / det
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}

// A hand-kept table that misses or repeats a key would silently drop or double generated output.
export function assertExactKeys(actual, expected, label) {
  const missing = expected.filter((key) => !actual.includes(key))
  const unexpected = actual.filter((key, i) => !expected.includes(key) || actual.indexOf(key) !== i)
  assert.ok(
    missing.length === 0 && unexpected.length === 0,
    `${label} keys do not match (missing: [${missing.join(', ')}]; unknown or repeated: [${unexpected.join(', ')}])`,
  )
}
