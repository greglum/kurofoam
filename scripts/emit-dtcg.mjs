import { apcaContrast, hexToOklch, parseCssRgbColor, parseCssShadowList, srgbChannels } from './lib/color.mjs'
import { MODES, ROLES, SURFACES, assertExactKeys, toKebab } from './lib/model.mjs'
import { collectChartSeparation, collectContrastMetrics } from './lib/validate.mjs'

const ROLE_DESCRIPTIONS = {
  background: 'Primary canvas background',
  panel: 'Sidebars, shelves, and recessed chrome',
  surface: 'Cards, inputs, dialogs, and list containers',
  muted: 'Quiet fills, chip surfaces, and subtle hover backgrounds',
  elevated: 'Floating popovers, elevated surfaces, and callouts',
  foreground: 'Primary body copy and headings',
  mutedForeground: 'Secondary labels, durations, and metadata',
  border: 'Quiet 1px structural hairlines',
  borderStrong: 'Reinforced structural border for high contrast and active dividers',
  input: 'Control and input field borders meeting non-text contrast',
  primary: 'Primary actions and active selection state',
  primaryHover: 'Hover state for primary interactive fills',
  primaryForeground: 'Text and icons on primary fills',
  primarySubtle: 'Tinted surface supporting primary ink and foreground copy',
  accent: 'Secondary emphasis, links, calendar blocks, and informational graphics',
  accentHover: 'Hover state for accent interactive fills',
  accentForeground: 'Text and icons on accent fills',
  accentSubtle: 'Tinted surface for informational banners and callouts',
  ring: 'Keyboard focus indicator outline',
  success: 'Verified pass states and positive completion cues',
  successForeground: 'Text and icons on solid success fills',
  successSubtle: 'Tinted surface for success callouts and subtle badges',
  warning: 'Caution states, carry counts, and schedule overruns',
  warningForeground: 'Text and icons on solid warning fills',
  warningSubtle: 'Tinted surface for warning callouts and subtle badges',
  danger: 'Destructive actions, errors, and live recording indicators',
  dangerHover: 'Hover state for destructive buttons',
  dangerForeground: 'Text and icons on solid danger fills',
  dangerSubtle: 'Tinted surface for error alerts and subtle badges',
  ai: 'Audit cues strictly reserved for machine-authored mutations',
  aiForeground: 'Text and icons on solid AI audit fills',
  aiSubtle: 'Tinted surface for agent attribution callouts and badges',
  warm: 'Editorial highlights, story markers, and selected states inside content',
  warmForeground: 'Text and icons on solid warm fills',
  warmSubtle: 'Sunrise-tinted surface for editorial highlights and story markers',
  chart1: 'Categorical series 1, sea teal',
  chart2: 'Categorical series 2, deep blue',
  chart3: 'Categorical series 3, ochre (identity only, not caution)',
  chart4: 'Categorical series 4, violet (identity only, not AI)',
  chart5: 'Categorical series 5, clay',
}

assertExactKeys(Object.keys(ROLE_DESCRIPTIONS), ROLES, 'ROLE_DESCRIPTIONS')

function splitCssFamily(value) {
  return value.split(',').map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
}

const json = (value) => JSON.stringify(value, null, 2) + '\n'
const dimension = (value) => ({ $type: 'dimension', $value: { value, unit: 'px' } })
const mapTokens = (group, toToken, keyOf = (key) => key) =>
  Object.fromEntries(Object.entries(group).map(([key, value]) => [keyOf(key), toToken(value, key)]))

