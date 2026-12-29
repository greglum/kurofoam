import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { findChromeBinary, launchPageCdp, startStaticServer } from './lib/cdp.mjs'
import { contrastRatio } from './lib/color.mjs'
import { verifyNestedCascade } from './lib/verify-browser-probes.mjs'
import { verifyEditorial } from './lib/verify-editorial-probe.mjs'
import { verifyPatterns } from './lib/verify-patterns-probe.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const TOKENS = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))

function rgbToHex(rgb) {
  const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/)
  assert.ok(m, `Expected rgb() string, got ${rgb}`)
  assert.ok(m[4] === undefined || Number(m[4]) === 1, `Expected an opaque color, got ${rgb}`)
  return '#' + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('')
}

function assertHexClose(actualHex, expectedHex, label) {
  const a = [1, 3, 5].map((i) => Number.parseInt(actualHex.slice(i, i + 2), 16))
  const e = [1, 3, 5].map((i) => Number.parseInt(expectedHex.slice(i, i + 2), 16))
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(a[i] - e[i]) <= 1, `${label}: got ${actualHex}, expected ${expectedHex}`)
  }
}

async function verifyStory(cdp, baseUrl) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 840, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await cdp.send('Page.navigate', { url: baseUrl + '/specimen/data-story.html' })
  const ready = "location.pathname.endsWith('/data-story.html') && document.readyState === 'complete'"
  for (let i = 0; i < 200 && !(await cdp.evalExpr(ready)); i++) await new Promise((r) => setTimeout(r, 25))
  assert.ok(await cdp.evalExpr(ready), 'Data story failed to load')
  const proof = await cdp.evalExpr(`(async () => {
    await document.fonts.ready
    const toggle = document.getElementById('light')
    const quiet = document.getElementById('more')
    const colors = () => [getComputedStyle(quiet).color, getComputedStyle(document.body).backgroundColor]
    colors()
    const samples = [0, 1].map(() => { toggle.click(); return colors() })
    return {
      samples,
      fits: document.documentElement.scrollWidth <= innerWidth,
      rows: [...document.querySelectorAll('.day')].map(row =>
        [row.querySelectorAll('rect').length, Number(row.querySelector('output').value)]),
    }
  })()`)
  assert.ok(proof.fits, 'Data story overflows at 320px')
  assert.equal(proof.rows.length, 7)
  assert.ok(proof.rows.every(([marks, total]) => marks === total), 'Daily totals must match the drawn marks')
  assert.notEqual(proof.samples[0][1], proof.samples[1][1])
  for (const [fg, bg] of proof.samples) {
    assert.ok(contrastRatio(rgbToHex(fg), rgbToHex(bg)) >= 4.5, 'Quiet button lost contrast during theme change')
  }
}

