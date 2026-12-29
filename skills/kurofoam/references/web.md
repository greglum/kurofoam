# Kurofoam for web

```css
@import "@greglum/kurofoam/css";
@import "@greglum/kurofoam/font.css";
@import "@greglum/kurofoam/components.css";
@import "@greglum/kurofoam/patterns.css";
@import "@greglum/kurofoam/editorial.css"; /* only for the editorial style */
```

Set `data-surface`, `data-theme`, `data-contrast`, and `data-density` on `html`, or call `applyKurofoamTheme`. With Tailwind v4 or shadcn/ui, also import `tailwind.css` and `shadcn.css`, and put this line before `@import "tailwindcss"`:

```css
@layer theme, base, kurofoam.tokens, kurofoam.base, kurofoam.components, components, utilities;
```

This is the whole class list. A `kf-` class that is not here does not exist.

## Page shape

```html
<body class="kf-page">
  <a class="kf-skip-link" href="#main">Skip to releases</a>
  <div class="kf-app">
    <aside class="kf-sidebar kf-stack">...</aside>
    <main class="kf-main kf-stack" id="main" style="--kf-gap: var(--kf-space-8)">
      <header class="kf-page-head">...</header>
      <section class="kf-stack" style="--kf-gap: var(--kf-space-3)">main table, board, or timeline</section>
      <div class="kf-grid" style="--kf-gap: var(--kf-space-8); --kf-grid-min: 300px">
        <section class="kf-stack" style="--kf-gap: var(--kf-space-3)">chart</section>
        <section class="kf-stack" style="--kf-gap: var(--kf-space-3)">form</section>
      </div>
    </main>
  </div>
</body>
```

## Page and layout

- `kf-page`: Put on `body`. Sets ground, ink, UI face, size, and line height.
  - `<body class="kf-page">`
- `kf-app`: Sidebar shell for tools. Collapses to one column below 768px. Set `--kf-main-width` to change the content width.
  - Parts: `kf-sidebar`, `kf-main`
  - `<div class="kf-app"><aside class="kf-sidebar">...</aside><main class="kf-main kf-stack">...</main></div>`
- `kf-page-head`: Page title on the left, actions on the right. Wraps when narrow.
  - `<header class="kf-page-head"><h1 class="kf-title">Releases</h1><button class="kf-btn kf-btn-primary">New release</button></header>`
- `kf-stack`: Vertical rhythm. Set `--kf-gap` to a space token to tighten or loosen.
  - `<div class="kf-stack" style="--kf-gap: var(--kf-space-2)">...</div>`
- `kf-cluster`: Wrapping row for buttons, filters, and badges.
- `kf-grid`: Equal columns that reflow without breakpoints. Set `--kf-grid-min` for the minimum column width.
- `kf-scroll`: Wide tables and code. Keyboard users need `tabindex="0"`, a role, and a name.
  - `<div class="kf-scroll" tabindex="0" role="region" aria-label="Release history"><table class="kf-table">...</table></div>`

## Type

- `kf-title`: The page title. One per page.
- `kf-heading`: Section, card, and dialog headings. Pick `h2` or `h3` by document order.
- `kf-lead`: One introductory paragraph in the prose face.
- `kf-meta`: Dates, counts, captions, and other secondary text.
- `kf-display`: Medium weight and alternate glyphs for a short, balanced heading. Set the size with a `--kf-text-*` token.
- `kf-prose`: Prose face for reading passages. Both families support Hawaiʻi.
- `kf-num`: Tabular numerals for values that align or change in place.
- `kf-link`: Links inside text. Navigation uses `kf-nav-item`.

## Actions and choices

- `kf-btn`: Actions. Bare `kf-btn` is secondary. Danger is only for destructive actions.
  - Variants: `kf-btn-primary`, `kf-btn-quiet`, `kf-btn-danger`, `kf-btn-pill`
  - `<button type="button" class="kf-btn kf-btn-primary">Save changes</button>`
- `kf-seg`: Two to five short, mutually exclusive views. Buttons carry `aria-pressed`.
  - `<div class="kf-seg" role="group" aria-label="Range"><button type="button" aria-pressed="true">Week</button><button type="button" aria-pressed="false">Month</button></div>`
