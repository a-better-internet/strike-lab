// Acceptance tests for milestone M1. Run: node tests/m1.cjs   (needs Playwright + Chromium)
// Criterion numbers refer to SPEC.md section 7.
// Square free plate reference values, Poisson 0.3: Leissa, "Vibration of Plates" / "The free vibration of
// rectangular plates" (1973), as widely tabulated: 13.468 19.596 24.270 34.801 34.801 61.093 (quoted, not re-derived).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const file = path.resolve(__dirname, '../index.html'), shots = process.argv[2];
let fails = 0;
const check = (id, ok, info) => { if (!ok) fails++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${info}`); };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: shots ? 2 : 1, offline: true });
  const page = await ctx.newPage(), errs = [], reqs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall due to ReadPixels/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  const t0 = Date.now(); await page.goto('file://' + file); console.log('load ms', Date.now() - t0);

  // Live: first click after load
  const live = () => page.evaluate(() => new Promise(r => { let m = 0, n = 0; const b = new Float32Array(2048), S = strikeLab.audio;
    const f = () => { if (S.taps) for (const t of S.taps) { t.getFloatTimeDomainData(b); for (const v of b) m = Math.max(m, Math.abs(v)); } ++n < 25 ? setTimeout(f, 20) : r(m); }; f(); }));
  const pos = await page.evaluate(() => { const b = strikeLab.box(), r = document.getElementById('play').getBoundingClientRect(); return { x: r.x + b.x, y: r.y + b.y, w: b.w, h: b.h }; });
  if (shots) await page.screenshot({ path: shots + '/m1-start.png' });
  await page.mouse.click(pos.x + pos.w * .2, pos.y + pos.h * .25);
  const first = await live(); check('1,6 first click sounds on file://', first > .005, 'peak ' + first.toFixed(4));
  const lat = [];
  for (let i = 0; i < 10; i++) { await page.mouse.click(pos.x + pos.w * .7, pos.y + pos.h * .3); await page.waitForTimeout(120);
    lat.push(await page.evaluate(() => strikeLab.audio.mainMs + (strikeLab.audio.last.lastStart - strikeLab.audio.sentAt) * 1000)); }
  check('8 pointerup to first excited sample <= 20 ms', Math.max(...lat) <= 20 && Math.min(...lat) >= 0, 'max ' + Math.max(...lat).toFixed(1) + ' ms (event handling plus audio clock)');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  check('Escape silences', await page.evaluate(() => strikeLab.audio.active) === 0, '');
  const before = await page.evaluate(() => strikeLab.audio.last.lastStart);
  await page.mouse.click(pos.x - 20, pos.y - 20);
  await page.mouse.move(pos.x + 60, pos.y + 60); await page.mouse.down(); await page.mouse.move(pos.x + 90, pos.y + 60); await page.mouse.up(); await page.waitForTimeout(150);
  await page.evaluate(() => strikeLab.audio.bank.port.postMessage({ type: 'poll' })); await page.waitForTimeout(80);
  check('outside click is silent and a drag scrapes, no strike', await page.evaluate(() => strikeLab.audio.last.kind) === 'scrape', ''); await page.keyboard.press('Escape');
  await page.mouse.move(pos.x + 60, pos.y + 60); await page.mouse.down(); await page.mouse.down({ button: 'right' }); await page.mouse.up(); await page.mouse.up({ button: 'right' }); await page.waitForTimeout(150);
  check('left release while right is held still strikes', await page.evaluate(() => strikeLab.audio.last.lastStart) > before, ''); await page.keyboard.press('Escape');
  await page.focus('#play'); await page.keyboard.press('ArrowLeft'); await page.keyboard.down('Enter'); await page.waitForTimeout(350);
  if (shots) await page.screenshot({ path: shots + '/m1-hold.png' });
  await page.keyboard.up('Enter'); check('39 keyboard strike', await live() > .005, '');
  if (shots) await page.screenshot({ path: shots + '/m1-ring.png' });
  await page.keyboard.press('Escape');

  // Offline measurements
  const R = await page.evaluate(async () => {
    const S = strikeLab, base = { shape: 'plate', material: 'steel', hardness: .62, size: 1, width: 1, drive: 1 }, o = {}, SR = 48000;
    const db = v => 20 * Math.log10(v + 1e-30), peak = c => { let m = 0; for (const a of c) for (const v of a) m = Math.max(m, Math.abs(v)); return m; };
    const amp = (x, f, a, n) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / SR; re += w * x[a + i] * Math.cos(p); im -= w * x[a + i] * Math.sin(p); } return [4 * re / n, 4 * im / n]; };
    const mag = z => Math.hypot(...z), en = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s; };
    const peakFreq = (x, f, a, n) => { let best = 0, bf = 0; for (let c = -20; c <= 20; c += .25) { const g = f * 2 ** (c / 1200), m = mag(amp(x, g, a, n)); if (m > best) { best = m; bf = g; } } return bf; };
    const fft = (x, n) => { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[i] || 0;
      for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
      for (let l = 2; l <= n; l *= 2) for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const a = -2 * Math.PI * k / l, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + l / 2, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c; re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m; } return [re, im]; };
    const centroid = x => { const [r, i] = fft(x.slice(0, 16384).map((v, n) => v * (.5 + .5 * Math.cos(Math.PI * n / 16384))), 16384); let a = 0, b = 0; for (let k = 1; k < 8192; k++) { const m = r[k] ** 2 + i[k] ** 2; // tapered, power-weighted: leakage would swamp soft hits
      a += m * k; b += m; } return a / b * SR / 16384; };
    // 2 bar partials as rendered (steel detune is part of the material, at most 2 cents = 0.12%)
    const bar = { ...base, shape: 'bar', hardness: 1 }, bm = S.objectModes(bar), [bl] = await S.render(bar, [{ x: -.5, y: 0, force: .5 }], 1.2, true);
    const pf = bm.slice(0, 4).map(m => peakFreq(bl, m.f, 4800, 40000)); o.bar = pf.map(f => f / pf[0]);
    // 3 decay
    o.decay = {};
    for (const material of ['steel', 'glass', 'oak']) {
      const st = { ...bar, material }, ms = S.objectModes(st).slice(0, 5), [l] = await S.render(st, [{ x: -.5, y: 0, force: 1 }], 1, true);
      o.decay[material] = ms.map(m => { const n = 2400, gap = Math.round(Math.min(.5, 2 / m.sigma) * SR), a = mag(amp(l, m.f, 960, n)), b = mag(amp(l, m.f, 960 + gap, n)); const [al, be] = { steel: [.8, 3e-8], glass: [3.5, 4e-7], oak: [22, 4e-6] }[material]; /* from SPEC 3.2, not the app */ return { want: 6.91 / (al + be * m.f * m.f), got: 6.91 / (Math.log(a / b) / (gap / SR)) }; });
    }
    // 4 position
    const [c0] = await S.render(bar, [{ x: 0, y: 0, force: .5 }], 1, true);
    o.mode2 = db(mag(amp(c0, bm[1].f, 960, 40000)) / mag(amp(bl, bm[1].f, 960, 40000)));
    // 5 hardness
    o.cent = []; for (const hardness of [0, .25, .5, .75, 1]) o.cent.push(centroid((await S.render({ ...base, hardness }, [{ x: -.4, y: -.35, force: .5 }], .5, true))[0]));
    // 6 force
    o.map = [0, 100, 600].map(S.forceFromHold); o.hardest = []; for (const force of [0, 1]) o.hardest.push(centroid((await S.render({ ...base, hardness: 1 }, [{ x: -.4, y: -.35, force }], .5, true))[0]));
    const soft = await S.render(base, [{ x: -.4, y: -.35, force: 0 }], .5, true), full = await S.render(base, [{ x: -.4, y: -.35, force: 1 }], .5, true);
    o.force = 10 * Math.log10((en(full[0]) + en(full[1])) / (en(soft[0]) + en(soft[1]))); o.fcent = [centroid(soft[0]), centroid(full[0])];
    // 7 ceiling
    o.max = -99; for (const shape of ['plate', 'bar']) for (const drive of [1, 10]) for (const hardness of [.3, 1]) {
      const c = await S.render({ ...base, shape, drive, hardness }, Array.from({ length: 8 }, () => ({ x: -.5, y: -.5, force: 1 })), .6, false, false); o.max = Math.max(o.max, db(peak(c))); }
    // stealing: 20 fast strikes, no big step
    const many = await S.render(base, Array.from({ length: 20 }, (_, i) => ({ t: i * .03, x: -.3 + i * .03, y: .2, force: .6 })), 1.2); o.finite = many.every(a => a.every(Number.isFinite)); o.many = db(peak(many));
    const low = { ...base, shape: 'bar', size: 4, hardness: 0 }, nine = await S.render(low, [...Array.from({ length: 8 }, (_, i) => ({ t: i * .02, x: -.5, y: 0, force: .5 })), { t: .5, x: -.5, y: 0, force: 0 }], .7, true);
    { const l = nine[0]; let st = 0, pk = 0; for (let i = 23900; i < 24600; i++) { st = Math.max(st, Math.abs(l[i] - 2 * l[i - 1] + l[i - 2])); pk = Math.max(pk, Math.abs(l[i])); } o.steal = st / pk; }
    o.size = S.objectModes({ ...base, size: 2 })[5].f / S.objectModes(base)[5].f;
    o.centre = 0; for (const shape of ['plate', 'bar']) for (const material of ['glass', 'steel', 'oak']) for (const size of [.25, .5, 2, 4]) { const [l, r] = await S.render({ ...base, shape, material, size, width: .8 }, [{ x: 0, y: 0, force: .5 }], .5, true); o.centre = Math.max(o.centre, Math.abs(10 * Math.log10(en(r) / en(l)))); }
    // raw level of single full hits, tap level
    o.levels = {}; o.st = {}; o.lean = {}; o.mono = 99;
    for (const shape of ['plate', 'bar']) for (const material of ['glass', 'steel', 'oak']) {
      const key = shape + ' ' + material, st = { ...base, shape, material }, sp = shape === 'bar' ? [.3, 0] : [.3, .2];
      const f = await S.render(st, [{ x: -.45, y: -.4, force: 1 }], .5, true), t = await S.render(st, [{ x: -.45, y: -.4, force: .12 }], .5); o.levels[key] = [db(peak(f)), db(peak(t))];
      const corr = async w => { const [l, r] = await S.render({ ...st, width: w }, [{ x: sp[0], y: sp[1], force: .5 }], .5); let q = 0; for (let i = 0; i < l.length; i++) q += l[i] * r[i]; return q / Math.sqrt(en(l) * en(r)); };
      o.st[key] = [await corr(1), await corr(.8), await corr(.2)];
      o.lean[key] = []; for (const x of [-.45, 0, .45]) { const [l, r] = await S.render(st, [{ x, y: shape === 'bar' ? 0 : .03, force: .5 }], .5, true); o.lean[key].push(10 * Math.log10(en(r) / en(l))); }
      for (const x of [-.5, -.2, 0, .5]) { const e = S.strikeEvent(st, x, .1, 1); for (let k = 0; k < e.g.length; k++) { const p = Math.sqrt((e.lr[k] ** 2 + e.li[k] ** 2 + e.rr[k] ** 2 + e.ri[k] ** 2) / 2), m = Math.hypot(e.lr[k] + e.rr[k], e.li[k] + e.ri[k]) / 2; o.mono = Math.min(o.mono, db(m / p)); } }
    }
    let t1 = performance.now(); const sq = S.plateModel(1, 64); o.ritz = performance.now() - t1; o.square = sq.omega.slice(0, 6);
    const fine = S.plateModel(.78, 96, 26).omega; o.conv = Math.max(...S.MODELS.plate.omega.map((w, i) => Math.abs(w / fine[i] - 1)));
    return o;
  });
  const f = (a, d = 3) => a.map(v => v.toFixed(d)).join(' ');
  check('2 bar ratios within 0.5%', [1, 2.756, 5.404, 8.933].every((r, i) => Math.abs(R.bar[i] / r - 1) < .005), f(R.bar));
  const err = Math.max(...Object.values(R.decay).flat().map(d => Math.abs(d.got / d.want - 1)));
  check('3 decay within 5% of formula', err < .05, 'worst ' + (err * 100).toFixed(2) + '%');
  check('3 steel > glass > oak', [0, 1, 2, 3, 4].every(i => R.decay.steel[i].got > R.decay.glass[i].got && R.decay.glass[i].got > R.decay.oak[i].got), '');
  check('4 centre strike removes mode 2', R.mode2 <= -40, R.mode2.toFixed(0) + ' dB');
  check('5 hardness raises centroid', R.cent.every((v, i) => !i || v > R.cent[i - 1]), f(R.cent, 0) + ' Hz');
  check('6 force range 24 dB +-3, brighter', Math.abs(R.force - 24) <= 3 && R.fcent[1] > R.fcent[0] && R.hardest[1] > R.hardest[0] && R.map.join() === '0,0,1', R.force.toFixed(1) + ' dB; ' + f(R.fcent, 0) + ' Hz');
  check('7 ceiling -1 dBFS, safety clamp off', R.max <= -1, R.max.toFixed(2) + ' dBFS'); check('voice stealing finite', R.finite && R.many <= -1, R.many.toFixed(1) + ' dBFS');
  check('stolen voice does not click', R.steal < .01, 'largest curvature ' + (R.steal * 100).toFixed(2) + '% of peak');
  check('double size halves pitch', Math.abs(R.size - .5) < 1e-6, '');
  check('51 centre balance at 25-400% size, default width', R.centre <= 3, 'worst ' + R.centre.toFixed(1) + ' dB');
  for (const [k, c] of Object.entries(R.st)) check('49 stereo ' + k, c[0] < .95 && c[0] > 0 && c[2] < .9999, 'correlation at 100/80/20% width: ' + f(c));
  check('50 mono loss <= 3 dB', R.mono >= -3, R.mono.toFixed(2) + ' dB');
  for (const [k, c] of Object.entries(R.lean)) check('51 lean ' + k, c[0] <= c[1] - 1 && c[2] >= c[1] + 1 && Math.abs(c[1]) <= 3, 'R-L dB at left/centre/right: ' + f(c, 1));
  check('11 (early) square plate within 2%', [13.468, 19.596, 24.27, 34.801, 34.801, 61.093].every((r, i) => Math.abs(R.square[i] / r - 1) < .02), f(R.square));
  console.log('info: Ritz ms', R.ritz.toFixed(0), ' worst mode change with bigger basis', (R.conv * 100).toFixed(2) + '%'); console.log('info: raw full-hit peak / light tap output peak, dB', JSON.stringify(R.levels, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));

  // 39 accessibility, 40 purity
  const a11y = await page.evaluate(() => { const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const bg = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') return c; } }; let worst = 99;
    for (const e of document.querySelectorAll('h1,h2,p:not([hidden]),label,output,span,legend,select,button:not([disabled]):not([hidden])')) { if (!e.textContent.trim()) continue; const a = lum(getComputedStyle(e).color), b = lum(bg(e)); worst = Math.min(worst, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)); }
    return { worst, unlabelled: [...document.querySelectorAll('input,select')].filter(i => !i.labels.length).length }; });
  check('39 contrast and labels', a11y.worst >= 4.5 && !a11y.unlabelled, 'lowest contrast ' + a11y.worst.toFixed(1));
  await page.check('#morph'); const seen = new Set(); let ring = true; await page.evaluate(() => { document.activeElement.blur(); });
  for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const e = document.activeElement; if (e === document.body) return null; const t = e.type === 'radio' ? e.nextElementSibling : e; return [e.id || e.name, getComputedStyle(t).outlineStyle !== 'none']; }); if (r) { seen.add(r[0]); ring = ring && r[1]; } }
  check('39 tab order and focus ring', ['shape', 'mode', 'play', 'material', 'hard', 'size', 'width', 'drive', 'count', 'surface', 'grid', 'spec', 'act', 'blend', 'matB', 'morph', 'delay', 'time', 'press', 'finger', 'room'].every(k => seen.has(k)) && ring, [...seen].join(' ')); await page.uncheck('#morph');
  check('40 no Math.random, no network', !/Math\.random/.test(fs.readFileSync(file, 'utf8')) && !reqs.length, '');
  for (const [w, h] of [[1440, 900], [1280, 720]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
    check('layout ' + w + ' fits the window', await page.evaluate(() => [...document.querySelectorAll('canvas')].every(c => c.getBoundingClientRect().bottom <= innerHeight && c.clientHeight > 80)), ''); }
  for (const [w, h] of [[1024, 700], [390, 844]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200);
    check('layout ' + w, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll'); if (shots) await page.screenshot({ path: `${shots}/m1-${w}.png` }); }
  if (shots) { await page.setViewportSize({ width: 1440, height: 900 }); await page.check('[value=bar]', { force: true }); await page.check('[value=oak]', { force: true }); await page.waitForTimeout(200); await page.screenshot({ path: shots + '/m1-oak.png' });
    await page.check('[value=plate]', { force: true }); await page.check('[value=glass]', { force: true }); await page.waitForTimeout(200); await page.screenshot({ path: shots + '/m1-glass.png' }); }
  check('1 no console errors', !errs.length, errs.join(' | '));
  await browser.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
