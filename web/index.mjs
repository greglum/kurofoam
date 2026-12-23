import { tokens } from './tokens.mjs'

export { tokens }

export const SURFACES = Object.freeze(['oceanic', 'slate'])
export const THEMES = Object.freeze(['light', 'dark', 'system'])
export const CONTRASTS = Object.freeze(['normal', 'more', 'system'])
export const DENSITIES = Object.freeze(['comfortable', 'compact'])
export const APPEARANCES = Object.freeze(['light', 'dark', 'lightHighContrast', 'darkHighContrast'])

const THEME_ATTRS = ['data-theme', 'data-kurofoam-theme', 'data-shelfwake-theme']
const STORAGE_KEY_PATTERN = /^[a-zA-Z0-9._:-]{1,64}$/
// Defense in depth: every config value is already an enum, a boolean, or a pattern-limited key.
const SCRIPT_ESCAPE_MAP = { '<': '\\u003C', '>': '\\u003E', '/': '\\u002F', '\u2028': '\\u2028', '\u2029': '\\u2029' }

function isRootElement(el) {
  return typeof document !== 'undefined' && el === document.documentElement
}

function setOrClear(el, attr, value, defaultVal, validValues, label, isRoot) {
  if (value === undefined) return
  if (value === null || value === '' || (isRoot && value === defaultVal)) {
    el.removeAttribute(attr)
  } else if (validValues.includes(value)) {
    el.setAttribute(attr, value)
  } else {
    throw new RangeError(`Unsupported Kurofoam ${label}: ${String(value)}`)
  }
}

function hasOwnTheme(el) {
  return (
    THEME_ATTRS.some((attr) => THEMES.includes(el.getAttribute(attr))) ||
    ['design-theme-light', 'design-theme-dark'].some((name) => el.classList.contains(name))
  )
}

export function applyKurofoamTheme(target, options = {}) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) return
  const isRoot = target == null || isRootElement(el)
  const { surface, theme, contrast, density, syncDarkClass = false } = options
  // Validate everything first, so a bad value cannot leave the element half updated.
  for (const [label, value, validValues] of [
    ['surface', surface, SURFACES],
    ['theme', theme, THEMES],
    ['contrast', contrast, CONTRASTS],
    ['density', density, DENSITIES],
  ]) {
    if (value != null && value !== '' && !validValues.includes(value)) {
      throw new RangeError(`Unsupported Kurofoam ${label}: ${String(value)}`)
    }
  }
  if (typeof syncDarkClass !== 'boolean') {
    throw new RangeError(`Unsupported Kurofoam syncDarkClass: ${String(syncDarkClass)}`)
  }
  setOrClear(el, 'data-surface', surface, 'oceanic', SURFACES, 'surface', isRoot)
  if (theme !== undefined) {
    el.removeAttribute('data-kurofoam-theme')
    el.removeAttribute('data-shelfwake-theme')
    el.classList?.remove('design-theme-light', 'design-theme-dark')
  }
  setOrClear(el, 'data-theme', theme, 'system', THEMES, 'theme', isRoot)
  setOrClear(el, 'data-contrast', contrast, 'system', CONTRASTS, 'contrast', isRoot)
  setOrClear(el, 'data-density', density, 'comfortable', DENSITIES, 'density', isRoot)
  if (!syncDarkClass || !el.classList) return
  // A nested element with no theme of its own inherits its parent's theme, so only the root falls back to the OS.
  if (!isRoot && (theme === null || theme === '')) {
    el.classList.remove('dark')
  } else if (isRoot || theme !== undefined || hasOwnTheme(el)) {
    const effectiveTheme = theme === undefined ? readKurofoamTheme(el).theme : theme
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = effectiveTheme === 'dark' || (effectiveTheme !== 'light' && prefersDark)
    el.classList.toggle('dark', isDark)
  }
}

export function readKurofoamTheme(target) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) {
    return { surface: 'oceanic', theme: 'system', contrast: 'system', density: 'comfortable' }
  }
  const rawSurface = el.getAttribute('data-surface')
  const rawTheme =
    // The stylesheet decides the same way: dark beats light, and an empty or unknown value sets nothing.
    ['dark', 'light'].find((name) => THEME_ATTRS.some((attr) => el.getAttribute(attr) === name) || el.classList?.contains(`design-theme-${name}`))
  const rawContrast = el.getAttribute('data-contrast')
  const rawDensity = el.getAttribute('data-density')
  return {
    surface: rawSurface === 'slate' ? 'slate' : 'oceanic',
    theme: rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system',
    contrast: rawContrast === 'normal' || rawContrast === 'more' ? rawContrast : 'system',
    density: rawDensity === 'compact' ? 'compact' : 'comfortable',
  }
}

