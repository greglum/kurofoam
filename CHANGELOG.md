# Changelog

All notable changes to this project are documented in this file.

## [0.7.0] - 2026-12-29

### Added
- An opt-in editorial style. `data-style="editorial"` on `html` swaps the ground, ink, border, primary, accent, and ring roles for warm coastal paper, deep green ink, and dark teal actions (luminous mint in dark mode), in light, dark, and both high contrast modes. Cards lose their shadow and keep a hairline.
- `@greglum/kurofoam/editorial.css`: a page ground, fluid display type, a sentence-case label, a lead paragraph, and one teal action. It imports the generated `editorial-tokens.css`, kept out of `kurofoam.css` so pages without the style pay nothing.
- `--kf-ed-display-size`, `--kf-ed-display-leading`, and `--kf-ed-display-tracking` tokens. Display size and tracking follow the viewport, and tracking tightens as the type grows.
- An `editorial` section in `tokens/source.json`. The build checks every status and chart role against the editorial grounds on both surfaces.
- `specimen/editorial.html`, checked in headless Chromium for contrast in every mode, focus, tracking, and 320px reflow.
- README keeps short Swift and Rust setup and links the full examples. The Shelfwake migration steps moved to `docs/porting/shelfwake-migration.md`.

### Changed
- `tokens/source.json` writes the space, radius, weight, and density scales on one line each, and the generated DTCG and manifest JSON in `tokens/dist/` is no longer indented. The values did not change. This keeps the npm package under its 200 KB budget.

## [0.6.1] - 2026-12-28

- Refine Slate surfaces and the display type style. Kurofoam Sans now includes independent spacing letters for the Hawaiian ʻokina and modifier apostrophe.
- Keep button text legible during light and dark mode changes.
- Add a responsive hourly chart specimen, data storytelling guidance and checks for chart totals, narrow screens and theme changes.

## [0.6.0] - 2026-12-23

### Added
- An agent guide in `skills/kurofoam/`: a short workflow and rules, with web, SwiftUI, and token references. It is generated from `agents/usage.json` and the shipped code, and the build fails if they disagree ([ADR 0007](docs/adr/0007-agent-guide-and-source-check.md)).
- `kurofoam check <paths>`, which reports raw colors, unknown `kf-` classes and tokens, retired names, and ruled-out styling.
- `@greglum/kurofoam/patterns.css`: page layout, type, navigation, segmented control, menu, checkbox, progress, and fact list classes.
- `specimen/patterns.html`, a full screen with no custom CSS, checked in headless Chromium.
- A build check that keeps chart series apart in normal and simulated color-blind vision. `manifest.json` records the measured minimum.
- [ADR 0008](docs/adr/0008-one-brand-no-app-palettes.md): an app cannot load its own palette into Kurofoam yet, and when to revisit that.

### Changed
- **Chart colors changed in every appearance.** `chart1` to `chart5` are now a separate categorical palette and no longer equal `primary`, `accent`, `warning`, `ai`, and `warm` ([ADR 0006](docs/adr/0006-categorical-chart-palette.md)).
- **SwiftUI buttons have a minimum height.** `KurofoamButtonStyle` is now at least `controlHeight` tall on macOS (36 points comfortable, 32 compact) and at least 44 points on iOS, matching the web button and the touch target rule in `DESIGN.md`. Buttons with a one-line label get taller. A label taller than the minimum is not affected.
- Rust `ColorToken::new` panics when `hex` is above `0x00FF_FFFF`, which is a compile error in a `const` context. It used to drop the top byte from `rgb` and keep it in `hex`.
- `DESIGN.md` is shorter and follows the DESIGN.md format's section order. The README covers setup and agent use.
- The npm package no longer includes `CHANGELOG.md`, `tokens/source.json`, or `tokens/schema.json`. None had a public export. `@greglum/kurofoam/tokens` still has every value.

### Deprecated
- The Shelfwake names will be removed in 1.0.0: the `Shelfwake` Swift product, `.sw-*` classes, `--sw-*` variables, `compat/shelfwake.css`, `data-shelfwake-theme`, and the deprecated JavaScript aliases. They stay in every 0.x release. The Shelfwake Title font keeps its name. Whether it stays in the package after 1.0.0 is not decided.

