import assert from 'node:assert/strict'
import { contrastRatio } from './color.mjs'

// Runs on specimen/patterns.html, which uses only shipped classes.
export async function verifyPatterns(cdp, baseUrl, { rgbToHex }) {
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await cdp.send('Page.navigate', { url: `${baseUrl}/specimen/patterns.html` })
  const ready = `location.pathname.endsWith('/patterns.html') && document.readyState === 'complete'`
  for (let i = 0; i < 200 && !(await cdp.evalExpr(ready)); i++) await new Promise((r) => setTimeout(r, 25))
  assert.ok(await cdp.evalExpr(ready), 'specimen/patterns.html did not finish loading')

  for (const surface of ['oceanic', 'slate']) {
    for (const theme of ['light', 'dark']) {
      for (const contrast of ['normal', 'more']) {
        const pairs = await cdp.evalExpr(`(() => {
          const root = document.documentElement;
          for (const [k, v] of Object.entries(${JSON.stringify({ surface, theme, contrast })})) root.setAttribute('data-' + k, v);
          const menu = document.getElementById('row-menu');
          menu.showPopover();
          const pick = (sel) => {
            const cs = getComputedStyle(document.querySelector(sel));
            return { sel, fg: cs.color, bg: cs.backgroundColor };
          };
          const out = ['#nav-current', '#seg-on', '.kf-page'].map(pick);
          const menuBg = getComputedStyle(menu).backgroundColor;
          for (const sel of ['.kf-menu-item', '.kf-menu-item-danger']) out.push({ ...pick(sel), bg: menuBg });
          const page = getComputedStyle(document.body).backgroundColor;
          for (const sel of ['.kf-meta', '.kf-facts > dt', '.kf-title']) out.push({ ...pick(sel), bg: page });
          menu.hidePopover();
          return out;
        })()`)
        const min = contrast === 'more' ? 7 : 4.5
        for (const { sel, fg, bg } of pairs) {
          const ratio = contrastRatio(rgbToHex(fg), rgbToHex(bg))
          assert.ok(ratio >= min, `${sel} is ${ratio.toFixed(2)}:1 in ${surface} ${theme} ${contrast}`)
        }
      }
    }
  }

  const base = await cdp.evalExpr(`(() => {
    const gap = (sel) => getComputedStyle(document.querySelector(sel)).rowGap;
    const button = document.getElementById('open-new');
    button.hidden = true;
    const hiddenDisplay = getComputedStyle(button).display;
    button.hidden = false;
    return { page: gap('#main'), nested: gap('#environments'), hiddenDisplay };
  })()`)
  assert.deepEqual(base, { page: '32px', nested: '16px', hiddenDisplay: 'none' }, 'gap must not inherit and hidden must hide')

  await cdp.evalExpr(`document.getElementById('nav-current').focus()`)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' })
  const focus = await cdp.evalExpr(`(() => {
    const cs = getComputedStyle(document.activeElement);
    return { cls: document.activeElement.className, style: cs.outlineStyle, width: cs.outlineWidth };
  })()`)
  assert.deepEqual(focus, { cls: 'kf-nav-item', style: 'solid', width: '2px' })

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true })
  const narrow = await cdp.evalExpr(`(() => {
    document.documentElement.setAttribute('data-density', 'compact');
    const height = (sel) => document.querySelector(sel).getBoundingClientRect().height;
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      heights: Object.fromEntries(['#nav-current', '#seg-on', '#check'].map((s) => [s, height(s)])),
      dialogWidth: (() => { const d = document.getElementById('new-release'); d.showModal(); const w = d.getBoundingClientRect().width; d.close(); return w; })(),
      tableScrolls: (() => { const el = document.getElementById('release-scroll'); return el.scrollWidth > el.clientWidth; })(),
    };
  })()`)
  assert.equal(narrow.overflow, 0, `Pattern specimen overflows by ${narrow.overflow}px at 320px`)
  assert.equal(narrow.dialogWidth, 288, 'A dialog keeps a 16px margin on each side at 320px')
  assert.ok(narrow.tableScrolls, 'Wide table must scroll inside kf-scroll')
  for (const [sel, height] of Object.entries(narrow.heights)) assert.ok(height >= 44, `${sel} is ${height}px tall on touch`)
}
