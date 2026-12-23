#!/usr/bin/env node
import { checkPaths } from './source-check.mjs'

const USAGE = `Usage: kurofoam check <path...>

Reports raw colors, unknown kf- classes and tokens, retired names, and styling Kurofoam rules out.
Waive one line with a comment: kurofoam-ignore: <reason>
Waive a file that defines tokens or holds color data: kurofoam-ignore-file: <reason>
Exit codes: 0 clean, 1 findings, 2 could not check.`

const args = process.argv.slice(2)
const [command, ...paths] = args
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE)
} else if (command !== 'check' || paths.length === 0) {
  console.error(USAGE)
  process.exitCode = 2
} else {
  try {
    const { files, findings, skipped } = checkPaths(paths)
    for (const f of skipped) console.error(`Skipped ${f}: not a supported file type.`)
    for (const f of findings) console.log(`${f.file}:${f.line} ${f.rule}: ${f.found} (${f.fix})`)
    if (files === 0) {
      console.error('No supported files found, so nothing was checked.')
      process.exitCode = 2
    } else {
      console.log(`${findings.length} finding(s) in ${files} file(s).`)
      if (findings.length > 0) process.exitCode = 1
    }
  } catch (error) {
    console.error(`Could not check: ${error.message}`)
    process.exitCode = 2
  }
}
