export interface KurofoamDesignLintOptions {
  button?: string
  buttons?: readonly string[]
  dialogFooter?: string
  variantProp?: string
  primaryVariant?: string
  maxLabelChars?: number
  maxPrimaryPerRegion?: number
  cards?: readonly string[]
  cardClasses?: readonly string[]
  utilityWaiverProp?: string
  utilityWaiverClasses?: readonly string[]
  allowAiIcons?: readonly string[]
}

export interface KurofoamDesignLintPreset {
  cards?: readonly string[]
  buttons?: readonly string[]
  cardClasses: readonly string[]
  utilityWaiverProp?: string
  utilityWaiverClasses?: readonly string[]
  allowAiIcons?: readonly string[]
  labels?: Record<string, { max: number }>
  actions?: Record<string, { variantProp: string; primaryVariant: string; defaultVariant: string }>
  regions?: Record<
    string,
    { slot: string; actions: string[]; max: number; alternative: string }
  >
}

export interface KurofoamRenderedAuditOptions {
  buttonSelector?: string
  regionSelector?: string
  primarySelector?: string
  cardSelector?: string
  pillSelector?: string
  maxLabelChars?: number
  maxPrimaryPerRegion?: number
  maxPillsPerCard?: number
  checkHeadingOrder?: boolean
}

export interface KurofoamRenderedAuditPreset {
  labels: Array<{ selector: string; max: number }>
  regions: Array<{ name: string; selector: string; primary: string; max: number }>
  maxPillsPerCard: { cardSelector: string; pillSelector: string; max: number }
  checkHeadingOrder: boolean
}

export declare function kurofoamDesignLintPreset(
  options?: KurofoamDesignLintOptions,
): KurofoamDesignLintPreset

export declare function kurofoamRenderedAuditPreset(
  options?: KurofoamRenderedAuditOptions,
): KurofoamRenderedAuditPreset

/** @deprecated Use KurofoamDesignLintOptions. */
export type ShelfwakeDesignLintOptions = KurofoamDesignLintOptions
/** @deprecated Use KurofoamDesignLintPreset. */
export type ShelfwakeDesignLintPreset = KurofoamDesignLintPreset
/** @deprecated Use kurofoamDesignLintPreset. */
export declare const shelfwakeDesignLintPreset: typeof kurofoamDesignLintPreset
