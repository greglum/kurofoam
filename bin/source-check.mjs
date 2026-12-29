import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const WEB_DIR = resolve(import.meta.dirname, '..', 'web')
const PACKAGE_CSS = ['kurofoam.css', 'components.css', 'patterns.css', 'editorial.css', 'editorial-tokens.css', 'shadcn.css']
const STYLE_EXTS = new Set(['.css', '.scss'])
const EXTS = new Set([...STYLE_EXTS, '.html', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts', '.vue', '.svelte', '.astro', '.swift'])
const TEST_FILE = /\.(?:test|spec)\.\w+$/
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'vendor', 'coverage', 'target', 'DerivedData'])

const HUES = 'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const SWIFT_HUES = 'red|orange|yellow|green|mint|teal|cyan|blue|indigo|purple|pink|brown'
const USE_ROLE = 'use a semantic color role'

const WEB_RULES = [
  ['raw-color', /(?<![\w&/.])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?!-|\s*[=(])/gi, USE_ROLE],
  ['raw-color', /\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(\s*[\d.]/gi, USE_ROLE],
  ['raw-color', new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|${HUES})-\\d{2,3}\\b`, 'g'), USE_ROLE],
  ['transition-all', /transition(?:-property)?\s*:\s*all\b|\btransition-all\b/g, 'name the properties that change'],
  ['uppercase', /text-transform\s*:\s*uppercase|(?<=class[^\n]*["'`\s])uppercase(?=["'`\s])/g, 'use sentence case'],
  ['side-stripe', /\bborder-(?:left|right|inline-start|inline-end)(?:-width)?\s*:\s*(?:[2-9]|\d{2,})px|\bborder-[lrse]-(?:2|4|8)\b/g, 'use a callout, a badge, or a full border'],
  ['gradient-text', /background-clip\s*:\s*text|\bbg-clip-text\b/g, 'use a solid ink role'],
  ['hover-lift', /\bhover:-translate-y-/g, 'change the border or fill instead'],
]

const SWIFT_RULES = [
  ['raw-color', /\b(?:Color|UIColor|NSColor)\((?:red|hue|white|hex|displayP3Red|srgbRed)\b|#colorLiteral\b/g, 'use a KurofoamPalette role'],
  ['raw-color', new RegExp(`\\bColor\\.(?:${SWIFT_HUES})\\b|\\b(?:foregroundStyle|foregroundColor|tint|background|fill|stroke)\\(\\.(?:${SWIFT_HUES})\\b`, 'g'), 'use a KurofoamPalette role'],
]

const RETIRED = /(?<![\w-])sw-(?:num|display|card|btn|field|badge|dialog)[\w-]*|--sw-[\w-]+|\bdata-shelfwake-theme\b|\bShelfwake(?!\s)[A-Z]\w*|\b[Kk]uroform\w*/g

// Skips an id, a path segment, a URL fragment, and a Sass variable such as $kf-space-4.
const KF_CLASS = /(?<![\w/#$-]|(?:id|[Ff]or)\s*=\s*\{?["'`])kf-[\w-]+/g
const KF_TOKEN = /--kf-[\w-]+/g
// What follows a name that is finished at run time: ${tone}, {tone}, #{$tone}, or ' + tone.
const RUNTIME_TAIL = /[$#]?\{|["'`]\s*\+/y
// In a stylesheet "{" opens a rule, so only Sass interpolation finishes a name there.
const STYLE_TAIL = /#\{/y
// Copy before an issue number: ">" or a word, as in "Issue #123". A border style or width word comes before a color.
const COPY = /(?:>|(?<![\p{L}\d_-])(?!(?:solid|dashed|dotted|double|groove|ridge|inset|outset|thin|medium|thick)\s)\p{L}+\s)\s*$/iu
const inStyleAt = (text, index, ext) => STYLE_EXTS.has(ext) || text.lastIndexOf('<style', index) > text.lastIndexOf('</style', index)

// Class and variable names come from the shipped CSS, so this list cannot go stale.
export function loadVocabulary() {
  const css = PACKAGE_CSS.map((f) => readFileSync(join(WEB_DIR, f), 'utf8')).join('\n')
  return {
    classes: new Set([...css.matchAll(/\.(kf-[a-z0-9-]+)/g)].map((m) => m[1])),
    vars: new Set([...css.matchAll(/--kf-[a-z0-9-]+/g)].map((m) => m[0])),
  }
}

// Blank comments but keep offsets so reported lines stay correct.
// shortcut: regex, not a parser, so a comment marker inside a string can hide code. Use a parser if that bites.
function blankComments(text, ext) {
  const blank = (s) => s.replace(/[^\n]/g, ' ')
  // "/*" between a word and a quote or comma is text such as accept="image/*", not a comment.
  let out = text.replace(/\/\*(?!(?<=\w\/\*)["'`,])[\s\S]*?\*\/|<!--[\s\S]*?-->/g, blank)
  if (ext !== '.css' && ext !== '.html') out = out.replace(/(?<![:"'`\w])\/\/[^\n]*/g, blank)
  return out
}

function isRawColor(match, text, index, ext) {
  const inStyle = inStyleAt(text, index, ext)
  // A stylesheet that assigns a color to a custom property is defining a token, not using a raw color.
  const declaration = text.slice(Math.max(text.lastIndexOf(';', index), text.lastIndexOf('{', index)) + 1, index)
  if (inStyle && /^\s*(?:--|\$)[\w-]+\s*:/.test(declaration)) return false
  if (!match.startsWith('#')) return true
  // An id selector such as "#facade {" reaches "{" first. A color value reaches ";", "}", or a mixin's ")" first.
  if (inStyle && /^[^;{}()]*\{/.test(text.slice(index, index + 200))) return false
  const before = text.slice(Math.max(0, index - 20), index)
  if (/(?:href|to|id|for)\s*=\s*\{?["'`]$|url\(["']?$|querySelector(?:All)?\(["'`]$/.test(before)) return false
  // "Issue #123" and "(#123)" in copy are numbers. After a property name or a CSS value, as in "border: solid #333" or "1px solid #333", the digits are a color.
  const copy = declaration.split(/[}"'`<>]/).at(-1)
  const isNumber = text[index - 1] === '(' ? text[index + match.length] === ')' : COPY.test(before) && !/(?:^|\s)[a-z-]+\s*:/.test(copy)
  return !(/^#\d{3,4}$/.test(match) && !inStyle && isNumber)
}

// Binary search for the zero-based line that holds a character offset.
function lineIndex(lineStarts, offset) {
  let low = 0
  let high = lineStarts.length - 1
  while (low + 1 < high) {
    const mid = (low + high) >> 1
    if (lineStarts[mid] <= offset) low = mid
    else high = mid
  }
  return low
}

export function checkText(text, file, vocabulary) {
  if (/kurofoam-ignore-file:[ \t]*\w/.test(text)) return []
  const ext = extname(file)
  const source = blankComments(text, ext)
  const lines = text.split('\n')
  const sourceLines = source.split('\n')
  const lineStarts = [0]
  for (const l of lines) lineStarts.push(lineStarts.at(-1) + l.length + 1)
  const hasWaiver = (l) => /kurofoam-ignore:[ \t]*\w/.test(l)
  // The line above waives a finding only when it holds nothing but the comment, so a trailing waiver cannot leak down.
  // "//" is still there in CSS and HTML, where blankComments leaves it alone.
  const isCommentOnly = (l) => /^[\s{}]*(?:\/\/.*)?$/.test(l)
  const findings = []
  const add = (index, rule, found, fix) => {
    const at = lineIndex(lineStarts, index)
    const waived = hasWaiver(lines[at]) || (at > 0 && hasWaiver(lines[at - 1]) && isCommentOnly(sourceLines[at - 1]))
    if (!waived) findings.push({ file, line: at + 1, rule, found: found.trim(), fix })
  }

  for (const [rule, pattern, fix] of ext === '.swift' ? SWIFT_RULES : WEB_RULES) {
    for (const m of source.matchAll(pattern)) {
      if (rule === 'raw-color' && ext !== '.swift' && !isRawColor(m[0], source, m.index, ext)) continue
      add(m.index, rule, m[0], fix)
    }
  }
  for (const m of source.matchAll(RETIRED)) add(m.index, 'retired-name', m[0], 'use the Kurofoam name')
  if (ext !== '.swift') {
    // A name that ends in "-" is finished at run time, as in kf-badge-${tone}. It is known when a shipped name starts with it.
    const known = (names, m) => {
      if (!m[0].endsWith('-')) return names.has(m[0])
      const tail = inStyleAt(source, m.index, ext) ? STYLE_TAIL : RUNTIME_TAIL
      tail.lastIndex = m.index + m[0].length
      return tail.test(source) && [...names].some((n) => n.startsWith(m[0]))
    }
    for (const m of source.matchAll(KF_CLASS)) {
      if (!known(vocabulary.classes, m)) add(m.index, 'unknown-class', m[0], 'see skills/kurofoam/references/web.md')
    }
    for (const m of source.matchAll(KF_TOKEN)) {
      if (!known(vocabulary.vars, m)) add(m.index, 'unknown-token', m[0], 'see skills/kurofoam/references/tokens.md')
    }
  }
  return findings.sort((a, b) => a.line - b.line)
}

// A named file of another type goes to `skipped`, so a glob such as src/* still checks the rest and the caller can say so.
function listFiles(path, skipped) {
  if (statSync(path).isFile()) {
    if (EXTS.has(extname(path))) return [path]
    skipped.push(path)
    return []
  }
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return SKIP_DIRS.has(entry.name) || entry.name.startsWith('.') ? [] : listFiles(join(path, entry.name), skipped)
    }
    return entry.isFile() && EXTS.has(extname(entry.name)) && !TEST_FILE.test(entry.name) ? [join(path, entry.name)] : []
  })
}

export function checkPaths(paths) {
  const vocabulary = loadVocabulary()
  // Overlapping paths such as "src src/app.css" name a file twice, so key each file by its resolved path.
  const skipped = []
  const files = [...new Map(paths.flatMap((p) => listFiles(p, skipped)).map((f) => [resolve(f), f])).values()]
  return { files: files.length, skipped, findings: files.flatMap((f) => checkText(readFileSync(f, 'utf8'), f, vocabulary)) }
}
