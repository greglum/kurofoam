# Kurofoam Design System

## Overview

Kurofoam is coastal light, engineered: calm surfaces, clear hierarchy, and color that always means something. One source, [tokens/source.json](tokens/source.json), compiles to web, SwiftUI, and Rust.

This file holds the visual contract. Agents building a screen should start with [skills/kurofoam/SKILL.md](skills/kurofoam/SKILL.md), which has the class list, the Swift API, and a check command. A consuming app's own `DESIGN.md` wins over this one. Open it with one factual sentence only that app can say, name its register (`editorial`, `dense-workbench`, or `native-utility`), and list the defaults it rejects.

| Surface | Character | Use for | Set with |
| --- | --- | --- | --- |
| `oceanic` (default) | Warm paper, sea-glass tints, deep blue-green dark | Editorial sites, journals, portfolios, calm consumer tools | `data-surface="oceanic"`, `.kurofoamSurface(.oceanic)`, `Surface::Oceanic` |
| `slate` | Mineral grey, agave teal, flat cards | Workbenches, calendars, tables, data stories | `data-surface="slate"`, `.kurofoamSurface(.slate)`, `Surface::Slate` |

Set the surface explicitly instead of relying on the default. Both surfaces share role names and four appearances: `light`, `dark`, `lightHighContrast`, and `darkHighContrast`.

## Data stories

Use Slate for technical graphics. Label one event in warm and context in muted foreground. Allow 24px margins at phone width. Use .kf-display for one short heading and tabular digits for aligned values. Check that the smallest observation survives in grayscale.

## Editorial style

Opt in with `data-style="editorial"` on `html` and [web/editorial.css](web/editorial.css) for pages that should read like print.

- **Palette:** warm near-white paper, deep green ink, and one dark teal for actions, links, and focus; luminous mint on deep sea green in dark mode. Status and chart roles stay with the surface, checked on these grounds.
- **Type:** Kurofoam Sans regular. `kf-ed-display` grows from 40px to 88px as tracking tightens from -0.02em to -0.04em. Labels use `kf-meta` in sentence case.
- **Structure:** hairlines (`kf-divider`) and space. Cards go flat with a hairline at 8px radius. One `kf-ed-action` per region.

## Colors

- **Teal (`primary`):** the primary action, the active selection, and focus (`ring`).
- **Ocean blue (`accent`):** links, secondary emphasis, and calendar blocks. With `shadcn.css` loaded, `--accent` is retargeted to the menu hover fill (`--muted`) and `--kf-accent` keeps the accent (teal in the editorial style).
- **Green (`success`):** passed or verified.
- **Amber (`warning`):** late items, overruns, and cautions.
- **Red (`danger`):** failures, destructive actions, and live recording.
- **Violet (`ai`):** machine-authored changes awaiting review. Assistant chrome stays neutral.
- **Clay (`warm`):** editorial highlights, story markers, and the selected item inside content. At most one per region. Never an action, link, focus ring, status, or caution.
- **`chart1` to `chart5`:** categorical series, used in order. They are separate from the status roles, so a series never reads as a warning.

Color is never the only cue. Pair it with a label, icon, or shape. Do not add pink, magenta, or neon.

Every build checks these limits:

| Check | Light and dark | High contrast |
| --- | --- | --- |
| Text on every ground and fill | 4.5:1 | 7:1 |
| Controls, focus ring, and charts | 3:1 | 4.5:1 |
| Distance between any two chart colors (OKLab x 100) | 15 in normal vision, 8 in simulated color blindness | Same |

[tokens/dist/manifest.json](tokens/dist/manifest.json) records the measured values and advisory APCA scores. WCAG 2.2 is the gate because the WCAG 3 contrast method is not settled.

<!-- generated:color-table:start -->

