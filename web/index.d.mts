export { tokens } from './tokens.mjs'
export type {
  KurofoamColors,
  KurofoamDensitySpec,
  KurofoamSurfaceModes,
  KurofoamTokens,
  KurofoamTypeScaleSpec,
} from './tokens.mjs'

export type KurofoamSurface = 'oceanic' | 'slate'
export type KurofoamTheme = 'light' | 'dark' | 'system'
export type KurofoamContrast = 'normal' | 'more' | 'system'
export type KurofoamDensity = 'comfortable' | 'compact'
export type KurofoamAppearance = 'light' | 'dark' | 'lightHighContrast' | 'darkHighContrast'

export interface KurofoamThemeOptions {
  surface?: KurofoamSurface | null | ''
  theme?: KurofoamTheme | null | ''
  contrast?: KurofoamContrast | null | ''
  density?: KurofoamDensity | null | ''
  syncDarkClass?: boolean
}

export interface KurofoamThemeState {
  surface: KurofoamSurface
  theme: KurofoamTheme
  contrast: KurofoamContrast
  density: KurofoamDensity
}

export interface KurofoamSystemMedia {
  prefersDark?: boolean
  prefersHighContrast?: boolean
  prefersReducedMotion?: boolean
}

export interface KurofoamInitScriptOptions {
  storageKey?: string
  defaultSurface?: KurofoamSurface
  defaultTheme?: KurofoamTheme
  defaultContrast?: KurofoamContrast
  defaultDensity?: KurofoamDensity
  syncDarkClass?: boolean
}

export declare const SURFACES: readonly KurofoamSurface[]
export declare const THEMES: readonly KurofoamTheme[]
export declare const CONTRASTS: readonly KurofoamContrast[]
export declare const DENSITIES: readonly KurofoamDensity[]
export declare const APPEARANCES: readonly KurofoamAppearance[]

export declare function applyKurofoamTheme(
  target?: Element | null,
  options?: KurofoamThemeOptions,
): void

export declare function readKurofoamTheme(target?: Element | null): KurofoamThemeState

export declare function resolveKurofoamAppearance(
  state?: Partial<KurofoamThemeState>,
  media?: KurofoamSystemMedia,
): KurofoamAppearance

export declare function getKurofoamPalette(
  surface?: KurofoamSurface,
  appearance?: KurofoamAppearance,
): Readonly<import('./tokens.mjs').KurofoamColors>

export declare function watchKurofoamSystem(
  onChange: (media: Required<KurofoamSystemMedia>) => void,
  win?: Pick<Window, 'matchMedia'> | null,
): () => void

export declare function createKurofoamInitScript(
  options?: KurofoamInitScriptOptions,
): string

/** @deprecated Use KurofoamSurface. */
export type ShelfwakeSurface = KurofoamSurface
/** @deprecated Use KurofoamTheme. */
export type ShelfwakeTheme = KurofoamTheme
/** @deprecated Use KurofoamDensity. */
export type ShelfwakeDensity = KurofoamDensity
/** @deprecated Use applyKurofoamTheme. */
export declare const applyShelfwakeTheme: typeof applyKurofoamTheme
/** @deprecated Use readKurofoamTheme. */
export declare const readShelfwakeTheme: typeof readKurofoamTheme