### Fixed
- `.kf-table` row headers (`th scope="row"`) use body size and full ink instead of the column header style.
- The `hidden` attribute now hides elements with `kf-` or `sw-` classes, and a closed `dialog` or popover with a `kf-` class stays hidden. Their `display` rules used to win.
- `.kf-skeleton` keeps an outline in forced colors mode, where its fill is not painted.
- `applyKurofoamTheme` checks every option before it changes the element, so an unsupported value no longer leaves it half updated.
- `applyKurofoamTheme` with `syncDarkClass` no longer adds `.dark` from the OS setting to a nested element that has no theme of its own. Clearing `theme` on a nested element removes `.dark`.
- `readKurofoamTheme` reports the theme the stylesheet applies when an element carries more than one theme attribute or class. Dark wins over light, and an empty or unknown value is skipped.
- `kurofoamDesignLintPreset` adds the dialog footer region only when `button` is set. With `buttons` alone it named actions that had no contract.
- A quiet `KurofoamButtonStyle` button takes clicks and taps anywhere inside its shape, not only on its label.
- With Increase Contrast on, a quiet `KurofoamButtonStyle` button draws a `borderStrong` edge, as the web button does.
- `kf-dialog` counts its padding in its width, so it keeps a 16px margin on narrow screens and is 560px wide at most instead of 594px.
- Setup guides pinned `v0.4.0`, a tag that was never published. They now pin the current release.
- `LICENSE` names all three bundled fonts.

## [0.5.0] - 2026-12-19

### Changed
- Renamed the design system from **Kuroform** to **Kurofoam** across all packages, targets, fonts, CSS layers, attributes, and docs (`@greglum/kurofoam`, Swift module `Kurofoam`, Rust crate `kurofoam-tokens`, `Kurofoam Sans`, `Kurofoam Text`, `web/kurofoam.css`, `@layer kurofoam.*`, `[data-kurofoam-theme]`, `tokens/dist/kurofoam.resolver.json`, and repository `greglum/kurofoam`). CSS `--kf-*` and `.kf-*` prefixes remain unchanged.

## [0.4.0] - 2026-12-19

### Added
- Added **Kuroform Sans** (renamed to **Kurofoam Sans** in v0.5.0; SIL OFL 1.1): a deterministic subset of Instrument Sans (Google Fonts commit `8308743`, pinned SHA-256) at `wdth 100` with variable weights `400` to `700`, verified Hawaiian kahako coverage, narrow `tnum` punctuation (`,`, `.`, `:`), and plain unslashed `zero.tf`. Includes Chromium-measured `'KS Fallback'` (`Helvetica Neue`, `99.88%`) and `'KS Arial'` (`100.76%`).
- Added [ADR 0005](docs/adr/0005-kurofoam-sans-and-display-typography.md) recording the move to Instrument Sans and rejected candidates (Schibsted Grotesk, Mona Sans, and AI-default sans faces).
- `scripts/verify-font.py` now checks `font/kuroform-sans/` against its manifest and OFL 1.1 text, and `scripts/verify-browser.mjs` asserts `Kuroform Sans` loads and tabular punctuation stays within `0.5px` of proportional width.

### Changed
- `meta.displayFont`, `--kf-font-display`, and `--kf-font-ui` now default to `Kuroform Sans`. `.kf-display` uses `--kf-weight-semibold` (`600`) with `-0.025em` tracking.
- **Shelfwake Title** is now a deprecated compatibility face (`web/font.css` via WOFF2, `.sw-display` explicitly bound to `'Shelfwake Title'`). Desktop-only `font/shelfwake-title.ttf` remains tracked in git and is omitted from the npm tarball to stay within the 200 KB package budget.

### Fixed
- Wired `.kf-btn-quiet` border to `--kf-subtle-control-border`, `.kf-btn` / `.kf-field` `min-height` to `--kf-control-height`, `.kf-field:disabled` / `[aria-disabled="true"]` opacity and cursor, and `.kf-table` header height and cell vertical padding to `--kf-table-head-height` and `--kf-table-cell-pad-y`.