| Role | Oceanic Light | Oceanic Dark | Slate Light | Slate Dark | Job |
| --- | --- | --- | --- | --- | --- |
| `background` | `#f7f5ed` | `#091518` | `#eff1ee` | `#101719` | Canvas background |
| `panel` | `#edeae0` | `#060f12` | `#e4e9e6` | `#0b1113` | Sidebars, shelves, chrome |
| `surface` | `#fbfdfc` | `#112327` | `#ffffff` | `#1b2528` | Cards, inputs, list containers |
| `muted` | `#dcebe7` | `#183137` | `#d6dfe4` | `#242f33` | Quiet fills, hover states, chips |
| `elevated` | `#edf4f1` | `#162a2e` | `#f6f9fa` | `#293539` | Popovers, featured cards |
| `foreground` | `#112923` | `#eaf5f1` | `#192623` | `#e9efeb` | Primary text and headings |
| `mutedForeground` | `#435e55` | `#aac1bc` | `#445a64` | `#afbfbd` | Secondary labels and metadata |
| `border` | `#bdcdc7` | `#37545a` | `#c8d5db` | `#3c4f5a` | Quiet structural hairlines |
| `borderStrong` | `#768a84` | `#556f74` | `#78868c` | `#63747d` | High-contrast structural borders |
| `input` | `#627b73` | `#75958f` | `#5d747f` | `#839aa6` | Control and field outlines (>= 3:1) |
| `primary` | `#176359` | `#80cebc` | `#005a53` | `#6cd6cc` | Primary buttons, active checks |
| `primaryHover` | `#114b44` | `#a5e1d3` | `#02443f` | `#9be8e0` | Hover fill for primary controls |
| `primaryForeground` | `#f8fffc` | `#09201b` | `#ffffff` | `#0b1a19` | Text and icons on primary fills |
| `accent` | `#285779` | `#9fc4e0` | `#175183` | `#98cdf5` | Secondary accents, calendar events |
| `accentHover` | `#234d6a` | `#abcbe4` | `#114069` | `#a4d3f6` | Hover fill for accent controls |
| `accentForeground` | `#fbfdfc` | `#09201b` | `#ffffff` | `#0b1721` | Text and icons on accent fills |
| `ring` | `#1b7167` | `#8dd8ca` | `#087e76` | `#9eece4` | Keyboard focus ring |
| `success` | `#1c6642` | `#7dd9a8` | `#1a5d36` | `#86dfa7` | Verified pass states |
| `successForeground` | `#f8fffc` | `#09201b` | `#ffffff` | `#0b1a12` | Text and icons on solid success fills |
| `warning` | `#7f4900` | `#f2c15a` | `#784400` | `#f5c451` | Late items, overruns, cautions |
| `warningForeground` | `#fffdf9` | `#1c1300` | `#ffffff` | `#1a1200` | Text and icons on solid warning fills |
| `danger` | `#9f2d28` | `#ffaaa5` | `#982119` | `#ffb0b0` | Errors, destructive actions, live recording |
| `dangerHover` | `#8c2823` | `#ffb4b0` | `#7d1912` | `#ffb9b9` | Hover fill for danger controls |
| `dangerForeground` | `#fffafa` | `#240706` | `#ffffff` | `#240808` | Text and icons on solid danger fills |
| `ai` | `#563eb0` | `#c6b5ff` | `#5941b2` | `#cbbaff` | Audit cues for machine-authored mutations |
| `aiForeground` | `#fcfaff` | `#130b2e` | `#ffffff` | `#130b2e` | Text and icons on solid AI fills |
| `primarySubtle` | `#dbe7e5` | `#213b3c` | `#dbe9e8` | `#274044` | Tinted surface for primary callouts/badges |
| `accentSubtle` | `#dde6ea` | `#253a41` | `#dfe8ef` | `#2d3e4a` | Tinted surface for informational callouts/badges |
| `successSubtle` | `#dce8e2` | `#203c39` | `#e0eae4` | `#2b413f` | Tinted surface for verified callouts/badges |
| `warningSubtle` | `#eae4d9` | `#31392e` | `#eee6db` | `#3a3d33` | Tinted surface for caution callouts/badges |
| `dangerSubtle` | `#eee0de` | `#323639` | `#f2e1e0` | `#3c3a40` | Tinted surface for error callouts/badges |
| `aiSubtle` | `#e4e2f1` | `#2a3745` | `#e8e4f4` | `#353c4b` | Tinted surface for AI audit callouts/badges |
| `warm` | `#904311` | `#e3a06c` | `#8a3d07` | `#e7a36f` | Editorial highlights, story markers, selected content |
| `warmForeground` | `#ffffff` | `#1f1006` | `#ffffff` | `#1f1006` | Text and icons on solid warm fills |
| `warmSubtle` | `#f3dfd0` | `#34271e` | `#f3dfd0` | `#34271e` | Sunrise tint for editorial highlights |
| `chart1` | `#158f7e` | `#3bb28e` | `#158f7e` | `#3bb28e` | Categorical series 1, sea teal |
| `chart2` | `#185486` | `#3b87b5` | `#185486` | `#3b87b5` | Categorical series 2, deep blue |
| `chart3` | `#b17511` | `#bb9a20` | `#b17511` | `#bb9a20` | Categorical series 3, ochre |
| `chart4` | `#8b70ca` | `#a38aec` | `#8b70ca` | `#a38aec` | Categorical series 4, violet |
| `chart5` | `#80382b` | `#c8624f` | `#80382b` | `#c8624f` | Categorical series 5, clay |

