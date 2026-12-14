# Kuroform Text

Kuroform Text is Kuroform's prose face: a subset of [Source Serif 4](https://github.com/adobe-fonts/source-serif) 4.004, taken from the Google Fonts build at commit `b1748cc` and renamed so the modified files carry their own family name. It sets paragraphs, captions, and long descriptions at 14px to 20px. Headings use Shelfwake Title, and controls use system UI.

- **Axes:** weights 400 to 700 stay variable. The optical-size axis is pinned at 16, so one metric-adjusted fallback fits every prose size.
- **Files:** `kuroform-text-latin.woff2` (Latin-1, the Hawaiian okina `U+02BB`, the ten vowels with a kahako, and common punctuation, about 40 KB), `kuroform-text-latin-ext.woff2` (the rest of Latin Extended, loaded only when a page uses it), and `kuroform-text-italic-latin.woff2` (true italic for the same Latin range). Italic Latin Extended letters fall back to a slanted roman.
- **Features:** kerning, ligatures, contextual alternates, mark positioning, case forms, and tabular, lining, proportional, and oldstyle figures.
- **Fallbacks:** `'Kuroform Text Fallback'` (Georgia at `size-adjust: 105.4%`) and `'Kuroform Text Fallback Times'` (Times New Roman, Liberation Serif, or Tinos at `115.2%`), measured in Chromium at 17px on 2026-12-13.
- **Web:** import `@greglum/kuroform/font.css`, then use `var(--kf-font-prose)` or `.kf-prose`.
- **Rebuild:** from the repository root run `uv run --script font/kuroform-text/build-kuroform-text.py`. The script downloads the pinned sources, checks their SHA-256, and rewrites the WOFF2 files and [manifest.json](manifest.json). The build is deterministic.
- **Verify:** `python3 scripts/verify-font.py --check` compares each file's SHA-256 and size with the manifest; the headless Chromium check confirms the face loads and the okina has a visible advance.

Why this face, and the two candidates it beat, are recorded in [ADR 0004](../../docs/adr/0004-warm-role-and-prose-face.md) and shown in [specimen/prose-faces.html](../../specimen/prose-faces.html).

Source Serif 4 is copyright 2014 The Source Serif 4 Project Authors and licensed under the [SIL Open Font License 1.1](OFL.txt). Adobe's upstream release reserves the font name "Source", so this modified subset is named Kuroform Text.