### Migrating from v0.3.0
- **Web:** Import `@greglum/kuroform/font.css` so `--kf-font-display` and `--kf-font-ui` load `Kuroform Sans`. Keep prose containing the Hawaiian okina (`U+02BB`) on `var(--kf-font-prose)` / `.kf-prose` (`Kuroform Text`).
- **Legacy headings:** Elements that must keep `Shelfwake Title` should switch from `.kf-display` to `.sw-display` (the `--sw-font-display` CSS variable aliases `--kf-font-display`, now `Kuroform Sans`).

## [0.3.0] - 2026-12-13

### Added
- Added a `warm` role family (`warm`, `warmForeground`, `warmSubtle`) to both surfaces in all four appearances, sampled from the sunrise and clay tones in Greg's photographs (Oceanic `#904311` / `#e3a06c`, Slate `#8a3d07` / `#e7a36f`, darker or lighter still in high contrast). It passes the same WCAG 2.2 AA (4.5:1) and AAA (7:1) ink, solid-pair, subtle-pair, and 15% self-tint checks as every other ink. Exported through DTCG, CSS (`--warm`, `--warm-foreground`, `--warm-subtle`), Tailwind (`bg-warm`, `text-warm`, ...), SCSS, TypeScript, 6 new Asset Catalog colorsets (80 total), Swift, and Rust. [DESIGN.md](DESIGN.md) limits warm to editorial highlights, story markers, and selected items inside content.
- Updated **Shelfwake Title** to v0.300: opened lowercase c and e, a clearer G, tighter spacing after r (ra, re, ro), and new bullet (`U+2022`) and minus (`U+2212`) glyphs (234 codepoints, 235 glyphs). The outlines and kerning come from greglum.com, where this cut first shipped; Kuroform's own build and `scripts/verify-font.py` produce and check the binaries.
- Added `.kf-badge-warm`, `.kf-badge-solid-warm`, `.kf-callout-warm`, `.kf-prose`, and the Swift `KuroformBadgeTone.warm` case.
- Added **Kuroform Text**, the prose face: a Source Serif 4 4.004 subset (SIL OFL 1.1) pinned at opsz 16 with weights 400 to 700, shipped as Latin (with the Hawaiian okina and kahako vowels), Latin Extended, and italic Latin WOFF2 files, plus metric-adjusted `'Kuroform Text Fallback'` (Georgia, 105.4%) and `'Kuroform Text Fallback Times'` (115.2%) faces in `web/font.css`. Its reproducible build script pins the source commit and SHA-256 ([font/kurofoam-text/README.md](font/kurofoam-text/README.md)).
- Added the prose face comparison ([specimen/prose-faces.html](specimen/prose-faces.html)) and [ADR 0004](docs/adr/0004-warm-role-and-prose-face.md), which records why Source Serif 4 beat Literata and Red Hat Text.
- `scripts/verify-font.py` now checks the Kuroform Text files against their manifest, and the headless Chromium audit checks that the face loads and its okina has a visible advance.
- Exposed surface-adaptive card and control geometry variables (`--kf-card-radius`, `--kf-tile-radius`, `--kf-card-shadow`, `--kf-card-elevated-shadow`, `--kf-card-elevated-border`, `--kf-subtle-control-border`) in `web/kuroform.css`, Tailwind theme utilities (`rounded-card`, `rounded-tile`, `shadow-card`, `shadow-card-elevated`, `border-card-elevated-border`, `border-subtle-control-border`, `text-kf-accent`, `bg-scrim`) in `web/tailwind.css`, and the shared `.kf-floating` popover/drawer recipe in `web/components.css`.
- Added three workbench density metrics (`controlHeightPx` `36/32`, `tableHeadHeightPx` `40/32`, `tableCellPadYPx` `12/8`) to `tokens/source.json`, `web/kuroform.css` (`--kf-control-height`, `--kf-table-head-height`, `--kf-table-cell-pad-y`), SCSS, DTCG, Swift `KuroformDensity`, and Rust `DensityMetrics`.
- Added native `.dark` class selector support in `web/kuroform.css`, `web/shadcn.css`, and `web/compat/shelfwake.css`, plus opt-in `syncDarkClass` in `applyKuroformTheme` and `createKuroformInitScript` while keeping `readKuroformTheme` attribute-faithful. Note: this minor release adds required fields to Rust `DensityMetrics` and TypeScript `KuroformDensitySpec`.
- Documented Tailwind CSS v4 integration lessons (`:root` defaulting to `oceanic`, `.dark` synchronization and nested light opt-out, `--kf-card-*`, `--kf-tile-radius`, `--kf-subtle-control-border`, `.kf-floating`, `--accent` vs `--kf-accent`, z-index scales, `watchKuroformSystem`, and sandboxed `localStorage`) in [docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md).