- `kf-nav`: Primary navigation. Mark the current page with `aria-current="page"`.
  - Parts: `kf-nav-item`
  - `<nav class="kf-nav" aria-label="Main"><a class="kf-nav-item" href="/releases" aria-current="page">Releases</a></nav>`
- `kf-menu`: Popover list of actions. Uses the native `popover` attribute, and the app sets its position.
  - Parts: `kf-menu-item`, `kf-menu-item-danger`
  - `<button type="button" class="kf-btn" popovertarget="row-menu">Actions</button><div id="row-menu" class="kf-menu" popover><button type="button" class="kf-menu-item">Duplicate</button></div>`

## Forms

- `kf-label`: Wraps label text and its field.
- `kf-field`: Text inputs, selects, and textareas. Fills a `kf-label` or `kf-stack`. Set `aria-invalid` and `aria-describedby` on error.
  - `<label class="kf-label">Release name<input class="kf-field" aria-invalid="true" aria-describedby="name-error"></label><span id="name-error" class="kf-error-text">Enter a release name.</span>`
- `kf-help`: Hint below a field.
- `kf-error-text`: Error below a field. Link it with `aria-describedby`.
- `kf-check`: Label around a native checkbox or radio.
  - `<label class="kf-check"><input type="checkbox"> Notify the team</label>`

## Containers

- `kf-card`: One self-contained item. Never nest cards. A plain section with a heading is often enough.
  - Variants: `kf-card-elevated`
- `kf-panel`: Quiet side or tool area on the panel ground.
- `kf-floating`: Custom drawers and popovers. Prefer `kf-menu` or `kf-dialog` when they fit.
- `kf-dialog`: Native `dialog` opened with `showModal()`. The footer holds at most one primary action.
  - Parts: `kf-dialog-footer`
  - `<dialog class="kf-dialog" aria-labelledby="dialog-title"><h2 id="dialog-title" class="kf-heading">Delete release?</h2><div class="kf-dialog-footer"><button type="button" class="kf-btn">Cancel</button><button type="button" class="kf-btn kf-btn-danger">Delete release</button></div></dialog>`
- `kf-divider`: Hairline between groups when space alone is not enough.

## Data and status

- `kf-table`: Comparable records. Use `th scope`, and wrap wide tables in `kf-scroll`.
- `kf-facts`: A `dl` of label and value pairs. Prefer it to a row of metric cards.
  - `<dl class="kf-facts"><dt>Owner</dt><dd>Platform</dd><dt>Checks</dt><dd>14 of 14 passed</dd></dl>`
- `kf-badge`: A state that needs action, or an active filter. Solid tones are for the one state that must win.
  - Variants: `kf-badge-primary`, `kf-badge-accent`, `kf-badge-success`, `kf-badge-warning`, `kf-badge-danger`, `kf-badge-ai`, `kf-badge-warm`, `kf-badge-solid-primary`, `kf-badge-solid-success`, `kf-badge-solid-warning`, `kf-badge-solid-danger`, `kf-badge-solid-ai`, `kf-badge-solid-warm`
- `kf-callout`: A message tied to nearby content. Say what happened and the next step.
  - Variants: `kf-callout-info`, `kf-callout-success`, `kf-callout-warning`, `kf-callout-danger`, `kf-callout-ai`, `kf-callout-warm`
  - `<div class="kf-callout kf-callout-danger" role="alert"><strong>Upload failed</strong><span>The file is over 20 MB. Choose a smaller file.</span></div>`
- `kf-progress`: Native `progress` with a label and a visible value.
  - `<label class="kf-label">Upload, 60%<progress class="kf-progress" max="100" value="60">60%</progress></label>`
- `kf-empty`: Nothing here yet. Say what belongs here and offer one action.
- `kf-skeleton`: Loading placeholder shaped like the content. Set `aria-busy` on the region.

## Editorial style

- `kf-ed-page`: Put on `body`, with `data-style="editorial"` on `html` for the coastal paper, green ink, and teal palette.
- `kf-ed-kicker`: Short label above a title. Not a heading.
- `kf-ed-display`: The one large statement on a page. Regular weight, with size and tracking that follow the viewport.
- `kf-ed-lead`: One introductory paragraph under the display line.
- `kf-ed-action`: The one strong teal action in a region. Other actions use `kf-btn`.

## Accessibility helpers

- `kf-skip-link`: First focusable element. Points at the main content.
- `kf-sr-only`: Text for screen readers only.
