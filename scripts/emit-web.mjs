import { buildEditorialCss } from './emit-web-editorial.mjs'
import { buildJsTokens } from './emit-web-types.mjs'
import { parseCssRgbColor, parseCssShadowList, rgbaToHex8 } from './lib/color.mjs'
import { CHART_ROLES, ROLES, SURFACES, toKebab } from './lib/model.mjs'

const LIGHT_SEL = ':is([data-theme="light"],[data-kurofoam-theme="light"],[data-shelfwake-theme="light"],.design-theme-light)'
const DARK_SEL = ':is([data-theme="dark"],[data-kurofoam-theme="dark"],[data-shelfwake-theme="dark"],.design-theme-dark,.dark)'
const SYSTEM_SEL = ':is([data-theme="system"],[data-kurofoam-theme="system"],[data-shelfwake-theme="system"])'

const SHELFWAKE_V1_ROLES = [
  'background', 'panel', 'surface', 'muted', 'elevated', 'foreground', 'mutedForeground',
  'border', 'input', 'primary', 'primaryHover', 'primaryForeground', 'accent', 'accentForeground',
  'ring', 'success', 'successForeground', 'warning', 'warningForeground', 'danger',
  'dangerForeground', 'ai', 'aiForeground',
]
const shortHex = (hex) => (/^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/i.test(hex) ? `#${hex[1]}${hex[3]}${hex[5]}` : hex)

// Surface switches (--_k: Oceanic initial / --_o: Slate initial) compose cleanly with --_h / --_s contrast toggles.
// Trailing semicolons inside `{--_k: ;}` preserve CSS whitespace tokens verbatim under nested ancestors.
function formatSurfaceContrastVars(source, roles) {
  const o = source.surfaces.oceanic
  const s = source.surfaces.slate
  const pair = (lightHex, darkHex) => `light-dark(${shortHex(lightHex)},${shortHex(darkHex)})`
  return (
    '  ' +
    roles
      .map((role) => {
        const oStd = pair(o.light[role], o.dark[role])
        const oHc = pair(o.lightHighContrast[role], o.darkHighContrast[role])
        const sStd = pair(s.light[role], s.dark[role])
        const sHc = pair(s.lightHighContrast[role], s.darkHighContrast[role])
        // Identical values on both surfaces need no surface toggle.
        if (oStd === sStd && oHc === sHc) return `--${toKebab(role)}:var(--_h,${oHc}) var(--_s,${oStd});`
        if (oHc === sHc) return `--${toKebab(role)}:var(--_h,${oHc}) var(--_s,var(--_k,${oStd}) var(--_o,${sStd}));`
        return `--${toKebab(role)}:var(--_k,var(--_h,${oHc}) var(--_s,${oStd})) var(--_o,var(--_h,${sHc}) var(--_s,${sStd}));`
      })
      .join('')
  )
}

function buildCoreAliases() {
  const aliases = [
    ['card', 'surface'],
    ['destructive', 'danger'],
    ['destructive-hover', 'danger-hover'],
    ['destructive-foreground', 'danger-foreground'],
  ]
  return '  ' + aliases.map(([alias, role]) => `--${alias}:var(--${role});`).join('')
}

function formatDensityVars(entry) {
  return Object.entries(entry).map(([key, value]) => `--kf-${toKebab(key).replace(/-px$/, '')}:${value}px;`).join('')
}

function buildScaleLines(source) {
  const { space, radius, border, typography, motion, breakpoints, zIndex } = source
  const pairs = [
    ...Object.entries(space).map(([k, v]) => `--kf-space-${k}:${v}px;`),
    ...Object.entries(radius).map(([k, v]) => `--kf-radius-${k}:${v}px;`),
    `--kf-border-hairline:${border.hairline}px;`,
    `--kf-focus-width:${border.focusWidth}px;`,
    `--kf-focus-offset:${border.focusOffset}px;`,
    `--kf-duration-instant:${motion.durationInstantMs}ms;`,
    `--kf-duration-fast:${motion.durationFastMs}ms;`,
    `--kf-duration-base:${motion.durationBaseMs}ms;`,
    `--kf-duration-slow:${motion.durationSlowMs}ms;`,
    `--kf-ease-calm:cubic-bezier(${motion.easeCalm.join(',')});`,
    `--kf-ease-out:cubic-bezier(${motion.easeOut.join(',')});`,
    `--kf-font-display:${typography.display};`,
    `--kf-font-ui:${typography.ui};`,
    `--kf-font-prose:${typography.prose};`,
    `--kf-font-mono:${typography.mono};`,
    ...Object.entries(typography.weights).map(([k, v]) => `--kf-weight-${k}:${v};`),
    ...Object.entries(typography.scale).map(
      ([k, s]) => `--kf-text-${k}:${s.sizePx}px;--kf-leading-${k}:${s.lineHeight};--kf-tracking-${k}:${s.letterSpacingEm ?? 0}em;`,
    ),
    ...Object.entries(breakpoints).map(([k, v]) => `--kf-breakpoint-${k}:${v}px;`),
    ...Object.entries(zIndex).map(([k, v]) => `--kf-z-${k}:${v};`),
  ]
  return '  ' + pairs.join('')
}