async function verifyStructureAndFont(cdp) {
  const s = await cdp.evalExpr(`(async () => {
    // Read before the okina probe below loads a face the page itself may not use.
    const loaded = (family) => [...document.fonts].some((f) => f.family.replace(/["']/g, '') === family && f.status === 'loaded');
    const sansLoaded = loaded('Kurofoam Sans');
    const proseLoaded = loaded('Kurofoam Text');
    // Swapping the fallback must not move the okina, or a fallback font is drawing it.
    const okina = '\\u02bb';
    await Promise.all(['Kurofoam Sans', 'Kurofoam Text', 'Shelfwake Title'].map((f) => document.fonts.load('100px "' + f + '"', okina)));
    const okinaProbe = document.createElement('span');
    okinaProbe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;font-weight:400;';
    okinaProbe.textContent = okina;
    document.body.append(okinaProbe);
    const okinaWidths = (prefix) => ['"Shelfwake Title"', 'monospace'].map((fallback) => {
      okinaProbe.style.fontFamily = prefix + fallback;
      return okinaProbe.getBoundingClientRect().width;
    });
    const okinaBundled = okinaWidths('"Kurofoam Text", ');
    const sansWidths = okinaWidths('"Kurofoam Sans", ');
    const okinaFallback = okinaWidths('');
    okinaProbe.style.fontFamily = '"Kurofoam Sans"';
    okinaProbe.textContent = 'AʻA Lʻa ʻĀ';
    const kerned = okinaProbe.getBoundingClientRect().width;
    okinaProbe.style.fontKerning = 'none';
    const unkerned = okinaProbe.getBoundingClientRect().width;
    okinaProbe.remove();
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(el => Number(el.tagName[1]));
    const probe = document.getElementById('btn-layer-probe');
    const skip = document.querySelector('.kf-skip-link');
    return {
      sansLoaded,
      proseLoaded,
      okinaWidth: (() => { const el = document.getElementById('prose-okina'); return el ? el.getBoundingClientRect().width : 0; })(),
      okinaBundled,
      sansWidths,
      okinaKernDelta: Math.abs(kerned - unkerned),
      okinaFallback,
      tnumPunctDelta: (() => {
        const probe = document.createElement('span');
        probe.style.cssText = "position:absolute;visibility:hidden;font-family:'Kurofoam Sans';font-size:14px;white-space:nowrap;";
        document.body.append(probe);
        const measure = (tnum, ch) => {
          probe.style.fontVariantNumeric = tnum ? 'tabular-nums' : 'normal';
          probe.textContent = 'a' + ch + 'b';
          const r = document.createRange();
          r.setStart(probe.firstChild, 1);
          r.setEnd(probe.firstChild, 2);
          return r.getBoundingClientRect().width;
        };
        const maxDelta = Math.max(...[',', '.', ':'].map(ch => Math.abs(measure(true, ch) - measure(false, ch))));
        probe.remove();
        return maxDelta;
      })(),
      headings,
      hasLandmarks: Boolean(
        document.querySelector('main')
        && document.querySelector('header')
        && document.querySelector('[role="group"][aria-label="Specimen controls"]'),
      ),
      hasSkipLink: Boolean(skip && skip.getAttribute('href') === '#main-content'),
      layerOverrideBg: getComputedStyle(probe).backgroundColor,
    };
  })()`)
  assert.ok(s.sansLoaded, 'Kurofoam Sans webfont must load')
  assert.ok(s.proseLoaded, 'Kurofoam Text prose webfont must load')
  assert.ok(s.okinaWidth > 2, `Kurofoam Text okina must advance (got ${s.okinaWidth}px)`)
  assert.notEqual(s.okinaFallback[0], s.okinaFallback[1], 'The okina probe needs two fallbacks of different widths')
  assert.ok(s.sansWidths[0] > 0 && s.sansWidths[0] === s.sansWidths[1], 'Kurofoam Sans must draw a spacing okina')
  assert.ok(s.okinaKernDelta < 0.5, 'Spacing letters must not inherit quote kerning')
  assert.equal(s.okinaBundled[0], s.okinaBundled[1], `Kurofoam Text must draw the okina itself (widths ${s.okinaBundled})`)
  assert.ok(s.tnumPunctDelta <= 0.5, `Kurofoam Sans tnum punctuation must match proportional width (delta ${s.tnumPunctDelta}px)`)
  assert.ok(s.hasLandmarks && s.hasSkipLink)
  for (let i = 1; i < s.headings.length; i++) {
    assert.ok(s.headings[i] <= s.headings[i - 1] + 1, `Skipped heading level in ${JSON.stringify(s.headings)}`)
  }
  assertHexClose(
    rgbToHex(s.layerOverrideBg),
    TOKENS.surfaces.oceanic.light.accent,
    'Unlayered utility must override @layer kurofoam.components',
  )
}

