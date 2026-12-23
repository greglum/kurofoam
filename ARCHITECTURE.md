# Kurofoam Architecture

Kurofoam follows a strict single-source compilation architecture: [tokens/source.json](tokens/source.json) is the sole mutable definition of color palettes, spatial scales, radii, typography, motion, density, breakpoints, z-index, and elevation.

## Compilation Pipeline

```
tokens/source.json
        |
        v  scripts/lib/validate.mjs (with lib/model.mjs + lib/color.mjs: WCAG 2.2 AA/AAA + chart separation + structure)
        |
        +--> scripts/emit-dtcg.mjs       --> tokens/dist/{core.tokens,{oceanic,slate}.*.tokens,kurofoam.resolver,manifest}.json
        +--> scripts/emit-web.mjs        --> web/{kurofoam,tailwind,shadcn}.css, web/compat/shelfwake.css, web/tokens.{scss,mjs,d.mts}
             (uses emit-web-types.mjs)
        +--> scripts/emit-swift.mjs      --> Sources/Kurofoam/Generated/* + Kurofoam.xcassets (80 colorsets)
        +--> scripts/emit-rust.mjs       --> crates/kurofoam-tokens/src/generated_{palettes,scales}.rs
        +--> scripts/emit-docs.mjs       --> DESIGN.md color-role table
        +--> scripts/emit-agents.mjs     --> skills/kurofoam/ (also reads agents/usage.json, shipped CSS, and Swift)
```

Running `node scripts/build.mjs --check` fails immediately on any byte-level drift between `tokens/source.json` and any generated artifact. [tokens/schema.json](tokens/schema.json) describes the same shape for other tools. No script checks the source against it, so it is updated by hand. Running `./scripts/verify.sh --strict` exercises source validation, Node unit/hygiene tests, OpenType binary verification, `npm pack` strict TypeScript consumer checks, headless Chromium CDP probes (`scripts/verify-browser.mjs`, `scripts/lib/cdp.mjs`, `scripts/lib/verify-browser-probes.mjs`, `scripts/lib/verify-patterns-probe.mjs`), Swift tests + SwiftLint, Rust tests + strict Clippy, and `gitleaks`.

## Web CSS Layering and Nesting Model

- **Explicit CSS layers (`@layer`):** [web/kurofoam.css](web/kurofoam.css), [web/components.css](web/components.css), and [web/patterns.css](web/patterns.css) declare `@layer kurofoam.tokens, kurofoam.base, kurofoam.components`. Consumers using Tailwind CSS v4 pre-declare `@layer theme, base, kurofoam.tokens, kurofoam.base, kurofoam.components, components, utilities;` before `@import "tailwindcss";` so utility classes override component rules without `!important`.
- **Native `light-dark()` + space toggles:** One unified rule sets all color roles using CSS `light-dark(light, dark)` combined with `--_k`/`--_o` (surface) and `--_h`/`--_s` (contrast) space toggles, plus `[data-contrast="system"]` and `[data-theme="system"]` subtree resets. This keeps `web/kurofoam.css` under its tested 11 KiB cap with 40 roles while preserving arbitrary nested `[data-surface]`, `[data-theme]`, and `[data-contrast]` overrides.
- **Flat workbench surfaces:** `[data-surface="slate"]` sets card shadows to a transparent zero shadow (`0 0 #0000`) on both standard and elevated cards so Tailwind ring shadows keep composing, while stepping elevated card borders from `--border` to `--border-strong`. Oceanic Dark uses the same zero shadow so Web and SwiftUI share identical surface geometry.

## Agent Guide and Source Check

`agents/usage.json` holds the rules and one line per class and Swift API. `scripts/emit-agents.mjs` checks it against [web/components.css](web/components.css), [web/patterns.css](web/patterns.css), and the Swift sources, then writes [skills/kurofoam/SKILL.md](skills/kurofoam/SKILL.md) and its references. An undocumented class or a missing API fails the build.

[bin/kurofoam.mjs](bin/kurofoam.mjs) runs in consuming apps. It reads the class and token names from the packaged CSS, so its list always matches the installed version.

## Multi-Stack Guarantees

- **SwiftUI (`Sources/Kurofoam/`):** `KurofoamPalette` resolves named Asset Catalog colorsets (`kf_*` and `kf_slate_*`) with an `NSAppearance` / `UITraitCollection` fallback and explicit `color(_:colorScheme:contrast:)` lookup. `.kurofoamCard()` and `KurofoamCardStyle` enforce flat `.slate` cards (`12pt` radius, `borderStrong` when elevated or high contrast), `20pt` `.oceanic` cards with light-mode-only subtle shadows, `1pt` continuous borders, and density-aware padding.
- **Rust (`crates/kurofoam-tokens/`):** Compiles `#![no_std]` with `#![forbid(unsafe_code)]` (Rust 2024 edition, MSRV `1.85`), exporting zero-allocation `ColorToken` structs (`hex: u32` ready for `gpui::rgb(...)`, `rgb: [u8; 3]`, `srgb: [f32; 3]`, `hex_str: &'static str`), scale modules (`space`, `border`, `radius`, `motion`, `DensityMetrics`), `const fn palette(Surface, Appearance)` lookups, and pure-Rust WCAG luminance tests.
- **Shelfwake v0.1 compatibility:** `Sources/Shelfwake/ShelfwakeCompat.swift`, `web/compat/shelfwake.css`, deprecated aliases in `web/index.mjs`, and the deprecated `shelfwakeDesignLintPreset` export in `web/design-lint.preset.mjs` bridge existing v0.1 consumers onto Kurofoam with compile-time deprecation guidance.

Rust and Swift ship a subset of the scales. Both leave out `typography`, `elevation` (shadows and scrims), `breakpoints`, and `zIndex`. Swift uses system text styles and the card shadow rule in `KurofoamModifiers.swift` in their place, and also leaves out `motion.easeOut`.