### Changed
- `typography.prose` (`--kf-font-prose`, `$kf-font-prose`, DTCG `font.prose`) now names Kuroform Text instead of `Inter Variable`.
- `chart5` now mirrors `warm` in every appearance (it was a separate brown).
- `web/tokens.scss` writes four palette entries per line, and generated CSS writes any `#aabbcc` color as `#abc` and drops the surface switch for roles that match on both surfaces. Resolved values are unchanged.
- The generator now writes 105 files (was 99). Generated Rust palettes call the new `const fn ColorToken::new(name, hex_str, hex)`, which derives `rgb` and `srgb` at compile time (`srgb` is now the exact channel / 255 rather than a 6-digit literal).

### Fixed
- Separated `oceanic` light (`panel: #edeae0`, `muted: #dcebe7`, and calibrated `warning: #7f4900` for comfortable 15% self-tint headroom) and light high-contrast (`panel: #ede9de`, `muted: #d8e6e2`), alongside `slate` light (`panel: #e3e9ec`, `muted: #d6dfe4`) and light high-contrast (`panel: #e5ebee`, `muted: #d7e1e6`), so hover/chip surfaces remain visually distinct while clearing 15% self-tint AA checks.
- Fixed `.kf-badge-accent` and `.kf-callout-info` in `web/components.css` to resolve `var(--kf-accent, var(--accent))` so loading `web/shadcn.css` alongside `web/components.css` no longer collapses accent badges against `--muted`.
- Ensured `.dark` paired with `[data-theme="system"]` on the same element consistently sets both `color-scheme: dark` and dark tokens.
- Calibrated `slate` light semantic inks (`primary`, `accent`, `success`, `warning`, `danger`) so 10% and 15% tinted badges/chips over `muted` clear WCAG AA (`>= 4.5:1`).
- Emitted `0 0 #0000` instead of `none` for flat `--kf-card-shadow` and `--kf-card-elevated-shadow` so Tailwind v4 comma-separated `box-shadow` focus rings are preserved alongside flat cards.
- Guarded `watchKuroformSystem` listener registration for constrained test/WebView environments and added legacy `addListener`/`removeListener` fallback for Safari.

### Migrating from v0.2.0

- **Web:** import `@greglum/kuroform/font.css` to get Kuroform Text; without it, `--kf-font-prose` falls back to Georgia or Times. Set prose with `var(--kf-font-prose)` or `.kf-prose`, and keep labels, buttons, and tables on `var(--kf-font-ui)`. If you used Inter through `--kf-font-prose`, load nothing extra: the new stack replaces it.
- **TypeScript:** `KuroformDensitySpec` gained `controlHeightPx`, `tableHeadHeightPx`, and `tableCellPadYPx`, and the palette type gained `warm`, `warmForeground`, and `warmSubtle`. Objects typed by hand must add them.
- **Rust:** `Palette` gained `warm`, `warm_foreground`, and `warm_subtle`, and `DensityMetrics` gained `control_height_px`, `table_head_height_px`, and `table_cell_pad_y_px`. Struct literals must add them; `palette()` lookups need no change.
- **Swift:** `KuroformModeValues` gained `warm`, `warmForeground`, and `warmSubtle`, and `KuroformBadgeTone` gained `.warm`. Exhaustive `switch` statements over `KuroformBadgeTone` need a `.warm` case. The deprecated `Shelfwake` initializer maps `warm` to `warning`.
- **Fonts:** Shelfwake Title v0.300 keeps its family name, metrics, and file names. Replace any copied `shelfwake-title.woff2` or `.ttf` so headings pick up the new c, e, and G; a copy pinned to v0.200 still renders, only without the new bullet and minus glyphs.
- **Charts:** `chart5` changed color. Re-check any legend that named it brown.
- **Tailwind and shadcn:** with `.dark` class sync (added in this release), call `applyKuroformTheme(el, { syncDarkClass: true })` to keep `.dark` in step with `[data-theme]`.