function fmtShadowGeom(layer) {
  const px = (n) => (n === 0 ? '0' : `${n}px`)
  return `${layer.inset ? 'inset ' : ''}${px(layer.x)} ${px(layer.y)} ${px(layer.blur)}${layer.spread ? ` ${px(layer.spread)}` : ''}`
}

function pairElevationShadow(lightStr, darkStr) {
  const lLayers = parseCssShadowList(lightStr)
  const dLayers = parseCssShadowList(darkStr)
  const usedDark = new Set()
  const out = []
  for (let di = 0; di < dLayers.length; di++) {
    if (!dLayers[di].inset) continue
    usedDark.add(di)
    out.push(`${fmtShadowGeom(dLayers[di])} light-dark(transparent,${rgbaToHex8(dLayers[di].color)})`)
  }
  for (const l of lLayers) {
    const geom = fmtShadowGeom(l)
    const idx = dLayers.findIndex((d, i) => !usedDark.has(i) && fmtShadowGeom(d) === geom)
    const dCol = idx !== -1 ? (usedDark.add(idx), rgbaToHex8(dLayers[idx].color)) : 'transparent'
    out.push(`${geom} light-dark(${rgbaToHex8(l.color)},${dCol})`)
  }
  for (let di = 0; di < dLayers.length; di++) {
    if (!usedDark.has(di)) {
      out.push(`${fmtShadowGeom(dLayers[di])} light-dark(transparent,${rgbaToHex8(dLayers[di].color)})`)
    }
  }
  return out.join(',')
}

function buildElevationVars(source) {
  const { light, dark } = source.elevation
  const scrimL = rgbaToHex8(parseCssRgbColor(light.scrim))
  const scrimD = rgbaToHex8(parseCssRgbColor(dark.scrim))
  return [
    `  --kf-shadow-sm:${pairElevationShadow(light.sm, dark.sm)};`,
    `  --kf-shadow-md:${pairElevationShadow(light.md, dark.md)};`,
    `  --kf-shadow-lg:${pairElevationShadow(light.lg, dark.lg)};`,
    `  --kf-scrim:light-dark(${scrimL},${scrimD});`,
  ].join('\n')
}

const SURFACE_ADAPTIVE_VARS = [
  '--kf-card-radius:var(--_k,var(--kf-radius-xl)) var(--_o,var(--kf-radius-lg));',
  '--kf-tile-radius:var(--_k,var(--kf-radius-lg)) var(--_o,var(--kf-radius-md));',
  '--kf-card-shadow:var(--_k,var(--_l,var(--kf-shadow-sm)) var(--_d,0 0 #0000)) var(--_o,0 0 #0000);',
  '--kf-card-elevated-shadow:var(--_k,var(--_l,var(--kf-shadow-md)) var(--_d,0 0 #0000)) var(--_o,0 0 #0000);',
  '--kf-card-elevated-border:var(--_k,var(--border)) var(--_o,var(--border-strong));',
  '--kf-subtle-control-border:var(--_h,var(--border-strong)) var(--_s,transparent);',
]

