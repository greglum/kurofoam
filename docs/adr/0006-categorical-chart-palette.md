# ADR 0006: A categorical chart palette with a separation gate

- **Status:** Accepted (2026-12-23, Kurofoam v0.6.0)
- **Decision owner:** Greg Lum
- **Supersedes:** the part of [ADR 0004](0004-warm-role-and-prose-face.md) that made `chart5` mirror `warm`

## Context

`chart1` to `chart5` copied `primary`, `accent`, `warning`, `ai`, and `warm`. That caused two problems.

1. **Series were hard to tell apart.** In light mode `chart3` and `chart5` were 3.2 to 3.9 apart (OKLab distance x 100), and 0.2 to 0.6 under simulated protanopia. In dark mode `chart2` and `chart4` fell to between 1.2 and 4.2 under simulated deuteranopia. The build only checked contrast against the ground.
2. **Series borrowed status meaning.** The third series looked like a warning, and the fourth like an AI edit.

## Decision

Give charts their own five colors: sea teal, deep blue, ochre, violet, and clay. Both surfaces share them, with one set for each appearance.

The build now fails if any two series are closer than 15 in normal vision, or 8 under simulated protanopia, deuteranopia, or tritanopia (Machado 2009). Contrast against `background` and `surface` stays at 3:1, or 4.5:1 in high contrast.

## Consequences

- Chart colors change in every appearance on web, Swift, and Rust. Role names do not.
- `--chart1` to `--chart5` no longer equal `--primary`, `--accent`, `--warning`, `--ai`, and `--warm`. Code that relied on them for interactive, status, or editorial meaning must use those roles directly.
- Series still need direct labels or a legend. Five is the limit: group the rest as "Other".