<!-- generated:color-table:end -->

## Typography

- **[Kurofoam Sans](font/kurofoam-sans/README.md):** web controls, labels, tables, and headings. Weights 400 to 700.
- **[Kurofoam Text](font/kurofoam-text/README.md):** web prose at 14px to 20px. Both faces support the spacing ʻokina (U+02BB).
- **SF Pro text styles:** all Apple text, so Dynamic Type and Bold Text work. Use `.kurofoamDisplayText()` for rounded titles.
- **SF Mono or Menlo:** code.
- **Numbers that align or change:** tabular numerals with `.kf-num` or `.kurofoamMonospacedDigits()`.

The scale runs from `xs` (12px) to `display` (44px). [Shelfwake Title](font/README.md) is deprecated and only serves `.sw-display`.

## Layout

- **Grid:** 4pt steps: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Density:** `comfortable` for reading and mixed use, `compact` for tables and workbenches. Compact changes size, never contrast or touch targets.
- **Workbenches:** a quiet 232px sidebar on `panel`, then the main table, board, or timeline above the fold. Give identifier columns the spare width. Make horizontal scrolling visible, and stack boards to one lane on narrow screens.
- **Reflow and touch:** no page-level horizontal scroll at 320px. Touch targets are at least 44px in both densities.

## Elevation & Depth

- `slate` cards are flat with a hairline border. Elevated cards step up to `border-strong`.
- `oceanic` cards have a soft shadow in light mode only.
- Shadows on `slate`, and in any dark mode, belong to floating layers: popovers, drawers, and dialogs.
- Do not blur content cards or list rows. System bars and sheets on Apple platforms keep their own material.

## Shapes

| Shape | `oceanic` | `slate` |
| --- | --- | --- |
| Card (`--kf-card-radius`) | 20px | 12px |
| Tile (`--kf-tile-radius`) | 12px | 8px |
| Control | 8px | 8px |

Feature cards may use 28px (`--kf-radius-editorial`); the editorial style uses 8px. Pills are for badges, filters, and its one action.

## Motion & Micro-interaction

Motion explains a change the user made. Nothing loops, bounces, or animates on page load.

| Purpose | Duration | Easing |
| --- | --- | --- |
| State change: hover, press, toggle | `--kf-duration-fast` (120ms) | `--kf-ease-calm` |
| Element enters: menu, toast | `--kf-duration-base` (180ms) | `--kf-ease-out` |
| Element leaves | `--kf-duration-fast` (120ms) | `--kf-ease-calm` |
| Panel or page region moves | `--kf-duration-slow` (260ms) | `--kf-ease-out` |

Durations become 0 under reduced motion on web. In SwiftUI, pass `accessibilityReduceMotion` to `KurofoamMotion.calm(reduceMotion:)`.

## Voice & Content Strategy

- Use plain English, short sentences, and sentence case. Never use em dashes.
- Buttons start with a verb and name the object: "Delete release", not "Confirm".
- An error says what failed and what to do next. Loading, empty, stale, and zero look different from each other.

## Components

- **Web:** [web/components.css](web/components.css) has controls, containers, and status. [web/patterns.css](web/patterns.css) has page layout, type, navigation, and menus. [web/editorial.css](web/editorial.css) has the editorial style. [references/web.md](skills/kurofoam/references/web.md) lists every class.
- **SwiftUI:** cards, buttons, and badges are Kurofoam. Bars, sheets, lists, and fields stay native. See [references/swift.md](skills/kurofoam/references/swift.md).
- **One primary action per region**, including dialog footers and toolbars.
- **Badges** mark states that need a person to act, and active filters. Durations, counts, and timestamps are muted text.
- **High contrast:** `--kf-subtle-control-border` is transparent normally and strong in high contrast, so quiet controls keep an edge.

## Do's and Don'ts

| Do | Don't |
| --- | --- |
| Open a tool on its real work: the table, board, or timeline | Open with a row of equal metric cards |
| Use a heading and space to group content | Nest a card inside a card |
| Use a callout, badge, or full border for emphasis | Add a colored stripe down one side |
| Change border or fill on hover | Lift or scale cards on hover |
| Write headings in sentence case | Add uppercase tracked eyebrows |
| Use a semantic role | Paste a hex value or a Tailwind hue |
| Report a missing role or component | Invent a one-off value |
