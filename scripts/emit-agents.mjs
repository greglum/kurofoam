import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { DOC_ROLES } from './emit-docs.mjs'
import { buildSwiftOutputs } from './emit-swift.mjs'
import { toKebab } from './lib/model.mjs'

const SKILL_DIR = 'skills/kurofoam'
const WEB_CSS = ['web/components.css', 'web/patterns.css', 'web/editorial.css']

const entryClasses = (e) => [e.name, ...(e.variants ?? []), ...(e.parts ?? [])]
const code = (items) => items.map((i) => `\`${i}\``).join(', ')

export function classesIn(css) {
  return new Set([...css.matchAll(/\.(kf-[a-z0-9-]+)/g)].map((m) => m[1]))
}

// The guide is only useful if it is true: every class and Swift symbol must match the shipped code.
export function validateUsage(usage, css, swift) {
  const shipped = classesIn(css)
  const documented = usage.web.flatMap((g) => g.entries.flatMap(entryClasses))
  assert.equal(new Set(documented).size, documented.length, 'agents/usage.json documents a class twice')
  for (const name of documented) assert.ok(shipped.has(name), `agents/usage.json documents missing class .${name}`)
  for (const name of shipped) assert.ok(documented.includes(name), `Undocumented class .${name}: add it to agents/usage.json`)
  for (const { html = '' } of [{ html: usage.webPage.join('\n') }, ...usage.web.flatMap((g) => g.entries)]) {
    for (const [, name] of html.matchAll(/\b(kf-[a-z0-9-]+)(?=[\s"])/g)) assert.ok(shipped.has(name), `Example uses missing class .${name}`)
  }
  for (const { api, symbol } of usage.swift) assert.ok(swift.includes(symbol), `agents/usage.json documents missing Swift API ${api}`)
}

function buildSkill(source, usage) {
  return `---
name: kurofoam
description: Build, restyle, or review UI with the Kurofoam design system (web, React, Tailwind, shadcn/ui, SwiftUI). Use for any screen, component, theme, color, chart, or layout work in an app that depends on Kurofoam. Not for backend-only changes.
---

# Kurofoam ${source.meta.version}

## Workflow

1. Read the app's own \`DESIGN.md\` and existing components. They win over this skill.
2. State the screen's one job, its primary action, and its surface: \`slate\` or \`oceanic\`.
3. Open only the reference you need:
   - Web, React, or Tailwind: [references/web.md](references/web.md)
   - SwiftUI: [references/swift.md](references/swift.md)
   - Color roles, scales, density, and motion: [references/tokens.md](references/tokens.md)
4. Build with real content. Cover loading, empty, error, and long-text states.
5. Run \`node node_modules/@greglum/kurofoam/bin/kurofoam.mjs check <paths>\` and fix every finding. Without the npm package, run \`bin/kurofoam.mjs\` from a Kurofoam checkout. Never use bare \`npx kurofoam\`: that name could resolve to another package. It exits 0 when clean, 1 with findings, and 2 when it could not check. Waive a real exception with a \`kurofoam-ignore: <reason>\` comment on that line or alone on the line above, or \`kurofoam-ignore-file: <reason>\` in a file that defines tokens or holds color data.
6. Look at the result in light, dark, and high contrast, at 320px and full width, using only the keyboard. The check reads source, so it cannot judge hierarchy or layout.

## Rules

${usage.rules.map((r) => `- ${r}`).join('\n')}
`
}

function buildWeb(usage) {
  const lines = [
    '# Kurofoam for web',
    '',
    '```css',
    '@import "@greglum/kurofoam/css";',
    '@import "@greglum/kurofoam/font.css";',
    '@import "@greglum/kurofoam/components.css";',
    '@import "@greglum/kurofoam/patterns.css";',
    '@import "@greglum/kurofoam/editorial.css"; /* only for the editorial style */',
    '```',
    '',
    'Set `data-surface`, `data-theme`, `data-contrast`, and `data-density` on `html`, or call `applyKurofoamTheme`. With Tailwind v4 or shadcn/ui, also import `tailwind.css` and `shadcn.css`, and put this line before `@import "tailwindcss"`:',
    '',
    '```css',
    '@layer theme, base, kurofoam.tokens, kurofoam.base, kurofoam.components, components, utilities;',
    '```',
    '',
    'This is the whole class list. A `kf-` class that is not here does not exist.',
    '',
    '## Page shape',
    '',
    '```html',
    ...usage.webPage,
    '```',
  ]
  for (const { group, entries } of usage.web) {
    lines.push('', `## ${group}`, '')
    for (const e of entries) {
      lines.push(`- \`${e.name}\`: ${e.use}`)
      if (e.variants) lines.push(`  - Variants: ${code(e.variants)}`)
      if (e.parts) lines.push(`  - Parts: ${code(e.parts)}`)
      if (e.html) lines.push(`  - \`${e.html}\``)
    }
  }
  return lines.join('\n') + '\n'
}

function buildSwift(usage) {
  return `# Kurofoam for SwiftUI

Add the \`Kurofoam\` product and \`import Kurofoam\`. Keep system bars, toolbars, sheets, lists, and text fields native so Liquid Glass and Dynamic Type keep working. Do not put custom blur on content.

| API | Use |
| --- | --- |
${usage.swift.map(({ api, use }) => `| \`${api}\` | ${use} |`).join('\n')}

\`\`\`swift
VStack(alignment: .leading, spacing: KurofoamSpacing.sm) {
    Text("Evening walk").font(.headline)
    Text("6:30 PM, 25 minutes").font(.subheadline).foregroundStyle(.secondary)
    Button("Start walk", action: start).buttonStyle(KurofoamButtonStyle(role: .primary))
}
.kurofoamCard()
.kurofoamSurface(.oceanic)
\`\`\`

Use text styles such as \`.headline\` instead of fixed sizes, keep tap targets at 44pt or more, and give icon-only buttons an accessibility label.
`
}

function buildTokens(source) {
  const px = (map) => Object.entries(map).map(([k, v]) => `\`${k}\` ${v}`).join(', ')
  const { motion, density, typography } = source
  return `# Kurofoam tokens

Values change with surface, theme, and contrast, so use names, never copied hex. On web a role is \`var(--role)\` or a Tailwind utility such as \`bg-surface\`. In Swift it is a palette property such as \`mutedForeground\`.

| Role | Job |
| --- | --- |
${DOC_ROLES.map(([role, job]) => `| \`${toKebab(role)}\` | ${job} |`).join('\n')}

With \`shadcn.css\`, \`--accent\` is the menu hover fill and \`--kf-accent\` is the accent color.

## Scales

- **Space (\`--kf-space-*\`), px:** ${px(source.space)}
- **Radius (\`--kf-radius-*\`), px:** ${px(source.radius)}. Prefer \`--kf-card-radius\` and \`--kf-tile-radius\`, which follow the surface.
- **Text (\`--kf-text-*\`), px:** ${px(Object.fromEntries(Object.entries(typography.scale).map(([k, v]) => [k, v.sizePx])))}. Each has a matching \`--kf-leading-*\` and \`--kf-tracking-*\`.
- **Editorial:** \`data-style="editorial"\` swaps ground, ink, border, primary, accent, and ring for paper, green ink, and teal. \`--kf-ed-display-size\` and \`--kf-ed-display-tracking\` follow the viewport.
- **Layers (\`--kf-z-*\`):** ${px(source.zIndex)}
- **Density:** control height ${density.comfortable.controlHeightPx}px comfortable, ${density.compact.controlHeightPx}px compact. Use \`--kf-control-height\`, \`--kf-card-pad\`, and \`--kf-font-size-body\`.

## Charts

Use \`chart1\` to \`chart5\` in order (\`var(--chart1)\` in CSS, \`bg-chart-1\` in Tailwind), with 2px lines, \`border\` gridlines, and \`muted-foreground\` axis text. Label each series at its end and offer the numbers in a table. Vary the marker or dash so series survive forced colors and print.

## Motion

| Change | Duration | Easing |
| --- | --- | --- |
| Press or hover | \`--kf-duration-fast\` (${motion.durationFastMs}ms) | \`--kf-ease-calm\` |
| Element enters | \`--kf-duration-base\` (${motion.durationBaseMs}ms) | \`--kf-ease-out\` |
| Element leaves | \`--kf-duration-fast\` (${motion.durationFastMs}ms) | \`--kf-ease-calm\` |
| Panel or page region | \`--kf-duration-slow\` (${motion.durationSlowMs}ms) | \`--kf-ease-out\` |

Durations become 0 under reduced motion. Animate only to explain a change the user made. A state change may transition color, border color, and fill. An element that enters, leaves, or moves animates only opacity and transform.
`
}

export function buildAgentOutputs(source, root) {
  const read = (rel) => readFileSync(resolve(root, rel), 'utf8')
  const usage = JSON.parse(read('agents/usage.json'))
  const isSwift = (file) => file.endsWith('.swift')
  const handWritten = readdirSync(resolve(root, 'Sources/Kurofoam')).filter(isSwift).map((f) => read(`Sources/Kurofoam/${f}`))
  // Check the Swift this build emits, not the copy on disk: that copy can be stale, or missing on a rebuild.
  const generated = [...buildSwiftOutputs(source)].filter(([rel]) => isSwift(rel)).map(([, content]) => content)
  validateUsage(usage, WEB_CSS.map(read).join('\n'), [...handWritten, ...generated].join('\n'))
  return new Map([
    [`${SKILL_DIR}/SKILL.md`, buildSkill(source, usage)],
    [`${SKILL_DIR}/references/web.md`, buildWeb(usage)],
    [`${SKILL_DIR}/references/swift.md`, buildSwift(usage)],
    [`${SKILL_DIR}/references/tokens.md`, buildTokens(source)],
  ])
}
