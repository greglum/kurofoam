# Kurofoam Agent Guide

Kurofoam (`@greglum/kurofoam`, Swift `Kurofoam`, Rust `kurofoam-tokens`) is a zero-runtime-dependency coastal design system compiled from one source of truth.

## Single Source of Truth

1. Edit semantic colors, scales, density, typography, motion, or elevation ONLY in [tokens/source.json](tokens/source.json). Every build checks it with `validateSource` in [scripts/lib/validate.mjs](scripts/lib/validate.mjs). The build does not read [tokens/schema.json](tokens/schema.json), so update that file by hand when the shape changes.
2. Regenerate all derived artifacts (DTCG, CSS, Tailwind, shadcn, SCSS, JS/TS, Xcode Asset Catalog, Swift files, Rust crate, the agent skill, and the [DESIGN.md](DESIGN.md) color table) with `node scripts/build.mjs`.
3. Never hand-edit generated files under `tokens/dist/`, `Sources/Kurofoam/Generated/`, `Sources/Kurofoam/Resources/`, `crates/kurofoam-tokens/src/generated_*.rs`, `skills/`, `web/kurofoam.css`, `web/editorial-tokens.css`, `web/tailwind.css`, `web/shadcn.css`, `web/tokens.*`, or `web/compat/`.

## Directory Ownership

- `scripts/`: Shared libraries (`lib/color.mjs`, `lib/model.mjs`, `lib/validate.mjs`, `lib/cdp.mjs`, `lib/verify-browser-probes.mjs`, `lib/verify-patterns-probe.mjs`), modular build emitters (`emit-dtcg.mjs`, `emit-web.mjs`, `emit-web-editorial.mjs`, `emit-web-types.mjs`, `emit-swift.mjs`, `emit-rust.mjs`, `emit-docs.mjs`, `emit-agents.mjs`, `build.mjs`), browser CDP check (`verify-browser.mjs`), font table verifier (`verify-font.py`), consumer packaging smoke check (`verify-pack.mjs`), and verification runner (`verify.sh`).
- `web/`: Public runtime (`index.mjs`, `index.d.mts`), layered primitives (`components.css`), page patterns (`patterns.css`), editorial style (`editorial.css`), font face (`font.css`), and `@greglum/design-lint` presets (`design-lint.preset.mjs`, `design-lint.preset.d.mts`).
- `agents/usage.json`: Hand-written source for the agent skill. Update it whenever you add, rename, or remove a `kf-` class or public Swift API. The build fails if they disagree.
- `bin/`: The `kurofoam check` command (`kurofoam.mjs`, `source-check.mjs`) that consuming apps run. It has no dependencies and reads its class and token lists from `web/`.
- `Sources/Kurofoam/` & `Sources/Shelfwake/`: Swift 6 modifiers/styles and deprecated `Shelfwake` compatibility target.
- `crates/kurofoam-tokens/`: `#![no_std]` + `#![forbid(unsafe_code)]` Rust token crate.
- `test/` & `Tests/KurofoamTests/`: Case-safe test directories (lowercase `test/` for Node, uppercase `Tests/` for SwiftPM) for Linux/macOS parity.

## Mandatory verification gate

Run `./scripts/verify.sh --strict` before finishing any task (pass `--skip-tools` when only Node/font checks apply). It enforces file line limits (`<= 400` lines for every checked code, stylesheet, HTML, shell, and `schema.json` file; `<= 500` lines only for `tokens/source.json`), zero codegen drift, WCAG AA/AAA and chart separation checks, fast Node unit/negative tests, font binary checks, headless Chromium DOM/a11y checks (`$CHROME_PATH`), `npm pack` + strict TypeScript consumer checks (`NodeNext` and `Bundler`), `swift test`, `swiftlint lint --strict`, `cargo test`, `cargo clippy --all-targets -- -D warnings`, and `gitleaks`.

## Non-Negotiable Rules

- Never introduce runtime dependencies in `package.json`, `Package.swift`, or `Cargo.toml` (`devDependencies` holds only lockfile-pinned `typescript` for strict typecheck verification).
- Keep CSS inside `@layer kurofoam.tokens, kurofoam.base, kurofoam.components` with zero `!important` and zero `transition: all`.
- Never use em dashes (`\u2014`) in source code or documentation, and never commit secrets or 1Password (`op` URI scheme) vault references.
