# ADR 0004: Warm role family and Kurofoam Text prose face

- **Status:** Accepted (2026-12-13, Kurofoam v0.3.0)
- **Decision owner:** Greg Lum
- **Note:** [ADR 0006](0006-categorical-chart-palette.md) later gave `chart1` to `chart5` their own colors.

## Context

A design review of a Kurofoam consumer site said it read as an "AI default": a near-black teal ground with one mint accent, Inter for all body text, and rounded panels everywhere. Greg approved two changes for the design system itself, so every consuming app inherits them: a warm second color beside teal, and a prose face to replace Inter.

## Decision 1: a `warm` role family

Kurofoam adds `warm`, `warmForeground`, and `warmSubtle` to both surfaces in all four appearances, and `chart5` now mirrors `warm` the way `chart1` to `chart4` mirror `primary`, `accent`, `warning`, and `ai`.

The hues come from Greg's photographs. Sampling the most saturated warm pixels in OKLCH gave sunrise at hue 63 (the sun over a sea of clouds), sunset clay at hue 41, and red canyon walls at hue 32. Light appearances use hue 48, between the clay samples and amber `warning` (hue 64), and away from red `danger` (hue 27). Dark appearances use hue 58, a sunrise apricot that sits between pink `danger` (hue 23) and yellow `warning` (hue 84). The subtle tint keeps the hue at low chroma, so it reads as a sunrise blush rather than the grey-green `warningSubtle`.

| Appearance | Oceanic `warm` | Slate `warm` | Min. ratio on any ground (Oceanic / Slate) |
| --- | --- | --- | --- |
| Light | `#904311` | `#8a3d07` | 5.70 / 5.65 (AA 4.5) |
| Dark | `#e3a06c` | `#e7a36f` | 6.20 / 5.85 (AA 4.5) |
| Light high contrast | `#763202` | `#743101` | 7.33 / 7.24 (AAA 7.0) |
| Dark high contrast | `#f0b283` | `#f3b586` | 8.32 / 7.80 (AAA 7.0) |

`warm` joins the validator's ink, solid-pair, and subtle-pair checks, and the 15% self-tint test on `muted`. No threshold changed.

Role discipline lives in [DESIGN.md](../../DESIGN.md): warm marks editorial highlights, story markers, and selected items inside content. It never marks a primary action, a link, focus, a status, or a caution.

## Decision 2: Kurofoam Text, a Source Serif 4 subset, for prose

The prose face had to be SIL OFL 1.1 (so it can be bundled), variable in weight, sharp at 16 to 18px, and able to set the site's Hawaiian copy: the okina `U+02BB` and the ten vowels with a kahako. Common AI-site defaults (Inter, Geist, Manrope, DM Sans, Plus Jakarta Sans, Space Grotesk) and display or novelty faces were out.

A coverage screen of twelve faces removed Atkinson Hyperlegible Next and Wix Madefor Text (no okina, no O with a macron), and Hanken Grotesk, Instrument Sans, Mona Sans, Radio Canada, and Newsreader (no okina). Three finalists were compared in [specimen/prose-faces.html](../../specimen/prose-faces.html) under Shelfwake Title headings and beside system-UI controls:

| Face | Okina advance | x-height | Latin subset | Result |
| --- | --- | --- | --- | --- |
| Source Serif 4 4.004 | 212 units | 0.475 em | 40.6 KB | **Chosen** |
| Literata 3.103 | 0 units | 0.507 em | 39.7 KB | Rejected: the okina is a zero-width glyph that lands on the next letter, so "Hawaiʻi" reads as "Hawaïi" |
| Red Hat Text 1.030 | 250 units | 0.488 em | 23.0 KB | Rejected: a humanist sans so close to SF Pro that prose and controls blur together, and a corporate brand face |

Source Serif 4 won because:

- Its okina is a real spacing letter, and every kahako vowel is drawn.
- A text serif under the geometric Shelfwake Title and beside SF Pro controls gives three clearly separate voices, which is the opposite of one sans everywhere.
- It ships a true italic, so emphasis is not a slanted roman.
- At opsz 16 and weights 400 to 700 its Latin file is 40.6 KB, smaller than the 42.8 KB Inter file it replaces on the reference site.

Upstream Adobe releases reserve the name "Source", so the subset is renamed Kurofoam Text. The optical-size axis is pinned at 16 because a live axis changes glyph widths with size, which would need one fallback per size band. Italic Latin Extended is left out to keep the npm package under its 200 KB budget.

## Consequences

- `Palette` (Rust), `KurofoamModeValues` and `KurofoamBadgeTone` (Swift), and the TypeScript token types gain fields or cases. Code that builds these by hand, or switches over `KurofoamBadgeTone` exhaustively, must add `warm`. See the v0.3.0 migration notes in [CHANGELOG.md](../../CHANGELOG.md).
- `chart5` changes color in every appearance (it now equals `warm`).
- `typography.prose` names Kurofoam Text. Consumers that do not import `font.css` fall back to Georgia or Times, not to a sans.
