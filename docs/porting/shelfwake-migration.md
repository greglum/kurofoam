# Migrating from Shelfwake v0.1

Existing Shelfwake v0.1 apps upgrade without breaking changes:

1. **Web CSS & JS:** Switch `@greglum/shelfwake` to `@greglum/kurofoam`, and optionally import `@greglum/kurofoam/compat/shelfwake.css` (all 23 `--sw-*` color roles, 55 `--sw-*` variables in total) alongside `@greglum/kurofoam/components.css` (retaining `.sw-*`, `.sw-num`, and `.sw-display` selectors) while migrating to `--kf-*` and `.kf-*`.
2. **HTML attributes:** `[data-shelfwake-theme]` and `.design-theme-{light,dark}` remain supported alongside `[data-theme]`.
3. **SwiftUI:** Point your package URL at `https://github.com/greglum/kurofoam.git` and import `Kurofoam`, or keep linking the `Shelfwake` target temporarily with deprecation renames (including `ShelfwakeRadius` and the four-tuple `resolveRGB` overload).

These Shelfwake names are deprecated. They stay in every 0.x release and are removed in 1.0.0.
