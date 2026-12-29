import { EDITORIAL_ACCENTS, EDITORIAL_ROLES, toKebab } from './lib/model.mjs'

// Opt-in editorial style: fluid type tokens on :root, plus ground, ink, and action roles under data-style="editorial".
const round = (n) => Number(n.toFixed(4))
const rem = (px) => `${round(px / 16)}rem`
const shortHex = (hex) => (/^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/i.test(hex) ? `#${hex[1]}${hex[3]}${hex[5]}` : hex)

// Size grows linearly with the viewport between the two widths, in rem so a larger browser font still applies.
function fluidSize({ minPx, maxPx }, { min, max }) {
  const slope = (maxPx - minPx) / (max - min)
  return `clamp(${rem(minPx)},${rem(minPx - slope * min)} + ${round(slope * 100)}vw,${rem(maxPx)})`
}

// Tracking tightens as the type grows. Solve X em + Y vw so it hits each end, then clamp in em.
function fluidTracking({ minPx, maxPx, trackingAtMinEm: a, trackingAtMaxEm: b }, { min, max }) {
  const [b1, b2] = [min / 100, max / 100]
  const det = minPx * b2 - maxPx * b1
  const x = (a * minPx * b2 - b * maxPx * b1) / det
  const y = (minPx * b * maxPx - maxPx * a * minPx) / det
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)]
  return `clamp(${round(lo)}em,${round(x)}em ${y < 0 ? '-' : '+'} ${round(Math.abs(y))}vw,${round(hi)}em)`
}

function buildEditorialScaleVars(source) {
  const { viewportPx, display } = source.editorial
  const vars = []
  for (const [name, spec] of [['display', display]]) {
    vars.push(
      `--kf-ed-${name}-size:${fluidSize(spec, viewportPx)};`,
      `--kf-ed-${name}-leading:${spec.lineHeight};`,
      `--kf-ed-${name}-tracking:${fluidTracking(spec, viewportPx)};`,
    )
  }
  return '  ' + vars.join('')
}

const EDITORIAL = '[data-style="editorial"]'

function buildEditorialRoleRules(source, adaptiveSelectors, aliases) {
  const roles = EDITORIAL_ROLES.map((role) => {
    const m = source.editorial.roles[role]
    const pair = (l, d) => `light-dark(${shortHex(l)},${shortHex(d)})`
    return `--${toKebab(role)}:var(--_h,${pair(m.lightHighContrast, m.darkHighContrast)}) var(--_s,${pair(m.light, m.dark)});`
  })
  for (const accent of EDITORIAL_ACCENTS) roles.push(`--${toKebab(accent)}:var(--${toKebab(accent.replace('accent', 'primary'))});`)
  // Fine lines instead of shadows: cards keep a hairline and a small radius.
  const adaptive = [
    '--kf-card-radius:var(--kf-radius-md);',
    '--kf-tile-radius:var(--kf-radius-sm);',
    '--kf-card-shadow:0 0 #0000;',
    '--kf-card-elevated-shadow:0 0 #0000;',
    '--kf-card-elevated-border:var(--border-strong);',
  ]
  return [
    `${EDITORIAL},${EDITORIAL} :is([data-surface],[data-contrast]){`,
    '  ' + roles.join(''),
    aliases,
    '}',
    `${EDITORIAL},${EDITORIAL} :is(${adaptiveSelectors}){`,
    '  ' + adaptive.join(''),
    '}',
  ]
}

// Kept out of web/kurofoam.css, which has a byte budget every page pays for. web/editorial.css imports it.
export function buildEditorialCss(source, adaptiveSelectors, aliases) {
  return [
    '/* Generated from tokens/source.json. */',
    '@layer kurofoam.tokens,kurofoam.base,kurofoam.components;',
    '@layer kurofoam.tokens{',
    ':root{',
    buildEditorialScaleVars(source),
    '}',
    ...buildEditorialRoleRules(source, adaptiveSelectors, aliases),
    '}',
    '',
  ].join('\n')
}