function buildCoreTokens(source) {
  const { weights, scale, ...families } = source.typography
  const regularScale = new Set(['xs', 'sm', 'base'])
  const typeScale = mapTokens(scale, (entry, k) => ({
    $type: 'typography',
    $value: {
      fontFamily: k === 'display' ? '{fontFamily.display}' : '{fontFamily.ui}',
      fontSize: { value: entry.sizePx, unit: 'px' },
      fontWeight: k === 'display' ? '{fontWeight.medium}' : regularScale.has(k) ? '{fontWeight.regular}' : '{fontWeight.semibold}',
      lineHeight: entry.lineHeight,
      letterSpacing: { value: Number(((entry.letterSpacingEm ?? 0) * entry.sizePx).toFixed(3)), unit: 'px' },
    },
  }))
  const duration = {
    instant: { $type: 'duration', $value: { value: source.motion.durationInstantMs, unit: 'ms' } },
    fast: { $type: 'duration', $value: { value: source.motion.durationFastMs, unit: 'ms' } },
    base: { $type: 'duration', $value: { value: source.motion.durationBaseMs, unit: 'ms' } },
    slow: { $type: 'duration', $value: { value: source.motion.durationSlowMs, unit: 'ms' } },
  }
  const cubicBezier = {
    calm: { $type: 'cubicBezier', $value: source.motion.easeCalm },
    out: { $type: 'cubicBezier', $value: source.motion.easeOut },
  }
  const toDtcgColor = (c) => ({
    colorSpace: 'srgb',
    components: [c.r / 255, c.g / 255, c.b / 255],
    alpha: c.alpha,
  })
  const toDtcgShadow = (cssShadow, description) => ({
    $type: 'shadow',
    $description: description,
    $value: parseCssShadowList(cssShadow).map((layer) => ({
      color: toDtcgColor(layer.color),
      offsetX: { value: layer.x, unit: 'px' },
      offsetY: { value: layer.y, unit: 'px' },
      blur: { value: layer.blur, unit: 'px' },
      spread: { value: layer.spread, unit: 'px' },
      ...(layer.inset ? { inset: true } : {}),
    })),
  })

  const shadow = {
    light: {
      sm: toDtcgShadow(source.elevation.light.sm, 'Light mode small card elevation (Oceanic only; Slate stays flat)'),
      md: toDtcgShadow(source.elevation.light.md, 'Light mode medium elevation for popovers and Oceanic elevated cards'),
      lg: toDtcgShadow(source.elevation.light.lg, 'Light mode modal and dialog elevation'),
    },
    dark: {
      sm: toDtcgShadow(source.elevation.dark.sm, 'Dark mode small inset hairline and ambient depth (never on cards)'),
      md: toDtcgShadow(source.elevation.dark.md, 'Dark mode medium elevation for popovers'),
      lg: toDtcgShadow(source.elevation.dark.lg, 'Dark mode modal and dialog elevation'),
    },
  }
  const scrim = {
    light: { $type: 'color', $value: toDtcgColor(parseCssRgbColor(source.elevation.light.scrim)) },
    dark: { $type: 'color', $value: toDtcgColor(parseCssRgbColor(source.elevation.dark.scrim)) },
  }

  return {
    $description: 'Kurofoam core scale, typography, motion, density, and layout tokens (W3C DTCG 2025.10)',
    space: mapTokens(source.space, dimension),
    radius: mapTokens(source.radius, dimension),
    border: mapTokens(source.border, dimension, toKebab),
    fontFamily: mapTokens(families, (value) => ({ $type: 'fontFamily', $value: splitCssFamily(value) })),
    fontWeight: mapTokens(weights, (value) => ({ $type: 'fontWeight', $value: value })),
    typeScale,
    duration,
    cubicBezier,
    density: mapTokens(source.density, (entry) => mapTokens(entry, dimension, toKebab)),
    breakpoint: mapTokens(source.breakpoints, dimension),
    zIndex: mapTokens(source.zIndex, (value) => ({ $type: 'number', $value: value })),
    shadow,
    scrim,
  }
}

