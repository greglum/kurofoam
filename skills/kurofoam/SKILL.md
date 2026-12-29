---
name: kurofoam
description: Build, restyle, or review UI with the Kurofoam design system (web, React, Tailwind, shadcn/ui, SwiftUI). Use for any screen, component, theme, color, chart, or layout work in an app that depends on Kurofoam. Not for backend-only changes.
---

# Kurofoam 0.7.0

## Workflow

1. Read the app's own `DESIGN.md` and existing components. They win over this skill.
2. State the screen's one job, its primary action, and its surface: `slate` or `oceanic`.
3. Open only the reference you need:
   - Web, React, or Tailwind: [references/web.md](references/web.md)
   - SwiftUI: [references/swift.md](references/swift.md)
   - Color roles, scales, density, and motion: [references/tokens.md](references/tokens.md)
4. Build with real content. Cover loading, empty, error, and long-text states.
5. Run `node node_modules/@greglum/kurofoam/bin/kurofoam.mjs check <paths>` and fix every finding. Without the npm package, run `bin/kurofoam.mjs` from a Kurofoam checkout. Never use bare `npx kurofoam`: that name could resolve to another package. It exits 0 when clean, 1 with findings, and 2 when it could not check. Waive a real exception with a `kurofoam-ignore: <reason>` comment on that line or alone on the line above, or `kurofoam-ignore-file: <reason>` in a file that defines tokens or holds color data.
6. Look at the result in light, dark, and high contrast, at 320px and full width, using only the keyboard. The check reads source, so it cannot judge hierarchy or layout.

## Rules

- Set the surface explicitly: `slate` for dense tools and technical graphics, `oceanic` for editorial and calm consumer screens. Do not mix them on one screen.
- For data stories, give one comparison most of the space. Label marks in place and verify single observations remain visible at phone width.
- For editorial screens, set `data-style="editorial"` on `html`: hairlines and space instead of cards, one `kf-ed-display`, one `kf-ed-action` per region.
- Use one primary action per region. Every other action is secondary or quiet.
- Take color, type, spacing, radius, shadow, and motion from Kurofoam. If nothing fits, report the gap instead of inventing a value.
- Reuse the app's own components first, then Kurofoam classes or modifiers, then semantic tokens. Do not recreate a primitive that exists.
- Group with space. Use `space-2` or `space-3` inside a group, `space-4` inside a section, and `space-8` between sections. If the gaps match, the groups disappear.
- Lead with the main work at full width. On wide screens, put supporting sections side by side instead of in one long column.
- Color never carries meaning alone. Pair it with a label, icon, or shape.
- `ai` marks machine-authored changes awaiting review. `warm` marks editorial highlights. Neither is decoration.
- Chart series use `chart1` to `chart5` in order and stay with their entity when filters change. Status colors never stand in for a series. Label series directly or add a legend.
- Badges are for states that need action and for filters. Counts, dates, and durations are plain text with tabular numerals.
- Design loading, empty, error, and stale states with the main state. An error says what failed and what to do next.
- Use sentence case, short verb-first button labels, and real content in examples.
- Do not add uppercase tracked eyebrows, colored side stripes, nested cards, hover lift, gradient text, glows, or opening rows of equal metric cards.
