# Porting Kurofoam via W3C DTCG 2025.10, SCSS, and Future Stacks

## 1. W3C DTCG 2025.10 and Resolver

Every build validates and emits official W3C DTCG 2025.10 documents:
- [tokens/dist/core.tokens.json](../../tokens/dist/core.tokens.json): `dimension` (`space`, `radius`, `border`, `density`, `breakpoint`), `fontFamily`, `fontWeight`, `typeScale` (`typography` with `px` letter spacing), `duration`, `cubicBezier`, `number` (`zIndex`), `shadow`, and `scrim` (`color`).
- [tokens/dist/kurofoam.resolver.json](../../tokens/dist/kurofoam.resolver.json): W3C DTCG 2025.10 Resolver declaring `sets`, the 8-context `appearance` modifier (`oceanic-light` through `slate-dark-hc`), and `resolutionOrder`.
- Eight color files (`tokens/dist/{oceanic,slate}.{light,dark,light-hc,dark-hc}.tokens.json`) with sRGB components, hex strings, descriptions, and OKLCH extensions.

Tools like Style Dictionary, Terrazzo, Figma Tokens Studio, or custom scripts can consume `@greglum/kurofoam/tokens/resolver` directly.

## 2. SCSS / Sass Consumers

Import `@greglum/kurofoam/tokens.scss` to read `$kf-space-*`, `$kf-radius-*`, `$kf-border-*`, `$kf-duration-*`, `$kf-density-*`, `$kf-elevation-*`, and the nested `$kf-palettes` map across both surfaces and all four appearances.

## 3. Python, Jinja, FastAPI, or Custom Codegen Targets

Consume [tokens/dist/manifest.json](../../tokens/dist/manifest.json) (which bundles the validated source tokens plus precomputed WCAG 2.2 minimum ratios, APCA Lc values, and chart separation minimums) or add a dedicated emitter in `scripts/emit-<stack>.mjs` registered in [scripts/build.mjs](../../scripts/build.mjs).
