import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { buildAgentOutputs } from './emit-agents.mjs'
import { buildDocsOutputs } from './emit-docs.mjs'
import { buildDtcgOutputs } from './emit-dtcg.mjs'
import { buildRustOutputs } from './emit-rust.mjs'
import { buildSwiftOutputs } from './emit-swift.mjs'
import { buildWebOutputs } from './emit-web.mjs'
import { validateSource } from './lib/validate.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SOURCE_PATH = resolve(ROOT, 'tokens', 'source.json')
const GENERATED_DIRS = [
  'tokens/dist',
  'Sources/Kurofoam/Generated',
  'Sources/Kurofoam/Resources/Kurofoam.xcassets',
  'skills/kurofoam',
  'web/compat',
]

const args = process.argv.slice(2)
const checkMode = args.includes('--check')
if (args.some((arg) => arg !== '--check')) {
  console.error('Usage: node scripts/build.mjs [--check]')
  process.exit(1)
}

const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
validateSource(source)

const emitters = [buildDtcgOutputs, buildWebOutputs, buildSwiftOutputs, buildRustOutputs, buildDocsOutputs, buildAgentOutputs]
const files = new Map(emitters.flatMap((emit) => [...emit(source, ROOT)]))

if (checkMode) {
  const drifted = [...files].filter(([rel, expected]) => {
    const abs = resolve(ROOT, rel)
    return !existsSync(abs) || readFileSync(abs, 'utf8') !== expected
  })
  // A file left behind in a fully generated directory still ships, so the build must own every file there.
  const stale = GENERATED_DIRS.map((dir) => resolve(ROOT, dir)).filter(existsSync)
    .flatMap((dir) => readdirSync(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .filter((rel) => !files.has(rel))

  for (const [rel] of drifted) console.error(`DRIFT: ${rel}`)
  for (const rel of stale) console.error(`STALE: ${rel}`)
  if (drifted.length > 0) console.error(`Found ${drifted.length} drifted file(s). Run: node scripts/build.mjs`)
  if (stale.length > 0) console.error(`Found ${stale.length} stale file(s) that the build no longer produces. Delete them.`)
  if (drifted.length + stale.length > 0) process.exit(1)
  console.log(
    `PASS: ${files.size} generated files match tokens/source.json and pass WCAG AA/AAA contrast checks.`,
  )
} else {
  for (const [rel, content] of files) {
    const abs = resolve(ROOT, rel)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content, 'utf8')
  }
  console.log(
    `Generated ${files.size} files from tokens/source.json (all WCAG AA/AAA contrast checks passed).`,
  )
}