// Drop whitespace CSS does not need. `--_x: ;` toggles rely on their space and stay intact.
function compactCss(css) {
  return css
    .replace(/\n {2}/g, '\n')
    .replaceAll(') var(--_', ')var(--_')
    .replaceAll(', ', ',')
    .replace(/:-?0em/g, ':0')
    .replace(/\{\n(?=--)/g, '{')
    .replace(/([^ ]);\n?\}/g, '$1}')
    .replace(/([:,(-])0\.(\d)/g, '$1.$2')
}

const ADAPTIVE_SEL = '[data-surface],[data-theme],[data-kurofoam-theme],[data-shelfwake-theme],[data-contrast],.dark,.design-theme-light,.design-theme-dark'

function buildKurofoamCss(source) {
  const cmp = source.density.compact
  const com = source.density.comfortable

  return compactCss([
    '/* Generated from tokens/source.json. */',
    '@layer kurofoam.tokens,kurofoam.base,kurofoam.components;',
    '@layer kurofoam.tokens{',
    ':root{',
    buildScaleLines(source),
    buildElevationVars(source),
    '}',
    `:root,[data-surface="oceanic"]{--_k:initial;--_o: ;}`,
    `[data-surface="slate"]{--_k: ;--_o:initial;}`,
    `:root,${SYSTEM_SEL}{color-scheme:light dark;--_l:initial;--_d: ;}`,
    `@media (prefers-color-scheme:dark){:root,${SYSTEM_SEL}{--_l: ;--_d:initial;}}`,
    `${LIGHT_SEL}{color-scheme:light;--_l:initial;--_d: ;}`,
    `${DARK_SEL}{color-scheme:dark;--_l: ;--_d:initial;}`,
    `:root,[data-contrast="normal"],[data-contrast="system"]{--_h: ;--_s:initial;}`,
    `@media (prefers-contrast:more){:root,[data-contrast="system"]{--_h:initial;--_s: ;}[data-contrast="normal"]{--_h: ;--_s:initial;}}`,
    `[data-contrast="more"]{--_h:initial;--_s: ;}`,
    `:root,[data-density="comfortable"]{${formatDensityVars(com)}}`,
    `[data-density="compact"]{${formatDensityVars(cmp)}}`,
    ':root,[data-surface],[data-contrast]{',
    formatSurfaceContrastVars(source, ROLES),
    buildCoreAliases(),
    '}',
    `:root,${ADAPTIVE_SEL}{`,
    '  ' + SURFACE_ADAPTIVE_VARS.join(''),
    '}',
    '@media (prefers-reduced-motion:reduce){:root{--kf-duration-instant:0ms;--kf-duration-fast:0ms;--kf-duration-base:0ms;--kf-duration-slow:0ms}}',
    '}',
    '',
  ].join('\n'))
}

// Tailwind and shadcn name the series chart-1 to chart-5.
const chartSlug = (role) => role.replace('chart', 'chart-')

function buildTailwindCss(source) {
  const colorLines = ROLES.filter((r) => !CHART_ROLES.includes(r)).map((role) => `  --color-${toKebab(role)}: var(--${toKebab(role)});`)
  colorLines.push(
    ...CHART_ROLES.map((role) => `  --color-${chartSlug(role)}: var(--${role});`),
    '  --color-card: var(--card);',
    '  --color-card-foreground: var(--foreground);',
    '  --color-popover: var(--elevated);',
    '  --color-popover-foreground: var(--foreground);',
    '  --color-secondary: var(--muted);',
    '  --color-secondary-foreground: var(--foreground);',
    '  --color-destructive: var(--destructive);',
    '  --color-destructive-hover: var(--destructive-hover);',
    '  --color-destructive-foreground: var(--destructive-foreground);',
  )
  const radiusLines = Object.keys(source.radius).map((k) => `  --radius-${k}: var(--kf-radius-${k});`)
  const spaceLines = Object.keys(source.space).map((k) => `  --spacing-kf-${k}: var(--kf-space-${k});`)
  return [
    '/* Generated by scripts/build.mjs. Import after `@import "tailwindcss";`. */',
    '@theme inline {',
    ...colorLines,
    '',
    ...radiusLines,
    '  --radius-card: var(--kf-card-radius);',
    '  --radius-tile: var(--kf-tile-radius);',
    '',
    ...spaceLines,
    '',
    '  --color-kf-accent: var(--kf-accent, var(--accent));',
    '  --color-scrim: var(--kf-scrim);',
    '  --color-card-elevated-border: var(--kf-card-elevated-border);',
    '  --color-subtle-control-border: var(--kf-subtle-control-border);',
    '',
    '  --font-display: var(--kf-font-display);',
    '  --font-sans: var(--kf-font-ui);',
    '  --font-prose: var(--kf-font-prose);',
    '  --font-mono: var(--kf-font-mono);',
    '',
    '  --shadow-sm: var(--kf-shadow-sm);',
    '  --shadow-md: var(--kf-shadow-md);',
    '  --shadow-lg: var(--kf-shadow-lg);',
    '  --shadow-card: var(--kf-card-shadow);',
    '  --shadow-card-elevated: var(--kf-card-elevated-shadow);',
    '',
    '  --ease-calm: var(--kf-ease-calm);',
    '  --ease-out: var(--kf-ease-out);',
    '}',
    '',
  ].join('\n')
}

function buildShadcnCss(source) {
  const kfAccent = formatSurfaceContrastVars(source, ['accent']).trim().replace('--accent:', '--kf-accent:')
  return [
    '/* Generated by scripts/build.mjs. Optional shadcn/ui variable bridge. */',
    '@layer kurofoam.tokens {',
    '  :root, [data-surface], [data-theme], [data-kurofoam-theme], [data-contrast], .dark {',
    '    --radius: var(--kf-radius-lg);',
    '    --card-foreground: var(--foreground);',
    '    --popover: var(--elevated);',
    '    --popover-foreground: var(--foreground);',
    '    --secondary: var(--muted);',
    '    --secondary-foreground: var(--foreground);',
    `    ${kfAccent}`,
    '    --accent: var(--muted);',
    '    --accent-foreground: var(--foreground);',
    ...CHART_ROLES.map((role) => `    --${chartSlug(role)}: var(--${role});`),
    '    --sidebar: var(--panel);',
    '    --sidebar-foreground: var(--foreground);',
    '    --sidebar-primary: var(--primary);',
    '    --sidebar-primary-foreground: var(--primary-foreground);',
    '    --sidebar-accent: var(--muted);',
    '    --sidebar-accent-foreground: var(--foreground);',
    '    --sidebar-border: var(--border);',
    '    --sidebar-ring: var(--ring);',
    '  }',
    '}',
    '',
    '/* Editorial: links take the editorial primary and menus keep the muted fill, in any import order. */',
    '@layer kurofoam.base {',
    '  [data-style="editorial"], [data-style="editorial"] :is([data-surface], [data-theme], [data-kurofoam-theme], [data-contrast], .dark) {',
    '    --kf-accent: var(--primary);',
    '    --accent: var(--muted);',
    '    --accent-foreground: var(--foreground);',
    '  }',
    '}',
    '',
  ].join('\n')
}

function buildShelfwakeCompatCss() {
  const swVars = [
    ...SHELFWAKE_V1_ROLES.map((r) => `  --sw-${toKebab(r)}: var(--${toKebab(r)});`),
    '  --sw-space-1: var(--kf-space-1); --sw-space-2: var(--kf-space-2); --sw-space-3: var(--kf-space-3);',
    '  --sw-space-4: var(--kf-space-4); --sw-space-5: var(--kf-space-5); --sw-space-6: var(--kf-space-6);',
    '  --sw-space-8: var(--kf-space-8); --sw-space-10: var(--kf-space-10); --sw-space-12: var(--kf-space-12);',
    '  --sw-space-16: var(--kf-space-16);',
    '  --sw-radius-xs: var(--kf-radius-xs); --sw-radius-sm: var(--kf-radius-sm); --sw-radius-md: var(--kf-radius-md);',
    '  --sw-radius-lg: var(--kf-radius-lg); --sw-radius-xl: var(--kf-radius-xl);',
    '  --sw-radius-editorial: var(--kf-radius-editorial); --sw-radius-pill: var(--kf-radius-pill);',
    '  --sw-duration-instant: var(--kf-duration-instant); --sw-duration-fast: var(--kf-duration-fast);',
    '  --sw-duration-base: var(--kf-duration-base); --sw-duration-slow: var(--kf-duration-slow);',
    '  --sw-ease-calm: var(--kf-ease-calm); --sw-ease-out: var(--kf-ease-out);',
    '  --sw-font-display: var(--kf-font-display); --sw-font-ui: var(--kf-font-ui);',
    '  --sw-font-prose: var(--kf-font-prose); --sw-font-mono: var(--kf-font-mono);',
    '  --sw-font-size-body: var(--kf-font-size-body); --sw-row-pad-y: var(--kf-row-pad-y);',
    '  --sw-card-pad: var(--kf-card-pad);',
    '  --sw-shadow-sm: var(--kf-shadow-sm); --sw-shadow-md: var(--kf-shadow-md);',
  ]
  return [
    '/* Deprecated Shelfwake v0.1 CSS compatibility shim. Prefer @greglum/kurofoam/css. */',
    '@import "../kurofoam.css";',
    '',
    '@layer kurofoam.tokens {',
    '  :root, [data-surface], [data-theme], [data-shelfwake-theme], [data-kurofoam-theme], [data-contrast], [data-density], .dark, .design-theme-light, .design-theme-dark {',
    ...swVars,
    '  }',
    '}',
    '',
  ].join('\n')
}

function buildScss(source) {
  const { border, density, typography, motion, breakpoints, zIndex, elevation } = source
  const lines = [
    '// Generated by scripts/build.mjs from tokens/source.json. Do not hand-edit.',
    ...Object.entries(source.space).map(([k, v]) => `$kf-space-${k}: ${v}px;`),
    ...Object.entries(source.radius).map(([k, v]) => `$kf-radius-${k}: ${v}px;`),
    `$kf-border-hairline: ${border.hairline}px;`,
    `$kf-focus-width: ${border.focusWidth}px;`,
    `$kf-focus-offset: ${border.focusOffset}px;`,
    `$kf-duration-instant: ${motion.durationInstantMs}ms;`,
    `$kf-duration-fast: ${motion.durationFastMs}ms;`,
    `$kf-duration-base: ${motion.durationBaseMs}ms;`,
    `$kf-duration-slow: ${motion.durationSlowMs}ms;`,
    `$kf-ease-calm: cubic-bezier(${motion.easeCalm.join(', ')});`,
    `$kf-ease-out: cubic-bezier(${motion.easeOut.join(', ')});`,
    `$kf-font-display: ${typography.display};`,
    `$kf-font-ui: ${typography.ui};`,
    `$kf-font-prose: ${typography.prose};`,
    `$kf-font-mono: ${typography.mono};`,
    ...Object.entries(typography.weights).map(([k, v]) => `$kf-weight-${k}: ${v};`),
    ...Object.entries(breakpoints).map(([k, v]) => `$kf-breakpoint-${k}: ${v}px;`),
    ...Object.entries(zIndex).map(([k, v]) => `$kf-z-${k}: ${v};`),
    ...Object.entries(density).flatMap(([d, entry]) =>
      Object.entries(entry).map(([k, v]) => `$kf-density-${d}-${toKebab(k)}: ${v}px;`),
    ),
    ...Object.entries(elevation).flatMap(([m, layers]) =>
      Object.entries(layers).map(([k, v]) => `$kf-elevation-${m}-${k}: ${v};`),
    ),
    '$kf-palettes: (',
  ]
  for (const surface of SURFACES) {
    lines.push(`  '${surface}': (`)
    for (const [mode, palette] of Object.entries(source.surfaces[surface])) {
      lines.push(`    '${toKebab(mode)}': (`)
      for (let i = 0; i < ROLES.length; i += 4) {
        lines.push(`      ${ROLES.slice(i, i + 4).map((role) => `'${toKebab(role)}': ${palette[role]},`).join(' ')}`)
      }
      lines.push('    ),')
    }
    lines.push('  ),')
  }
  lines.push(');', '')
  return lines.join('\n')
}

export function buildWebOutputs(source) {
  const files = new Map()
  files.set('web/kurofoam.css', buildKurofoamCss(source))
  files.set('web/editorial-tokens.css', compactCss(buildEditorialCss(source, ADAPTIVE_SEL, buildCoreAliases())))
  files.set('web/tailwind.css', buildTailwindCss(source))
  files.set('web/shadcn.css', buildShadcnCss(source))
  files.set('web/compat/shelfwake.css', buildShelfwakeCompatCss())
  files.set('web/tokens.scss', buildScss(source))
  const js = buildJsTokens(source)
  files.set('web/tokens.mjs', js.mjs)
  files.set('web/tokens.d.mts', js.dmts)
  return files
}
