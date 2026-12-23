import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const localTsc = resolve(ROOT, 'node_modules/.bin/tsc')
assert.ok(existsSync(localTsc), 'node_modules/.bin/tsc is missing: run npm ci')
const scratch = mkdtempSync(resolve(tmpdir(), 'kurofoam-pack-smoke-'))

try {
  // 1. Create tarball via npm pack into isolated scratch dir
  const tgzName = execFileSync('npm', ['pack', '--pack-destination', scratch], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .at(-1)
  const tgzPath = resolve(scratch, tgzName)
  assert.ok(existsSync(tgzPath), `Tarball not created: ${tgzPath}`)
  const tgzBytes = readFileSync(tgzPath).byteLength
  assert.ok(tgzBytes <= 204800, `Tarball size ${tgzBytes} bytes exceeds 200 KB budget`)

  // 2. Unpack into consumer node_modules/@greglum/kurofoam
  const consumerDir = resolve(scratch, 'consumer')
  const pkgInstallDir = resolve(consumerDir, 'node_modules/@greglum/kurofoam')
  mkdirSync(pkgInstallDir, { recursive: true })
  execFileSync('tar', ['-xzf', tgzPath, '-C', pkgInstallDir, '--strip-components=1'])

  writeFileSync(
    resolve(consumerDir, 'package.json'),
    JSON.stringify({ name: 'consumer-smoke', private: true, type: 'module' }, null, 2),
  )

  // 3. Test ESM runtime imports from unpacked tarball
  writeFileSync(
    resolve(consumerDir, 'smoke.mjs'),
    `import assert from 'node:assert/strict';
import { applyKurofoamTheme, createKurofoamInitScript, getKurofoamPalette, tokens } from '@greglum/kurofoam';
import { kurofoamDesignLintPreset, kurofoamRenderedAuditPreset } from '@greglum/kurofoam/design-lint';

assert.equal(tokens.meta.name, 'Kurofoam');
assert.equal(getKurofoamPalette('slate', 'dark').primary, '#6cd6cc');
assert.ok(createKurofoamInitScript().includes('kurofoam-theme'));
assert.equal(kurofoamDesignLintPreset({ button: '@/ui/btn#Btn' }).labels['@/ui/btn#Btn'].max, 35);
assert.equal(kurofoamRenderedAuditPreset().checkHeadingOrder, true);
assert.equal(typeof applyKurofoamTheme, 'function');
console.log('ESM_PACK_SMOKE_PASS');
`,
  )
  const esmOut = execFileSync('node', [resolve(consumerDir, 'smoke.mjs')], {
    cwd: consumerDir,
    encoding: 'utf8',
  })
  assert.match(esmOut, /ESM_PACK_SMOKE_PASS/)

  // The packed CLI reads its class list from the packed CSS, so run it from the install.
  writeFileSync(resolve(consumerDir, 'screen.html'), '<body class="kf-page"><button class="kf-btn">Save</button></body>')
  const packedCli = resolve(pkgInstallDir, 'bin/kurofoam.mjs')
  assert.match(execFileSync('node', [packedCli, 'check', resolve(consumerDir, 'screen.html')], { encoding: 'utf8' }), /^0 finding/)
  assert.ok(existsSync(resolve(pkgInstallDir, 'skills/kurofoam/SKILL.md')), 'Tarball must ship the agent skill')

  // 4. Verify all subpath targets in package.json#exports exist inside unpacked tarball
  const unpackedPkg = JSON.parse(readFileSync(resolve(pkgInstallDir, 'package.json'), 'utf8'))
  for (const [subpath, target] of Object.entries(unpackedPkg.exports)) {
    const paths = typeof target === 'string' ? [target] : Object.values(target)
    for (const rel of paths) {
      assert.ok(existsSync(resolve(pkgInstallDir, rel)), `Missing in unpacked tarball for ${subpath}: ${rel}`)
    }
    if (typeof target === 'string' && relEndsWithJson(target)) {
      execFileSync(
        'node',
        ['-e', `import { createRequire } from 'node:module'; createRequire(import.meta.url)(${JSON.stringify(`@greglum/kurofoam${subpath.slice(1)}`)});`],
        { cwd: consumerDir, stdio: 'pipe' },
      )
    }
  }
  function relEndsWithJson(p) {
    return p.endsWith('.json')
  }

  // The font files are not in `exports`, so follow every relative url() in the shipped CSS.
  let cssUrls = 0
  for (const css of readdirSync(pkgInstallDir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
    const cssPath = resolve(pkgInstallDir, css)
    for (const [, , url] of readFileSync(cssPath, 'utf8').matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) continue
      cssUrls++
      assert.ok(existsSync(resolve(dirname(cssPath), url.replace(/[?#].*$/, ''))), `Missing in unpacked tarball: ${css} points at ${url}`)
    }
  }
  assert.ok(cssUrls > 0, 'Expected the packed CSS to reference bundled fonts')

  // 5. Strict TypeScript checks under BOTH NodeNext and Bundler moduleResolution + negative type test
  writeFileSync(
    resolve(consumerDir, 'smoke.ts'),
    `import {
  applyKurofoamTheme,
  createKurofoamInitScript,
  getKurofoamPalette,
  resolveKurofoamAppearance,
  tokens,
  type KurofoamThemeState,
} from '@greglum/kurofoam';
import {
  kurofoamDesignLintPreset,
  kurofoamRenderedAuditPreset,
} from '@greglum/kurofoam/design-lint';

const state: KurofoamThemeState = {
  surface: 'slate',
  theme: 'dark',
  contrast: 'more',
  density: 'compact',
};
applyKurofoamTheme(null, state);
const app = resolveKurofoamAppearance(state, { prefersDark: true, prefersHighContrast: false });
const palette = getKurofoamPalette(state.surface, app);
const primary: string = palette.primary;
const init: string = createKurofoamInitScript({ defaultSurface: state.surface });
const preset = kurofoamDesignLintPreset({ button: '@/ui/button#Button' });
const rendered = kurofoamRenderedAuditPreset();
void primary; void init; void preset; void rendered; void tokens.meta.version;
`,
  )

  const typecheck = (file, module, moduleResolution) =>
    spawnSync(
      localTsc,
      ['--noEmit', '--strict', '--target', 'ES2022', '--module', module, '--moduleResolution', moduleResolution, resolve(consumerDir, file)],
      { cwd: consumerDir, encoding: 'utf8' },
    )
  for (const mode of ['NodeNext', 'Bundler']) {
    const res = typecheck('smoke.ts', mode === 'NodeNext' ? 'NodeNext' : 'ESNext', mode)
    assert.equal(res.status, 0, `TypeScript ${mode} consumer check failed:\n${res.error ?? res.stdout}`)
  }

  writeFileSync(
    resolve(consumerDir, 'invalid.ts'),
    `import { getKurofoamPalette } from '@greglum/kurofoam';\ngetKurofoamPalette('neon' as const, 'light');\n`,
  )
  const invalid = typecheck('invalid.ts', 'NodeNext', 'NodeNext')
  assert.notEqual(invalid.status, 0, 'Negative TypeScript surface check must fail strict compilation')
  assert.match(String(invalid.stdout), /error TS2345/, 'An unknown surface must be rejected as a bad argument')

  console.log(
    JSON.stringify({
      status: 'PASS',
      tarballBytes: tgzBytes,
      esmSmoke: 'PASS',
      tscStrictNodeNext: 'PASS',
      tscStrictBundler: 'PASS',
    }),
  )
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