## [0.2.0] - 2026-12-10

### Added
- Rebranded primary package and native libraries to **Kuroform** (`@greglum/kuroform`, Swift module `Kuroform`, Rust crate `kuroform-tokens`), aligned with the Kuro application suite while keeping **Shelfwake Title** as the bundled editorial display typeface.
- Added deprecated **Shelfwake v0.1 compatibility layer** (`Shelfwake` Swift target forwarding to `Kuroform`, `web/compat/shelfwake.css`, and deprecated `applyShelfwakeTheme` / `readShelfwakeTheme` / `shelfwakeDesignLintPreset` exports).
- Expanded `tokens/source.json` from 23 to 37 WCAG-verified color roles per mode (`accentHover`, `dangerHover`, `primarySubtle`, `accentSubtle`, `successSubtle`, `warningSubtle`, `dangerSubtle`, `aiSubtle`, `borderStrong`, `chart1..5`), plus formal `space`, `radius`, `border`, `density`, `typography.scale`, `motion`, `elevation`, `breakpoints`, and `zIndex` tokens.
- Added JSON Schema ([tokens/schema.json](tokens/schema.json)), complete W3C DTCG 2025.10 core tokens (`core.tokens.json`), DTCG Resolver (`kuroform.resolver.json`), SCSS variables (`web/tokens.scss`), shadcn/ui bridge (`web/shadcn.css`), and WCAG + APCA Lc manifest (`tokens/dist/manifest.json`).
- Added zero-dependency `#![no_std]` Rust token crate (`crates/kuroform-tokens`) ready for GPUI, Tauri, and CLI tools.
- Added `createKuroformInitScript` (XSS-safe FOUC prevention), `resolveKuroformAppearance`, `getKuroformPalette`, `watchKuroformSystem`, and `kuroformRenderedAuditPreset`.
- Added OpenType binary verification (`scripts/verify-font.py` + `font/character-map.json`), headless Chromium CDP verification (`scripts/verify-browser.mjs`), consumer packaging smoke tests (`scripts/verify-pack.mjs`), and negative boundary validation tests (`test/validation.test.mjs`).
- Added governance docs ([AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md)), stack porting guides (`docs/porting/`), and ADRs (`docs/adr/`).

### Fixed
- Resolved Linux CI case-sensitivity failure by separating lowercase Node `test/` from uppercase SwiftPM `Tests/KuroformTests/`.
- Replaced unlayered `web/shelfwake.css` (17.8 KB) with layered `@layer` + `light-dark()` `web/kuroform.css` (9.8 KiB uncompressed, 2.7 KiB gzipped), fixing 3-level nested surface/contrast/system cascades and preserving full `kuro-fetch` `ShelfwakeCompat` parity (`ShelfwakeRadius`, `.sw-num`, `.sw-display`, and four-tuple `resolveRGB`).
- Enforced official W3C DTCG 2025.10 Format and Resolver schema compliance (`px` typography letter spacing and 8-context `appearance` resolver), single-source elevation shadows across CSS and DTCG, and `--kf-accent` / `--chart2` isolation in `web/shadcn.css`.
- Fixed Slate and Oceanic Dark card shadows in `web/components.css` and `Sources/Kuroform/KuroformModifiers.swift` so Slate cards stay flat with 1px/1pt structural borders (`borderStrong` when elevated).
- Decomposed monolithic `scripts/build.mjs` into focused modules (`scripts/lib/*` and `scripts/emit-*.mjs`), pinned `typescript@5.8.3` in `package-lock.json` for strict CI checks, and auto-synced the color table in [DESIGN.md](DESIGN.md).

## [0.1.0] - 2026-12-08

- Initial Shelfwake portable React and SwiftUI design system release.
