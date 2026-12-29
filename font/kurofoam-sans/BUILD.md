# Kurofoam Sans

Kurofoam Sans is Kurofoam's UI and default display typeface: a subset of [Instrument Sans](https://github.com/Instrument/instrument-sans) by Rodrigo Fuenzalida and Jordan Egstad, taken from the Google Fonts build at commit `8308743` and renamed so the modified file carries its own family name. It sets display headings, navigation, controls, labels, tables, and numeric readouts. Long-form prose uses [Kurofoam Text](../kurofoam-text/README.md).

- **Axes:** weights 400 to 700 stay variable. The width axis is pinned at 100 so metrics stay stable and predictable across platforms.
- **File:** `kurofoam-sans-latin.woff2` (basic Latin, Latin-1, all ten Hawaiian kahako vowels, and UI punctuation, about 27 KB).
- **Tabular figures:** `tnum` maps digits `0` to `9` to tabular glyphs (`*.tf`) with an unslashed zero (`zero.tf`, two contours) while keeping comma, period, and colon at their natural narrow widths so dates and numbers never gap.
- **Hawaiian text.** The source lacks U+02BB and U+02BC. The subset gives both letters independent glyphs based on the corresponding quote outlines, without quote kerning. Use NFC text for kahakō. Standalone combining accents are outside the subset.
- **Display alternates.** The display class selects alternate R, G, 2 and ampersand forms (ss05, ss07, ss10 and ss11). Body copy keeps the standard glyphs.
- **Web:** import `@greglum/kurofoam/font.css`, then use `var(--kf-font-ui)` or `var(--kf-font-display)` / `.kf-display`.
- **Rebuild:** from the repository root run `uv run --script font/kurofoam-sans/build-kurofoam-sans.py`. The script downloads the pinned source and license, checks both SHA-256 digests, verifies kahako coverage and `tnum` punctuation rules, and rewrites the WOFF2 file, [OFL.txt](OFL.txt), and [manifest.json](manifest.json).
- **Verify:** `python3 scripts/verify-font.py --check` compares the binary's SHA-256, size, and WOFF2 header against the manifest; the headless Chromium audit checks the face loads and tabular punctuation matches proportional widths.

Design rationale and rejected alternatives are recorded in [ADR 0005](../../docs/adr/0005-kurofoam-sans-and-display-typography.md).
