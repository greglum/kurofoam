# ADR 0001: Kurofoam Identity and Shelfwake Compatibility

## Status

Accepted (2026-12-10)

- **Note:** [ADR 0005](0005-kurofoam-sans-and-display-typography.md) later moved the default display typeface to Kurofoam Sans in v0.4.0 and deprecated Shelfwake Title.
- **Note (2026-12-23):** The compatibility targets in decision 3 and the `.sw-*` classes stay in every 0.x release and are removed in 1.0.0. Shelfwake Title keeps its name (decision 2). Whether it stays in the package after 1.0.0 is not decided.

## Context

The design system started at `v0.1.0` under the name `Shelfwake` while serving applications branded around Greg's dog Kuro (`kurokeep`, `kuro-fetch`, `kuro-suite-design`). Consumers requested unifying the design system under the Kuro family name without breaking existing `v0.1.0` integrations or abandoning the original `Shelfwake Title` OFL typeface.

## Decision

1. Promote **Kurofoam** as the shared design system brand (`@greglum/kurofoam`, Swift module `Kurofoam`, Rust crate `kurofoam-tokens`, prefix `--kf-*` and `.kf-*`).
2. Keep **Shelfwake Title** (`font/`) as the bundled display typeface name under its existing SIL OFL 1.1 license.
3. Ship deprecated compatibility targets (`Shelfwake` Swift product forwarding to `Kurofoam`, `web/compat/shelfwake.css` mapping `--sw-*` and `[data-shelfwake-theme]`, and deprecated aliases in `web/index.mjs` and `web/design-lint.preset.mjs`) so v0.1 consumers can migrate without breaking changes.

## Consequences

Existing consumers like `kuro-fetch` continue compiling cleanly while gaining compiler deprecation hints pointing directly to the new `Kurofoam` APIs.