export function resolveKurofoamAppearance(state = {}, media = {}) {
  const theme = state.theme ?? 'system'
  const contrast = state.contrast ?? 'system'
  const isDark = theme === 'dark' || (theme !== 'light' && Boolean(media.prefersDark))
  const isHC = contrast === 'more' || (contrast !== 'normal' && Boolean(media.prefersHighContrast))
  if (isDark && isHC) return 'darkHighContrast'
  if (!isDark && isHC) return 'lightHighContrast'
  if (isDark) return 'dark'
  return 'light'
}

export function getKurofoamPalette(surface = 'oceanic', appearance = 'light') {
  if (!SURFACES.includes(surface)) {
    throw new RangeError(`Unsupported Kurofoam surface: ${String(surface)}`)
  }
  if (!APPEARANCES.includes(appearance)) {
    throw new RangeError(`Unsupported Kurofoam appearance: ${String(appearance)}`)
  }
  return Object.freeze({ ...tokens.surfaces[surface][appearance] })
}

export function watchKurofoamSystem(onChange, win = typeof window !== 'undefined' ? window : null) {
  if (!win || typeof win.matchMedia !== 'function') return () => {}
  const darkMq = win.matchMedia('(prefers-color-scheme: dark)')
  const contrastMq = win.matchMedia('(prefers-contrast: more)')
  const motionMq = win.matchMedia('(prefers-reduced-motion: reduce)')
  const notify = () =>
    onChange({
      prefersDark: darkMq.matches,
      prefersHighContrast: contrastMq.matches,
      prefersReducedMotion: motionMq.matches,
    })
  const attach = (mq) =>
    mq?.addEventListener ? mq.addEventListener('change', notify) : mq?.addListener?.(notify)
  const detach = (mq) =>
    mq?.removeEventListener ? mq.removeEventListener('change', notify) : mq?.removeListener?.(notify)
  attach(darkMq)
  attach(contrastMq)
  attach(motionMq)
  return () => {
    detach(darkMq)
    detach(contrastMq)
    detach(motionMq)
  }
}

export function createKurofoamInitScript({
  storageKey = 'kurofoam-theme',
  defaultSurface = 'oceanic',
  defaultTheme = 'system',
  defaultContrast = 'system',
  defaultDensity = 'comfortable',
  syncDarkClass = false,
} = {}) {
  if (typeof storageKey !== 'string' || !STORAGE_KEY_PATTERN.test(storageKey)) {
    throw new RangeError(`Invalid storageKey: ${String(storageKey)}`)
  }
  if (!SURFACES.includes(defaultSurface)) {
    throw new RangeError(`Unsupported defaultSurface: ${String(defaultSurface)}`)
  }
  if (!THEMES.includes(defaultTheme)) {
    throw new RangeError(`Unsupported defaultTheme: ${String(defaultTheme)}`)
  }
  if (!CONTRASTS.includes(defaultContrast)) {
    throw new RangeError(`Unsupported defaultContrast: ${String(defaultContrast)}`)
  }
  if (!DENSITIES.includes(defaultDensity)) {
    throw new RangeError(`Unsupported defaultDensity: ${String(defaultDensity)}`)
  }
  if (typeof syncDarkClass !== 'boolean') {
    throw new RangeError(`Unsupported syncDarkClass: ${String(syncDarkClass)}`)
  }
  const cfg = JSON.stringify({
    storageKey,
    defaultSurface,
    defaultTheme,
    defaultContrast,
    defaultDensity,
    syncDarkClass,
  }).replace(/[<>/\u2028\u2029]/g, (ch) => SCRIPT_ESCAPE_MAP[ch])
  return `(() => {var c=${cfg};var d=document.documentElement;var s={};try{var raw=localStorage.getItem(c.storageKey);var p=raw?JSON.parse(raw):null;if(p&&typeof p==='object')s=p;}catch(_){}var sf=s.surface==='slate'||s.surface==='oceanic'?s.surface:c.defaultSurface;var th=s.theme==='light'||s.theme==='dark'||s.theme==='system'?s.theme:c.defaultTheme;var ct=s.contrast==='normal'||s.contrast==='more'||s.contrast==='system'?s.contrast:c.defaultContrast;var dn=s.density==='compact'||s.density==='comfortable'?s.density:c.defaultDensity;if(sf==='slate')d.setAttribute('data-surface','slate');else d.removeAttribute('data-surface');if(th!=='system')d.setAttribute('data-theme',th);else d.removeAttribute('data-theme');if(ct!=='system')d.setAttribute('data-contrast',ct);else d.removeAttribute('data-contrast');if(dn==='compact')d.setAttribute('data-density','compact');else d.removeAttribute('data-density');if(c.syncDarkClass&&d.classList){var dk=th==='dark'||(th==='system'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches);d.classList.toggle('dark',dk);}})();`
}

/** @deprecated Use applyKurofoamTheme. */
export const applyShelfwakeTheme = applyKurofoamTheme

/** @deprecated Use readKurofoamTheme. */
export const readShelfwakeTheme = readKurofoamTheme
