# Kurofoam tokens

Values change with surface, theme, and contrast, so use names, never copied hex. On web a role is `var(--role)` or a Tailwind utility such as `bg-surface`. In Swift it is a palette property such as `mutedForeground`.

| Role | Job |
| --- | --- |
| `background` | Canvas background |
| `panel` | Sidebars, shelves, chrome |
| `surface` | Cards, inputs, list containers |
| `muted` | Quiet fills, hover states, chips |
| `elevated` | Popovers, featured cards |
| `foreground` | Primary text and headings |
| `muted-foreground` | Secondary labels and metadata |
| `border` | Quiet structural hairlines |
| `border-strong` | High-contrast structural borders |
| `input` | Control and field outlines (>= 3:1) |
| `primary` | Primary buttons, active checks |
| `primary-hover` | Hover fill for primary controls |
| `primary-foreground` | Text and icons on primary fills |
| `accent` | Secondary accents, calendar events |
| `accent-hover` | Hover fill for accent controls |
| `accent-foreground` | Text and icons on accent fills |
| `ring` | Keyboard focus ring |
| `success` | Verified pass states |
| `success-foreground` | Text and icons on solid success fills |
| `warning` | Late items, overruns, cautions |
| `warning-foreground` | Text and icons on solid warning fills |
| `danger` | Errors, destructive actions, live recording |
| `danger-hover` | Hover fill for danger controls |
| `danger-foreground` | Text and icons on solid danger fills |
| `ai` | Audit cues for machine-authored mutations |
| `ai-foreground` | Text and icons on solid AI fills |
| `primary-subtle` | Tinted surface for primary callouts/badges |
| `accent-subtle` | Tinted surface for informational callouts/badges |
| `success-subtle` | Tinted surface for verified callouts/badges |
| `warning-subtle` | Tinted surface for caution callouts/badges |
| `danger-subtle` | Tinted surface for error callouts/badges |
| `ai-subtle` | Tinted surface for AI audit callouts/badges |
| `warm` | Editorial highlights, story markers, selected content |
| `warm-foreground` | Text and icons on solid warm fills |
| `warm-subtle` | Sunrise tint for editorial highlights |
| `chart1` | Categorical series 1, sea teal |
| `chart2` | Categorical series 2, deep blue |
| `chart3` | Categorical series 3, ochre |
| `chart4` | Categorical series 4, violet |
| `chart5` | Categorical series 5, clay |

With `shadcn.css`, `--accent` is the menu hover fill and `--kf-accent` is the accent color.

## Scales

- **Space (`--kf-space-*`), px:** `0` 0, `1` 4, `2` 8, `3` 12, `4` 16, `5` 20, `6` 24, `8` 32, `10` 40, `12` 48, `16` 64
- **Radius (`--kf-radius-*`), px:** `none` 0, `xs` 4, `sm` 6, `md` 8, `lg` 12, `xl` 20, `editorial` 28, `pill` 9999. Prefer `--kf-card-radius` and `--kf-tile-radius`, which follow the surface.
- **Text (`--kf-text-*`), px:** `xs` 12, `sm` 13, `base` 14, `md` 16, `lg` 20, `xl` 24, `2xl` 32, `display` 44. Each has a matching `--kf-leading-*` and `--kf-tracking-*`.
- **Editorial:** `data-style="editorial"` swaps ground, ink, border, primary, accent, and ring for paper, green ink, and teal. `--kf-ed-display-size` and `--kf-ed-display-tracking` follow the viewport.
- **Layers (`--kf-z-*`):** `base` 0, `sticky` 20, `popover` 40, `modal` 60, `toast` 80
- **Density:** control height 36px comfortable, 32px compact. Use `--kf-control-height`, `--kf-card-pad`, and `--kf-font-size-body`.

## Charts

Use `chart1` to `chart5` in order (`var(--chart1)` in CSS, `bg-chart-1` in Tailwind), with 2px lines, `border` gridlines, and `muted-foreground` axis text. Label each series at its end and offer the numbers in a table. Vary the marker or dash so series survive forced colors and print.

## Motion

| Change | Duration | Easing |
| --- | --- | --- |
| Press or hover | `--kf-duration-fast` (120ms) | `--kf-ease-calm` |
| Element enters | `--kf-duration-base` (180ms) | `--kf-ease-out` |
| Element leaves | `--kf-duration-fast` (120ms) | `--kf-ease-calm` |
| Panel or page region | `--kf-duration-slow` (260ms) | `--kf-ease-out` |

Durations become 0 under reduced motion. Animate only to explain a change the user made. A state change may transition color, border color, and fill. An element that enters, leaves, or moves animates only opacity and transform.
