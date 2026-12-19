# Shelfwake Title (Deprecated Compatibility Face)

Shelfwake Title is Kurofoam's legacy v0.1 to v0.3 display typeface, retained for backward compatibility via `.sw-display` and `font/shelfwake-title.woff2`. New interfaces should use [Kurofoam Sans](kurofoam-sans/README.md) (default `--kf-font-display` and `--kf-font-ui` as of v0.4.0) paired with [Kurofoam Text](kurofoam-text/README.md) for prose. Flat edges steady the broad curves. The open C and G, angled bar ends, and swept Q tail set the capitals apart. The lowercase has a tall x-height, an open e, and a curved l to distinguish it from i. Start at 32px for headlines and pair with the system UI or prose stack for long reading.

Version 0.300 opens the lowercase c and e, clarifies the cut on G, tightens the spacing after r, and adds a bullet (`U+2022`) and a minus sign (`U+2212`). It includes uppercase and lowercase letters, proportional figures, headline punctuation, Hawaiian okina (`U+02BB`) and vowels with kahako, and Latin diacritics for international names. It ships one Regular cut. Exact glyph and codepoint coverage is tracked and CI-verified in [character-map.json](character-map.json).

The original outlines live in [shelfwake-outlines.json](shelfwake-outlines.json), and the OpenType build script lives in [build-shelfwake-font.py](build-shelfwake-font.py) (alongside [shelfwake-source.zip](shelfwake-source.zip) in the [greglum/kurofoam](https://github.com/greglum/kurofoam) repository; source outlines are omitted from the npm tarball to keep installs compact).

- **Desktop:** Install `shelfwake-title.ttf` from the [greglum/kurofoam](https://github.com/greglum/kurofoam) repository (omitted from the npm tarball since v0.4.0 to preserve the 200 KB package budget).
- **Web:** Import `@greglum/kurofoam/font.css` (which declares `'Shelfwake Title'` via WOFF2 plus the metric-adjusted `'Shelfwake Title Fallback'` local fallback).
- **Rebuild from source:** From the repository root run `uv run --script font/build-shelfwake-font.py --output ./build`, or from an unpacked `shelfwake-source.zip` run `uv run --script build-shelfwake-font.py --output ./build` (pins `fonttools` and `Brotli`).
- **Verify binaries:** Run `python3 scripts/verify-font.py --check`.

Copyright 2026 Greg Lum. The font and its source are licensed under the [SIL Open Font License 1.1](OFL.txt).