async function verifyEightModes(cdp) {
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  let checkedModes = 0
  for (const surface of ['oceanic', 'slate']) {
    for (const theme of ['light', 'dark']) {
      for (const contrastMode of ['normal', 'more']) {
        const modeKey =
          theme === 'dark'
            ? contrastMode === 'more'
              ? 'darkHighContrast'
              : 'dark'
            : contrastMode === 'more'
              ? 'lightHighContrast'
              : 'light'
        const expected = TOKENS.surfaces[surface][modeKey]
        const res = await cdp.evalExpr(`(() => {
          document.documentElement.setAttribute('data-surface', ${JSON.stringify(surface)});
          document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
          document.documentElement.setAttribute('data-contrast', ${JSON.stringify(contrastMode)});
          const body = getComputedStyle(document.body);
          const btn = getComputedStyle(document.getElementById('btn-primary'));
          const cardElev = getComputedStyle(document.getElementById('card-elevated'));
          const callout = getComputedStyle(document.getElementById('callout-info'));
          const badge = getComputedStyle(document.getElementById('badge-success'));
          const badgeSolid = getComputedStyle(document.getElementById('badge-solid-primary'));
          return {
            bodyBg: body.backgroundColor,
            bodyFg: body.color,
            btnBg: btn.backgroundColor,
            btnFg: btn.color,
            cardElevShadow: cardElev.boxShadow,
            cardElevRadius: cardElev.borderTopLeftRadius,
            calloutBg: callout.backgroundColor,
            calloutFg: callout.color,
            badgeBg: badge.backgroundColor,
            badgeFg: badge.color,
            badgeSolidBg: badgeSolid.backgroundColor,
            badgeSolidFg: badgeSolid.color,
          };
        })()`)

        const minText = contrastMode === 'more' ? 7.0 : 4.5
        assertHexClose(rgbToHex(res.bodyBg), expected.background, `${surface}.${modeKey}.background`)
        assertHexClose(rgbToHex(res.bodyFg), expected.foreground, `${surface}.${modeKey}.foreground`)
        assertHexClose(rgbToHex(res.btnBg), expected.primary, `${surface}.${modeKey}.primary`)
        assert.ok(contrastRatio(rgbToHex(res.bodyFg), rgbToHex(res.bodyBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.btnFg), rgbToHex(res.btnBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.calloutFg), rgbToHex(res.calloutBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.badgeFg), rgbToHex(res.badgeBg)) >= minText)
        assert.ok(contrastRatio(rgbToHex(res.badgeSolidFg), rgbToHex(res.badgeSolidBg)) >= minText)
        const FLAT_SHADOW = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px'
        if (surface === 'oceanic' && theme === 'light') {
          assert.ok(res.cardElevShadow !== 'none' && res.cardElevShadow !== FLAT_SHADOW, 'Oceanic light elevated card needs shadow')
        } else {
          assert.equal(res.cardElevShadow, FLAT_SHADOW, `${surface}.${theme} card must remain flat`)
        }
        assert.equal(res.cardElevRadius, surface === 'oceanic' ? '20px' : '12px')
        checkedModes++
      }
    }
  }
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })
  return checkedModes
}

async function verifyMediaKeyboardAndReflow(cdp) {
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  assert.notEqual(await cdp.evalExpr(`getComputedStyle(document.getElementById('btn-primary')).transitionDuration`), '0s')

  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-contrast', value: 'more' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  })
  const mediaRes = await cdp.evalExpr(`(() => {
    document.documentElement.removeAttribute('data-surface');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-contrast');
    return {
      bodyBg: getComputedStyle(document.body).backgroundColor,
      durationBase: getComputedStyle(document.documentElement).getPropertyValue('--kf-duration-base').trim(),
      btnTransition: getComputedStyle(document.getElementById('btn-primary')).transitionDuration,
    };
  })()`)
  assertHexClose(rgbToHex(mediaRes.bodyBg), TOKENS.surfaces.oceanic.darkHighContrast.background, 'Emulated dark+HC')
  assert.equal(mediaRes.durationBase, '0ms')
  assert.equal(mediaRes.btnTransition, '0s')

  const normalOverride = await cdp.evalExpr(`(() => {
    document.documentElement.setAttribute('data-contrast', 'normal');
    return getComputedStyle(document.body).backgroundColor;
  })()`)
  assertHexClose(rgbToHex(normalOverride), TOKENS.surfaces.oceanic.dark.background, 'data-contrast=normal override')

  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  const fcBadge = await cdp.evalExpr(`(() => {
    const cs = getComputedStyle(document.getElementById('badge-success'));
    return { style: cs.borderTopStyle, width: cs.borderTopWidth };
  })()`)
  assert.equal(fcBadge.style, 'solid')
  assert.equal(fcBadge.width, '1px')
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })

  await cdp.evalExpr(`document.getElementById('btn-open-dialog').focus()`)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' })
  const focusInfo = await cdp.evalExpr(`(() => {
    const el = document.activeElement;
    return { id: el?.id || null, outline: getComputedStyle(el).outlineStyle };
  })()`)
  assert.equal(focusInfo.id, 'btn-layer-probe')
  assert.notEqual(focusInfo.outline, 'none')

  await cdp.evalExpr(`document.getElementById('demo-dialog').showModal()`)
  assert.equal(await cdp.evalExpr(`document.getElementById('demo-dialog').open`), true)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  assert.equal(await cdp.evalExpr(`!document.getElementById('demo-dialog').open`), true)

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true })
  await cdp.evalExpr(`document.documentElement.setAttribute('data-density', 'compact')`)
  assert.equal(await cdp.evalExpr(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), true)
  const targetHeight = await cdp.evalExpr(`document.getElementById('btn-primary').getBoundingClientRect().height`)
  const fieldHeight = await cdp.evalExpr(`document.getElementById('field-valid').getBoundingClientRect().height`)
  assert.ok(targetHeight >= 44, `Touch button height ${targetHeight}px < 44px`)
  assert.ok(fieldHeight >= 44, `Touch field height ${fieldHeight}px < 44px`)
  return targetHeight
}

