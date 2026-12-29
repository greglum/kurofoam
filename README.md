<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-hero-light.png" />
  <img alt="A release dashboard built only with Kurofoam classes, on the Oceanic surface" src="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-hero-light.png" width="100%" />
</picture>

# Kurofoam

**One validated design source for web, SwiftUI, and Rust, with a guide and a check for coding agents.**

[![CI](https://github.com/greglum/kurofoam/actions/workflows/ci.yml/badge.svg)](https://github.com/greglum/kurofoam/actions/workflows/ci.yml)
![Version v0.6.1](https://img.shields.io/badge/release-v0.6.1-176359?style=flat)
![Zero Runtime Deps](https://img.shields.io/badge/runtime_deps-0-1c5a90?style=flat)
![WCAG 2.2 AA & AAA](https://img.shields.io/badge/WCAG_2.2-AA_%26_AAA-1c6642?style=flat)

[Quick start](#quick-start) · [Coding agents](#use-it-with-coding-agents) · [Surfaces](#two-surfaces-four-appearances) · [Exports](#package-exports) · [Migration](#migrating-from-shelfwake-v01) · [Docs](#documentation)

</div>

[tokens/source.json](tokens/source.json) compiles to layered CSS, Tailwind CSS v4, shadcn/ui, SCSS, typed ESM, W3C DTCG 2025.10 tokens, Xcode color sets, Swift 6, and `#![no_std]` Rust. The build stops if a palette misses WCAG 2.2 AA in light or dark, AAA text contrast in high contrast, or the chart color separation limits.

## Quick start

### Web and React

```sh
pnpm add github:greglum/kurofoam#v0.6.1
```

```ts
import '@greglum/kurofoam/css'
import '@greglum/kurofoam/font.css'
import '@greglum/kurofoam/components.css' // optional controls, containers, status
import '@greglum/kurofoam/patterns.css'   // optional page layout, navigation, menus
import { applyKurofoamTheme } from '@greglum/kurofoam'

applyKurofoamTheme(document.documentElement, {
  surface: 'slate',      // 'oceanic' (default) | 'slate'
  theme: 'system',       // 'light' | 'dark' | 'system'
  contrast: 'system',    // 'normal' | 'more' | 'system'
  density: 'comfortable' // 'comfortable' | 'compact'
})
```

For server rendering without a theme flash, use `createKurofoamInitScript`. See [docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md).

### Tailwind CSS v4 and shadcn/ui

Declare the layer order first, so utilities override Kurofoam without `!important`:

```css
@layer theme, base, kurofoam.tokens, kurofoam.base, kurofoam.components, components, utilities;
@import "tailwindcss";
@import "@greglum/kurofoam/css";
@import "@greglum/kurofoam/tailwind.css";
@import "@greglum/kurofoam/shadcn.css";
```

In `shadcn.css`, `--accent` is the menu hover fill. Kurofoam's blue stays on `--kf-accent`.

### SwiftUI (macOS 15+ and iOS 18+)

```swift
dependencies: [
    .package(url: "https://github.com/greglum/kurofoam.git", from: "0.6.1")
]
```

```swift
import SwiftUI
import Kurofoam

struct CapacityCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: KurofoamSpacing.xs) {
            Text("Weekly capacity").font(.headline)
            Text("32h scheduled")
                .kurofoamMonospacedDigits()
                .foregroundStyle(Color.kurofoamSlate.mutedForeground)
        }
        .kurofoamCard()
        .kurofoamSurface(.slate)
    }
}
```

Leave system bars and sheets native. See [docs/porting/swiftui.md](docs/porting/swiftui.md).

### Rust, GPUI, and Tauri

```toml
[dependencies]
kurofoam-tokens = { git = "https://github.com/greglum/kurofoam.git", tag = "v0.6.1" }
```

```rust
use kurofoam_tokens::{palette, radius, space, Appearance, Surface};

let theme = palette(Surface::Slate, Appearance::Dark);
let bg_hex: u32 = theme.background.hex; // pass directly to gpui::rgb(theme.primary.hex)
let primary_srgb: [f32; 3] = theme.primary.srgb;
let card_radius_px: u16 = radius::LG;
let card_pad_px: u16 = space::S4;
```

See [docs/porting/rust-gpui-tauri.md](docs/porting/rust-gpui-tauri.md).

## Use it with coding agents

- **[skills/kurofoam/SKILL.md](skills/kurofoam/SKILL.md):** a short workflow and rules, with separate references for [web](skills/kurofoam/references/web.md), [SwiftUI](skills/kurofoam/references/swift.md), and [tokens](skills/kurofoam/references/tokens.md). The build fails if they name a class or Swift API that does not exist, or miss a class that does.
- **`kurofoam check <paths>`:** finds raw colors, unknown `kf-` classes and tokens, retired names, and styling the system rules out. It reads source, so a person still judges layout and hierarchy. It exits 0 when clean, 1 with findings, and 2 when it could not check anything, and skips any named file of an unsupported type with a note on stderr. Waive a finding with a `kurofoam-ignore: <reason>` comment on the same line or alone on the line above, or waive a file that defines tokens or holds color data with `kurofoam-ignore-file: <reason>`.

Agents often skip a skill nobody points them to. Add this to the app's `AGENTS.md` or `CLAUDE.md`:

```md
## UI

- Before any UI change, read `node_modules/@greglum/kurofoam/skills/kurofoam/SKILL.md` and follow it.
- This app uses the `slate` surface.
- After the change, run `node node_modules/@greglum/kurofoam/bin/kurofoam.mjs check src` and fix the findings.
```

For a Swift app, copy `skills/kurofoam` into the app's skills folder and run `bin/kurofoam.mjs` from a Kurofoam checkout. An app with its own approved palette keeps it: its `DESIGN.md` wins, and the workflow, layout rules, and check still apply.

## Two surfaces, four appearances

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-surfaces-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-surfaces-light.png" />
  <img alt="The same screen in Oceanic light, Oceanic dark, Slate light, and Slate dark high contrast" src="https://github.com/greglum/kurofoam/releases/download/v0.6.0/kurofoam-surfaces-light.png" width="100%" />
</picture>

| | `oceanic` (default) | `slate` |
| --- | --- | --- |
| Use for | Editorial sites, journals, calm tools | Workbenches, tables, calendars, multi-pane apps |
| Canvas | Warm paper, or deep blue-green in dark | Mineral grey, or graphite in dark |
| Cards | 20px radius, soft shadow in light mode | 12px radius, flat with a hairline |

Both use the same role names in `light`, `dark`, `lightHighContrast`, and `darkHighContrast`. [DESIGN.md](DESIGN.md) has the rules and the full color table, and [manifest.json](tokens/dist/manifest.json) has the measured contrast.

To browse the specimens, run `python3 -m http.server 4173` and open `http://127.0.0.1:4173/specimen/` for controls, [page patterns](specimen/patterns.html) or the [hourly chart](specimen/data-story.html).

## Package exports

<details>
<summary>All public subpaths</summary>

| Subpath | Target | Purpose |
| --- | --- | --- |
| `@greglum/kurofoam` | `web/index.mjs` + `.d.mts` | Theme application, state reading, init script, palette & media helpers |
| `@greglum/kurofoam/tokens` | `web/tokens.mjs` + `.d.mts` | Typed JS/TS mirror of `tokens/source.json` |
| `@greglum/kurofoam/css` | `web/kurofoam.css` | Core layered CSS variables + surface/theme/contrast/density switches |
| `@greglum/kurofoam/kurofoam.css` | `web/kurofoam.css` | Alias for `@greglum/kurofoam/css` |
| `@greglum/kurofoam/tailwind.css` | `web/tailwind.css` | Tailwind CSS v4 `@theme inline` bridge |
| `@greglum/kurofoam/shadcn.css` | `web/shadcn.css` | shadcn/ui CSS variable bridge preserving `--kf-accent` |
| `@greglum/kurofoam/components.css` | `web/components.css` | Opt-in cards, buttons, badges, fields, callouts, tables, modal dialogs |
| `@greglum/kurofoam/patterns.css` | `web/patterns.css` | Opt-in page layout, type, navigation, menus, and progress |
| `@greglum/kurofoam/font.css` | `web/font.css` | `@font-face` declarations for `Kurofoam Sans`, `Kurofoam Text`, deprecated `Shelfwake Title`, and their fallbacks |
| `@greglum/kurofoam/tokens.scss` | `web/tokens.scss` | SCSS scale variables and `$kf-palettes` map |
| `@greglum/kurofoam/compat/shelfwake.css` | `web/compat/shelfwake.css` | Deprecated v0.1 `--sw-*` and `[data-contrast]` CSS bridge |
| `@greglum/kurofoam/shelfwake.css` | `web/compat/shelfwake.css` | Short alias for the Shelfwake v0.1 compat stylesheet |
| `@greglum/kurofoam/design-lint` | `web/design-lint.preset.mjs` + `.d.mts` | Static JSX and rendered audit presets for `@greglum/design-lint` |
| `@greglum/kurofoam/tokens/core` | `tokens/dist/core.tokens.json` | W3C DTCG 2025.10 non-color core tokens (scales, typography, shadows, scrims) |
| `@greglum/kurofoam/tokens/resolver` | `tokens/dist/kurofoam.resolver.json` | W3C DTCG 2025.10 8-context appearance resolver |
| `@greglum/kurofoam/tokens/manifest` | `tokens/dist/manifest.json` | Schema-validated token snapshot + WCAG/APCA audit metrics |
| `@greglum/kurofoam/tokens/oceanic/*` | `tokens/dist/oceanic.*.tokens.json` | Oceanic `light`, `dark`, `light-hc`, `dark-hc` DTCG color tokens |
| `@greglum/kurofoam/tokens/slate/*` | `tokens/dist/slate.*.tokens.json` | Slate `light`, `dark`, `light-hc`, `dark-hc` DTCG color tokens |
</details>

## Migrating from Shelfwake v0.1

Existing Shelfwake v0.1 apps upgrade without breaking changes:

1. **Web CSS & JS:** Switch `@greglum/shelfwake` to `@greglum/kurofoam`, and optionally import `@greglum/kurofoam/compat/shelfwake.css` (all 23 `--sw-*` color roles, 55 `--sw-*` variables in total) alongside `@greglum/kurofoam/components.css` (retaining `.sw-*`, `.sw-num`, and `.sw-display` selectors) while migrating to `--kf-*` and `.kf-*`.
2. **HTML attributes:** `[data-shelfwake-theme]` and `.design-theme-{light,dark}` remain supported alongside `[data-theme]`.
3. **SwiftUI:** Point your package URL at `https://github.com/greglum/kurofoam.git` and import `Kurofoam`, or keep linking the `Shelfwake` target temporarily with deprecation renames (including `ShelfwakeRadius` and the four-tuple `resolveRGB` overload).

These Shelfwake names are deprecated. They stay in every 0.x release and are removed in 1.0.0.

## Verification

```sh
./scripts/verify.sh --strict
```

This checks file length, generated-file drift, contrast and chart separation, Node tests, font binaries, the npm tarball and its strict TypeScript use, rendered CSS in headless Chromium, Swift tests and SwiftLint, Rust tests and Clippy, and secrets. `--strict` fails if a tool is missing. `--skip-tools` runs only the Node and font checks.

## Documentation

| Document | Scope |
| --- | --- |
| [DESIGN.md](DESIGN.md) | Visual contract and color table |
| [skills/kurofoam/SKILL.md](skills/kurofoam/SKILL.md) | Agent workflow, rules, and references |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Build pipeline, CSS cascade, and platform guarantees |
| [docs/porting/](docs/porting/web-react-tailwind.md) | [Web](docs/porting/web-react-tailwind.md), [SwiftUI](docs/porting/swiftui.md), [Rust](docs/porting/rust-gpui-tauri.md), and [DTCG or SCSS](docs/porting/dtcg-and-future-stacks.md) setup |
| [docs/research/agent-ready-design-systems.md](docs/research/agent-ready-design-systems.md) | Sources behind the agent guide and current standards |
| [docs/adr/](docs/adr/0001-kurofoam-identity-and-shelfwake-compatibility.md) | Decisions [0001](docs/adr/0001-kurofoam-identity-and-shelfwake-compatibility.md), [0002](docs/adr/0002-layered-css-and-light-dark-cascade.md), [0003](docs/adr/0003-zero-dependency-multi-stack-codegen.md), [0004](docs/adr/0004-warm-role-and-prose-face.md), [0005](docs/adr/0005-kurofoam-sans-and-display-typography.md), [0006](docs/adr/0006-categorical-chart-palette.md), [0007](docs/adr/0007-agent-guide-and-source-check.md), [0008](docs/adr/0008-one-brand-no-app-palettes.md) |
| [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) | Working on this repository |
| [CHANGELOG.md](CHANGELOG.md) | Releases and migration notes |
| Fonts | [Kurofoam Sans](font/kurofoam-sans/README.md), [Kurofoam Text](font/kurofoam-text/README.md), [Shelfwake Title](font/README.md) (deprecated) |

## License

Code, tokens, stylesheets, and docs are [MIT](LICENSE). The fonts are under the SIL Open Font License 1.1: [Kurofoam Sans](font/kurofoam-sans/OFL.txt) (from Instrument Sans), [Kurofoam Text](font/kurofoam-text/OFL.txt) (from Source Serif 4), and [Shelfwake Title](font/OFL.txt).
