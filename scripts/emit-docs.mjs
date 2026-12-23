import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROLES, assertExactKeys } from './lib/model.mjs'

const START_MARKER = '<!-- generated:color-table:start -->'
const END_MARKER = '<!-- generated:color-table:end -->'

export const DOC_ROLES = [
  ['background', 'Canvas background'],
  ['panel', 'Sidebars, shelves, chrome'],
  ['surface', 'Cards, inputs, list containers'],
  ['muted', 'Quiet fills, hover states, chips'],
  ['elevated', 'Popovers, featured cards'],
  ['foreground', 'Primary text and headings'],
  ['mutedForeground', 'Secondary labels and metadata'],
  ['border', 'Quiet structural hairlines'],
  ['borderStrong', 'High-contrast structural borders'],
  ['input', 'Control and field outlines (>= 3:1)'],
  ['primary', 'Primary buttons, active checks'],
  ['primaryHover', 'Hover fill for primary controls'],
  ['primaryForeground', 'Text and icons on primary fills'],
  ['accent', 'Secondary accents, calendar events'],
  ['accentHover', 'Hover fill for accent controls'],
  ['accentForeground', 'Text and icons on accent fills'],
  ['ring', 'Keyboard focus ring'],
  ['success', 'Verified pass states'],
  ['successForeground', 'Text and icons on solid success fills'],
  ['warning', 'Late items, overruns, cautions'],
  ['warningForeground', 'Text and icons on solid warning fills'],
  ['danger', 'Errors, destructive actions, live recording'],
  ['dangerHover', 'Hover fill for danger controls'],
  ['dangerForeground', 'Text and icons on solid danger fills'],
  ['ai', 'Audit cues for machine-authored mutations'],
  ['aiForeground', 'Text and icons on solid AI fills'],
  ['primarySubtle', 'Tinted surface for primary callouts/badges'],
  ['accentSubtle', 'Tinted surface for informational callouts/badges'],
  ['successSubtle', 'Tinted surface for verified callouts/badges'],
  ['warningSubtle', 'Tinted surface for caution callouts/badges'],
  ['dangerSubtle', 'Tinted surface for error callouts/badges'],
  ['aiSubtle', 'Tinted surface for AI audit callouts/badges'],
  ['warm', 'Editorial highlights, story markers, selected content'],
  ['warmForeground', 'Text and icons on solid warm fills'],
  ['warmSubtle', 'Sunrise tint for editorial highlights'],
  ['chart1', 'Categorical series 1, sea teal'],
  ['chart2', 'Categorical series 2, deep blue'],
  ['chart3', 'Categorical series 3, ochre'],
  ['chart4', 'Categorical series 4, violet'],
  ['chart5', 'Categorical series 5, clay'],
]
assertExactKeys(DOC_ROLES.map(([role]) => role), ROLES, 'DOC_ROLES')

export function renderColorTable(source) {
  const o = source.surfaces.oceanic
  const s = source.surfaces.slate
  const lines = [
    '| Role | Oceanic Light | Oceanic Dark | Slate Light | Slate Dark | Job |',
    '| --- | --- | --- | --- | --- | --- |',
  ]
  for (const [role, job] of DOC_ROLES) {
    lines.push(
      `| \`${role}\` | \`${o.light[role]}\` | \`${o.dark[role]}\` | \`${s.light[role]}\` | \`${s.dark[role]}\` | ${job} |`,
    )
  }
  return lines.join('\n')
}

export function buildDocsOutputs(source, root) {
  const existing = readFileSync(resolve(root, 'DESIGN.md'), 'utf8')
  const startIdx = existing.indexOf(START_MARKER)
  const endIdx = existing.indexOf(END_MARKER)
  const state = (idx) => (idx === -1 ? 'missing' : 'found')
  assert.ok(
    startIdx !== -1 && endIdx > startIdx,
    `DESIGN.md must contain ${START_MARKER} (${state(startIdx)}) followed by ${END_MARKER} (${state(endIdx)})`,
  )
  const before = existing.slice(0, startIdx + START_MARKER.length)
  const after = existing.slice(endIdx)
  return new Map([['DESIGN.md', `${before}\n\n${renderColorTable(source)}\n\n${after}`]])
}