async function runChecks() {
  const chrome = findChromeBinary()
  assert.ok(chrome, 'Headless Chromium binary not found ($CHROME_PATH)')
  const userDataDir = mkdtempSync(resolve(tmpdir(), 'kurofoam-chrome-'))
  const { server, baseUrl } = await startStaticServer(ROOT)
  let ws
  let child
  try {
    const launched = await launchPageCdp(chrome, userDataDir)
    child = launched.child
    ws = launched.ws
    const { cdp } = launched
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Network.enable')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })

    const loadDone = new Promise((res, rej) => {
      const deadline = Date.now() + 30_000
      const timer = setInterval(() => {
        if (cdp.events.some((e) => e.method === 'Page.loadEventFired')) {
          clearInterval(timer)
          res()
        } else if (Date.now() > deadline) {
          clearInterval(timer)
          rej(new Error('Specimen page did not finish loading within 30s'))
        }
      }, 25)
    })
    loadDone.catch(() => {}) // The await below reports it; this covers navigate failing first.
    await cdp.send('Page.navigate', { url: `${baseUrl}/specimen/index.html` })
    await loadDone
    await cdp.evalExpr(`(() => {
      document.documentElement.setAttribute('data-surface', 'oceanic');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.setAttribute('data-contrast', 'normal');
      return document.fonts.ready.then(() => true);
    })()`)

    await verifyStructureAndFont(cdp)
    const checkedModes = await verifyEightModes(cdp)
    await verifyNestedCascade(cdp, baseUrl, { tokens: TOKENS, rgbToHex, assertHexClose })
    const targetHeight = await verifyMediaKeyboardAndReflow(cdp)
    await verifyPatterns(cdp, baseUrl, { rgbToHex })
    await verifyEditorial(cdp, baseUrl, { rgbToHex, tokens: TOKENS })
    await verifyStory(cdp, baseUrl)

    const errs = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error'))
    const badHttp = cdp.events.filter((e) => e.method === 'Network.responseReceived' && e.params?.response?.status >= 400)
    assert.equal(errs.length, 0, `Browser errors: ${JSON.stringify(errs.map((e) => e.params))}`)
    assert.equal(badHttp.length, 0, `Failed requests: ${JSON.stringify(badHttp.map((e) => [e.params.response.status, e.params.response.url]))}`)

    console.log(
      JSON.stringify({
        status: 'PASS',
        checkedModes,
        nestedCascade: 'PASS',
        patterns: 'PASS',
        editorial: 'PASS',
        story: 'PASS',
        emulatedMedia: 'PASS',
        keyboardAndDialog: 'PASS',
        reflow320px: 'PASS',
        coarseTouchTargetPx: targetHeight,
      }),
    )
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) ws.close()
    if (child) {
      await new Promise((resolveKill) => {
        if (child.exitCode !== null) return resolveKill()
        child.once('exit', resolveKill)
        child.kill('SIGKILL')
        setTimeout(resolveKill, 500)
      })
    }
    server.close()
    rmSync(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
}

runChecks().catch((err) => {
  console.error(err)
  process.exit(1)
})
