# ADR 0005: Kuroform Sans for UI and default display typography

- **Status:** Accepted (2026-12-19, Kuroform v0.4.0)
- **Decision owner:** Greg Lum

## Context

In v0.3.0, Kuroform replaced Inter in `--kf-font-prose` with Kuroform Text (a Source Serif 4 4.004 subset), leaving `--kf-font-ui` on device system defaults and `--kf-font-display` on Shelfwake Title (hand-coded geometric outlines). Real application work in a consuming workbench app and a visual critique of Greg's GitHub profile exposed two gaps:

1. Cross-platform UI typography drifted between SF Pro (macOS), Segoe UI (Windows), and consumer apps falling back to Inter.
2. Shelfwake Title's hand-authored Bezier outlines looked synthetic and inconsistent at display and numeric sizes (for example `3`, `1`, `9`, `8`, `e`, `g`, `r`).

## Decision

Bundle **Kuroform Sans** (`font/kuroform-sans/kuroform-sans-latin.woff2`, SIL OFL 1.1), a deterministic subset of **Instrument Sans** (by Rodrigo Fuenzalida and Jordan Egstad, Google Fonts commit `8308743`), pinned at `wdth 100` with variable weights `400` to `700`.

- Set `--kf-font-ui` and default `--kf-font-display` (`meta.displayFont`) to `'Kuroform Sans'` with Chromium-measured local fallbacks (`Helvetica Neue` at `99.88%` and `Arial` / `Liberation Sans` at `100.76%`).
- Set `.kf-display` to `font-weight: 600` (`--kf-weight-semibold`) with `-0.025em` tracking.
- Keep **Kuroform Text** (Source Serif 4 4.004, `opsz 16`) as `--kf-font-prose` for paragraphs, captions, and editorial leads, and for any prose containing the Hawaiian okina (`U+02BB`), which Instrument Sans does not ship.
- Keep **Shelfwake Title** as a deprecated compatibility face (`web/font.css`, `.sw-display`, `font/shelfwake-title.woff2`), omitting desktop-only `font/shelfwake-title.ttf` from the npm tarball to preserve the 200 KB package budget.

## Candidates Evaluated

| Face | `tnum` punctuation | `tnum` zero | Result |
| --- | --- | --- | --- |
| Instrument Sans (`wdth 100`, `400..700`) | Narrow `,` `.` `:` (255 units) | Plain unslashed (2 contours) | **Chosen** |
| Schibsted Grotesk | Widens `,` `.` `:` to digit width | Plain | Rejected: caused gaps in `"Dec 10 , 2026"` and `"1 , 200"` across hundreds of tabular readouts |
| Mona Sans | Narrow | Slashed (`4Ø h`) | Rejected: slashed tabular zero reads poorly in UI durations and dates |
| Inter / Geist / Manrope / DM Sans | Narrow | Plain | Rejected: overused AI-default sans faces |

Build-time assertions in `font/kuroform-sans/build-kuroform-sans.py` enforce SHA-256 source pinning, all ten Hawaiian kahako vowels in `cmap`, `tnum` mappings on `0` to `9` with no widening of `,`, `.`, or `:`, and `<= 2` contours on `zero.tf`. Headless Chromium (`scripts/verify-browser.mjs`) also verifies `Kuroform Sans` loads and tabular punctuation matches proportional width within `0.5px`.

## Consequences

- Every Kuroform web app gets one cohesive, minimalist foundry sans for display and UI chrome, paired with Source Serif 4 (`Kuroform Text`) for editorial prose and `SF Mono` / `Menlo` for code.
- `.sw-display` explicitly binds `'Shelfwake Title'` so legacy v0.1 to v0.3 consumers keep rendering identically while migrating to `.kf-display`.
- `font/shelfwake-title.ttf` remains tracked in git for desktop installation and `scripts/verify-font.py`, and is omitted from the npm tarball.
