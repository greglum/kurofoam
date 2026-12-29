import assert from 'node:assert/strict'
import { contrastRatio } from './color.mjs'

// Runs on specimen/editorial.html, which uses only shipped classes and data-style="editorial".
export async function verifyEditorial(cdp, baseUrl, { rgbToHex, tokens }) {
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Page.navigate', { url: `${baseUrl}/specimen/editorial.html` })
  const ready = `location.pathname.endsWith('/editorial.html') && document.readyState === 'complete'`
  for (let i = 0; i < 200 && !(await cdp.evalExpr(ready)); i++) await new Promise((r) => setTimeout(r, 25))
  assert.ok(await cdp.evalExpr(ready), 'specimen/editorial.html did not finish loading')
  assert.ok(await cdp.evalExpr(`document.fonts.ready.then(() => document.fonts.check('400 88px "Kurofoam Sans"'))`), 'Kurofoam Sans did not load for the display line')

  const roles = tokens.editorial.roles
  for (const surface of ['oceanic', 'slate']) {
    for (const theme of ['light', 'dark']) {
      for (const contrast of ['normal', 'more']) {
        const seen = await cdp.evalExpr(`(() => {
          const root = document.documentElement;
          for (const [k, v] of Object.entries(${JSON.stringify({ surface, theme, contrast })})) root.setAttribute('data-' + k, v);
          const page = getComputedStyle(document.body).backgroundColor;
          const cs = (sel) => getComputedStyle(document.querySelector(sel));
          const text = ['.kf-ed-display', '.kf-ed-lead', '.kf-meta', '#row-link', '.kf-facts > dt', '#refresh']
            .map((sel) => ({ sel, fg: cs(sel).color, bg: page }));
          text.push({ sel: '#action', fg: cs('#action').color, bg: cs('#action').backgroundColor });
          return { page, text };
        })()`)
        const mode = `${theme}${contrast === 'more' ? 'HighContrast' : ''}`
        assert.equal(rgbToHex(seen.page), roles.background[mode], `editorial ground in ${surface} ${mode}`)
        const min = contrast === 'more' ? 7 : 4.5
        for (const { sel, fg, bg } of seen.text) {
          const ratio = contrastRatio(rgbToHex(fg), rgbToHex(bg))
          assert.ok(ratio >= min, `${sel} is ${ratio.toFixed(2)}:1 in editorial ${surface} ${theme} ${contrast}`)
        }
      }
    }
  }

  const type = async () => cdp.evalExpr(`(() => {
    const cs = getComputedStyle(document.getElementById('display'));
    const size = parseFloat(cs.fontSize);
    return { family: cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''), size, tracking: Number((parseFloat(cs.letterSpacing) / size).toFixed(3)) };
  })()`)
  const wide = await type()
  const { display } = tokens.editorial
  assert.deepEqual(wide, { family: 'Kurofoam Sans', size: display.maxPx, tracking: display.trackingAtMaxEm }, 'display type at 1280px')

  const card = await cdp.evalExpr(`(() => { const cs = getComputedStyle(document.getElementById('card')); return { shadow: cs.boxShadow, radius: cs.borderRadius }; })()`)
  assert.deepEqual({ ...card, shadow: card.shadow.replace('rgba(0, 0, 0, 0) 0px 0px 0px 0px', 'none') }, { shadow: 'none', radius: '8px' }, 'editorial cards are flat with a small radius')

  await cdp.evalExpr(`document.getElementById('display').scrollIntoView(); document.querySelector('.kf-meta').tabIndex = -1; document.querySelector('.kf-meta').focus()`)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' })
  const focus = await cdp.evalExpr(`(() => {
    const cs = getComputedStyle(document.activeElement);
    return { id: document.activeElement.id, style: cs.outlineStyle, width: cs.outlineWidth, ring: cs.outlineColor, page: getComputedStyle(document.body).backgroundColor };
  })()`)
  const { ring, page, ...shown } = focus
  assert.deepEqual(shown, { id: 'action', style: 'solid', width: '2px' }, 'the teal action takes a visible focus ring')
  assert.ok(contrastRatio(rgbToHex(ring), rgbToHex(page)) >= 3, 'focus ring is under 3:1 on the page')

  // With normal motion, text and fill must flip together the moment the theme changes.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  for (const theme of ['dark', 'light']) {
    const flip = await cdp.evalExpr(`(() => {
      document.documentElement.setAttribute('data-theme', '${theme}');
      const cs = getComputedStyle(document.getElementById('action'));
      return { fg: cs.color, bg: cs.backgroundColor };
    })()`)
    const ratio = contrastRatio(rgbToHex(flip.fg), rgbToHex(flip.bg))
    assert.ok(ratio >= 4.5, `action text is ${ratio.toFixed(2)}:1 right after switching to ${theme}`)
  }
  assert.equal(await cdp.evalExpr(`(() => { const sheet = document.querySelector('link[href$="components.css"]'); sheet.disabled = true; const a = document.getElementById('action'); a.hidden = true; const d = getComputedStyle(a).display; a.hidden = false; sheet.disabled = false; return d; })()`), 'none', 'hidden must hide the action')

  // The shadcn bridge must keep links on the editorial primary and menu fills muted, at the root and nested.
  const bridge = await cdp.evalExpr(`new Promise((resolve) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '../web/shadcn.css' });
    link.onload = () => {
      const nested = Object.assign(document.createElement('div'), { innerHTML: '<a class="kf-link" href="#">x</a><span style="background: var(--accent)">x</span><span style="background: var(--muted)">x</span>' });
      nested.setAttribute('data-surface', 'oceanic');
      document.getElementById('main').append(nested);
      const color = (el, prop) => getComputedStyle(el)[prop];
      const [a, accent, muted] = nested.children;
      resolve({
        root: color(document.getElementById('row-link'), 'color') === color(document.getElementById('action'), 'backgroundColor'),
        nestedLink: color(a, 'color') === color(document.getElementById('action'), 'backgroundColor'),
        nestedMenu: color(accent, 'backgroundColor') === color(muted, 'backgroundColor'),
      });
      nested.remove();
      link.remove();
    };
    document.head.append(link);
  })`)
  assert.deepEqual(bridge, { root: true, nestedLink: true, nestedMenu: true }, 'shadcn bridge under the editorial style')

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true })
  const narrow = await cdp.evalExpr(`(() => {
    const height = (sel) => document.querySelector(sel).getBoundingClientRect().height;
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      heights: Object.fromEntries(['#action', '#refresh'].map((s) => [s, height(s)])),
    };
  })()`)
  assert.equal(narrow.overflow, 0, `Editorial specimen overflows by ${narrow.overflow}px at 320px`)
  for (const [sel, height] of Object.entries(narrow.heights)) assert.ok(height >= 44, `${sel} is ${height}px tall on touch`)
  const small = await type()
  assert.equal(small.size, display.minPx, 'display size at 320px')
  assert.equal(small.tracking, display.trackingAtMinEm, 'display tracking at 320px')
}