function buildResolver() {
  return {
    name: 'Kurofoam Design Tokens Resolver',
    version: '2025.10',
    description: 'Resolves Kurofoam surface, color scheme, and contrast combinations into concrete DTCG tokens.',
    sets: {
      core: {
        sources: [{ $ref: './core.tokens.json' }],
      },
      oceanicLight: { sources: [{ $ref: './oceanic.light.tokens.json' }] },
      oceanicDark: { sources: [{ $ref: './oceanic.dark.tokens.json' }] },
      oceanicLightHc: { sources: [{ $ref: './oceanic.light-hc.tokens.json' }] },
      oceanicDarkHc: { sources: [{ $ref: './oceanic.dark-hc.tokens.json' }] },
      slateLight: { sources: [{ $ref: './slate.light.tokens.json' }] },
      slateDark: { sources: [{ $ref: './slate.dark.tokens.json' }] },
      slateLightHc: { sources: [{ $ref: './slate.light-hc.tokens.json' }] },
      slateDarkHc: { sources: [{ $ref: './slate.dark-hc.tokens.json' }] },
    },
    modifiers: {
      appearance: {
        description: 'Explicit surface, color scheme, and contrast combination.',
        default: 'oceanic-light',
        contexts: {
          'oceanic-light': [{ $ref: '#/sets/oceanicLight' }],
          'oceanic-dark': [{ $ref: '#/sets/oceanicDark' }],
          'oceanic-light-hc': [{ $ref: '#/sets/oceanicLightHc' }],
          'oceanic-dark-hc': [{ $ref: '#/sets/oceanicDarkHc' }],
          'slate-light': [{ $ref: '#/sets/slateLight' }],
          'slate-dark': [{ $ref: '#/sets/slateDark' }],
          'slate-light-hc': [{ $ref: '#/sets/slateLightHc' }],
          'slate-dark-hc': [{ $ref: '#/sets/slateDarkHc' }],
        },
      },
    },
    resolutionOrder: [
      { $ref: '#/sets/core' },
      { $ref: '#/modifiers/appearance' },
    ],
  }
}

function buildManifest(source) {
  const accessibility = {}
  for (const surface of SURFACES) {
    accessibility[surface] = {}
    for (const { key, isHighContrast } of MODES) {
      const p = source.surfaces[surface][key]
      const metrics = collectContrastMetrics(p, isHighContrast)
      accessibility[surface][key] = {
        minTextContrastWcag: metrics.minTextContrastWcag,
        minControlContrastWcag: metrics.minControlContrastWcag,
        apcaBodyOnSurface: apcaContrast(p.foreground, p.surface),
        apcaMutedOnSurface: apcaContrast(p.mutedForeground, p.surface),
        apcaPrimaryButton: apcaContrast(p.primaryForeground, p.primary),
        minChartSeparation: Object.fromEntries(
          collectChartSeparation(p).map(({ vision, distance }) => [vision, Number(distance.toFixed(1))]),
        ),
      }
    }
  }
  return {
    meta: source.meta,
    roles: ROLES,
    surfaces: SURFACES,
    modes: MODES.map((mode) => mode.key),
    accessibility,
    tokens: source,
  }
}

function colorToken(role, hex) {
  return {
    $type: 'color',
    $description: ROLE_DESCRIPTIONS[role],
    $value: { colorSpace: 'srgb', components: srgbChannels(hex), hex },
    $extensions: { 'com.greglum.kurofoam': { oklch: hexToOklch(hex) } },
  }
}

export function buildDtcgOutputs(source) {
  const files = new Map([
    ['tokens/dist/core.tokens.json', json(buildCoreTokens(source))],
    ['tokens/dist/kurofoam.resolver.json', json(buildResolver())],
    ['tokens/dist/manifest.json', json(buildManifest(source))],
  ])
  for (const surface of SURFACES) {
    for (const { key, slug } of MODES) {
      const palette = source.surfaces[surface][key]
      const doc = Object.fromEntries(ROLES.map((role) => [toKebab(role), colorToken(role, palette[role])]))
      files.set(`tokens/dist/${surface}.${slug}.tokens.json`, json(doc))
    }
  }
  return files
}
