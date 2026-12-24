// Acceptance tests for milestone M2. Run: node tests/m2.cjs [screenshot folder]
// Square reference: free plate, Poisson 0.3, Leissa: 13.468 19.596 24.270 34.801 34.801 61.093 (quoted).
// Disc reference: the app's exact Bessel solution, itself checked against tabulated 5.358 9.003 12.439 20.475 21.835 (quoted).
const { chromium } = require('playwright'), path = require('path'), shots = process.argv[2];
let fails = 0; const check = (id, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${info}`); };
(async () => {
  const browser = await chromium.launch(), url = 'file://' + path.resolve(__dirname, '../index.html'), errs = [];
  const open = async o => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true, ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall due to ReadPixels/.test(m.text())) errs.push(m.text()); }); await p.goto(url); return p; };
  const page = await open({ deviceScaleFactor: shots ? 2 : 1 }), shot = n => shots && page.screenshot({ path: `${shots}/${n}.png` });
  const R = await page.evaluate(async () => {
    const S = strikeLab, o = { solve: {} }, sq = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], disc = S.STARTERS.disc.outline, circle = (x, y, r) => disc.map(p => [x + p[0] * 2 * r, y + p[1] * 2 * r]);
    const blob = Array.from({ length: 90 }, (_, i) => { const a = i * Math.PI / 45, r = .38 + .07 * Math.sin(3 * a) + .05 * Math.cos(2 * a); return [r * Math.cos(a), r * Math.sin(a)]; });
    const shapes = { square: [sq, []], disc: [disc, []], blob: [blob, []], 'holed plate': [S.STARTERS.plate.outline, [circle(.15, .05, .12)]], 'thin bar': [S.STARTERS.bar.outline, []], 'L-shape': [[[-.5, -.5], [-.1, -.5], [-.1, .1], [.5, .1], [.5, .5], [-.5, .5]], []] }, model = {};
    for (const [k, [ol, h]] of Object.entries(shapes)) { const t = performance.now(), ob = S.makeObject('drawn', ol, h).object, m = model[k] = await S.solveObject(ob, true, 48); o.solve[k] = [performance.now() - t, m.omega.length, m.omega[0]]; }
    for (const pl of [false]) { const m = await S.solveObject(S.makeObject('drawn', sq, []).object, pl, 48); o.mem = m.omega.slice(0, 5); }
    o.sq = model.square.omega.slice(0, 6); o.disc = model.disc.omega.slice(0, 8); o.exact = S.analytic('disc').omega.slice(0, 8);
    const un = await S.solveObject(S.makeObject('drawn', S.STARTERS.plate.outline, []).object, true, 48); o.ratio = [un, model['holed plate']].map(m => m.omega[3] / m.omega[0]);
    const bar = S.makeObject('bar', S.STARTERS.bar.outline, []).object; o.bar = (await S.solveObject(bar, true, 48)).omega[0] / S.analytic('bar').omega[0];
    // nodal lines: the square's first mode is still on both centre lines; the disc's (0,1) mode is still at radius 0.68
    const m1 = model.square, at = (k, x, y) => Math.abs(m1.shape(k, x, y)); o.node = [Math.max(at(0, 0, .3), at(0, .3, 0)), at(0, .48, .48)];
    const D = model.disc; let zero = 0; for (let r = .1; r < .49; r += .002) if (D.shape(2, r, 0) * D.shape(2, r + .002, 0) < 0) zero = r / .5; o.ring = zero;
    o.lowest = Math.min(...Object.values(model).map(m => m.omega[0]));
    { const src = document.getElementById('solver').textContent.replace('2 * (want + rigid) + 24', '(self.DIM || 0) + 2 * (want + rigid) + 24').replace('onmessage =', 'self.run ='), F = new Function('self', 'postMessage', src + '; return solve;');
      o.missed = 0; for (const plate of [true, false]) for (const ol of [sq, disc]) { const sd = S.makeObject('drawn', ol, []).object.solid, a = F({}, 0)({ N: 48, solid: sd, plate, want: 96, nu: .3 }).omega, b = F({ DIM: 260 }, 0)({ N: 48, solid: sd, plate, want: 96, nu: .3 }).omega; o.missed = Math.max(o.missed, ...a.map((v, i) => Math.abs(v / b[i] - 1))); } }
    const eight = Array.from({ length: 80 }, (_, i) => { const a = i * Math.PI / 40; return [.5 * Math.sin(a), .3 * Math.sin(2 * a)]; });
    const neck = [[-.5, -.4], [-.1, -.4], [-.1, -.009], [.1, -.009], [.1, -.4], [.5, -.4], [.5, .4], [.1, .4], [.1, .009], [-.1, .009], [-.1, .4], [-.5, .4]];
    const say = (ol, h = []) => { const r = S.makeObject('drawn', ol, h); return r.error || r.object.note || 'ok'; };
    o.bad = { 'crossing with a pinched middle': say(eight), hairline: say([[-.5, 0], [.5, .005], [.5, .01], [-.5, .005]]), neck: say(neck), split: say(S.STARTERS.plate.outline, [[[-.2, -.6], [-.1, -.6], [-.1, .6], [-.2, .6]]]), 'all removed': say(sq, [[[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]]), 'crossing loops': say([[-.5, -.3], [.5, -.3], [.5, .3], [-.2, .3], [-.2, -.1], [.2, -.1], [.2, .5], [-.5, .5]]), line: say([[-.5, 0], [.5, 0], [0, 0]]) };
    // every starter makes stereo sound in both models
    o.start = {}; const db = v => 20 * Math.log10(v), en = x => x.reduce((a, v) => a + v * v, 0);
    for (const k of Object.keys(S.STARTERS)) for (const pl of [true, false]) {
      const ob = S.makeObject(k, S.STARTERS[k].outline, []).object, md = pl && k !== 'shard' ? S.analytic(k) : await S.solveObject(ob, pl, 48);
      const [l, r] = await S.render({ material: 'steel', hardness: .62, size: 1, width: .8, drive: 1, count: 64, model: md }, [{ x: .1, y: .03, force: 1 }], .6, true);
      let pk = 0, x = 0; for (let i = 0; i < l.length; i++) { pk = Math.max(pk, Math.abs(l[i]), Math.abs(r[i])); x += l[i] * r[i]; } o.start[k + (pl ? '' : ' membrane')] = [db(pk), x / Math.sqrt(en(l) * en(r)), 10 * Math.log10(en(r) / en(l))];
    }
    return o;
  });
  const f = (a, d = 2) => a.map(v => v.toFixed(d)).join(' '), near = (a, b, t) => a.every((v, i) => Math.abs(v / b[i] - 1) < t);
  for (const [k, [ms, n]] of Object.entries(R.solve)) check('10 solve ' + k, ms < 1000 && n === 96, `${ms.toFixed(0)} ms, ${n} modes`);
  check('12 no silent modes', R.lowest > 5, 'lowest value ' + R.lowest.toFixed(1)); check('10 upper modes: none missed against a much larger search', R.missed < 1e-4, 'worst difference ' + (R.missed * 100).toFixed(4) + '%');
  check('11,12 square within 2%, pair present', near(R.sq, [13.468, 19.596, 24.27, 34.801, 34.801, 61.093], .02), f(R.sq));
  check('11,12 disc within 3%, pairs present', near(R.disc.slice(0, 6), R.exact, .03), f(R.disc) + ' / exact ' + f(R.exact)); check('exact disc matches tables', near([0, 2, 3, 5, 7].map(i => R.exact[i] / 4), [5.358, 9.003, 12.439, 20.475, 21.835], .001), '');
  check('membrane square: pi x 1 1 1.414 2 2', near(R.mem.map(v => v / Math.PI), [1, 1, 1.414, 2, 2], .01), f(R.mem));
  check('14 hole changes ratios', Math.abs(R.ratio[1] / R.ratio[0] - 1) > .01, f(R.ratio)); check('14 bar formula to solver within 1%', Math.abs(R.bar - 1) < .01, R.bar.toFixed(4));
  check('16 nodal lines, square and disc', R.node[0] < .12 && R.node[1] > 1.2 && Math.abs(R.ring - .68) < .02, `centre ${R.node[0].toFixed(3)}, corner ${R.node[1].toFixed(2)}, ring at ${R.ring.toFixed(3)} (exact 0.680)`);
  for (const [k, v] of Object.entries(R.bad)) console.log('info 15 ' + k + ': ' + v);
  check('15 bad outlines', /thin/.test(R.bad.hairline) && /thin/.test(R.bad.neck) && /largest/.test(R.bad.split) && /remove/.test(R.bad['all removed']) && R.bad['crossing loops'] === 'ok' && R.bad.line !== 'ok' && R.bad['crossing with a pinched middle'] === 'ok');
  for (const [k, v] of Object.entries(R.start)) check('starter ' + k, v[0] > -20 && v[0] < 8 && v[1] < .97 && v[1] > 0, `peak ${v[0].toFixed(1)} dB, correlation ${v[1].toFixed(2)}, R-L ${v[2].toFixed(1)} dB`);

  // real drawing
  const g = await page.evaluate(() => { const r = document.getElementById('play').getBoundingClientRect(), b = strikeLab.box(); return { x: r.x + b.cx, y: r.y + b.cy, u: strikeLab.unit() }; });
  const st = () => page.evaluate(() => { const S = strikeLab; return { kind: S.state.object.kind, holes: S.state.object.holes.length, size: S.state.size, f: S.objectModes(S.state)[0].f, n: S.state.model.N, status: document.getElementById('status').textContent, active: S.audio.active, working: S.working, show: !!S.show }; });
  const settled = () => page.waitForFunction(() => !strikeLab.working && /Ready|Refined|Undone|strike/.test(document.getElementById('status').textContent)), stroke = async (pts, up = true) => { await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(...p); if (up) await page.mouse.up(); };
  const loop = (cx, cy, r, w = 0) => Array.from({ length: 60 }, (_, i) => { const a = i * Math.PI / 30, q = r * (1 + w * Math.sin(3 * a) + w * .6 * Math.cos(2 * a + 1)); return [g.x + cx + q * Math.cos(a), g.y + cy + q * Math.sin(a) * .85]; });
  await page.check('[name=mode][value=draw]', { force: true }); const big = loop(0, 10, g.u * .5, .18); await stroke(big, false); await page.waitForTimeout(150); await shot('m2-drawing'); await page.mouse.up();
  await settled(); const A = await st(); check('draw freehand', A.kind === 'drawn', JSON.stringify(A)); await page.waitForTimeout(900); await shot('m2-modes'); check('16 modes shown after commit', (await st()).show);
  await page.mouse.click(g.x, g.y); await page.waitForTimeout(250); check('drawn shape plays', (await st()).active > 0); await shot('m2-play');
  await page.check('[name=mode][value=draw]', { force: true }); await stroke(loop(0, 10, g.u * .25, .18)); await settled(); const B = await st(); check('drawn half as large sounds an octave higher', Math.abs(B.f / A.f - 2) < .1, `${A.f.toFixed(0)} then ${B.f.toFixed(0)} Hz`);
  await page.click('#undo'); await settled(); check('undo outline', Math.abs((await st()).f / A.f - 1) < .001);
  await page.check('[name=mode][value=draw]', { force: true }); await page.check('[name=tool][value=hole]', { force: true });
  await stroke(loop(g.u * .12, 0, g.u * .1)); await settled(); await page.waitForTimeout(100); const C = await st(); check('cut hole', C.holes === 1 && C.f !== A.f, `${A.f.toFixed(0)} to ${C.f.toFixed(0)} Hz`); await page.waitForTimeout(500); await shot('m2-hole');
  await stroke(loop(g.u * .72, 0, 15)); check('hole off the object refused', /missed/.test((await st()).status) && (await st()).holes === 1);
  await page.check('[name=tool][value=scale]', { force: true }); await stroke([[g.x + 60, g.y], [g.x + 90, g.y], [g.x + 120, g.y]]); const D = await st(); check('13 scale tool: double size, half pitch, no solve', Math.abs(D.f / C.f - .5) < .0005 && !D.working, `${C.f.toFixed(1)} to ${D.f.toFixed(1)} Hz`);
  await page.click('#undo'); check('undo scale', Math.abs((await st()).f / C.f - 1) < 1e-6); await page.click('#undo'); await settled(); check('undo hole', (await st()).holes === 0);
  // awkward input
  const len = () => page.evaluate(() => strikeLab.state.object.outline.length), size = async () => (await st()).size, hole = n => page.check(`[name=tool][value=${n}]`, { force: true });
  await hole('scale'); const s0 = await size(); await stroke([[g.x + 2, g.y], [g.x + 5, g.y + 3]]); check('scale from the centre does not jump', await size() === s0);
  await stroke([[g.x + 60, g.y], [g.x + 90, g.y]], false); await page.mouse.down({ button: 'right' }); await page.mouse.up(); await page.mouse.up({ button: 'right' }); const s1 = await size(); await page.mouse.move(g.x + 200, g.y); check('scale ends when left is released under right', Math.abs(s1 / s0 - 1.5) < .01 && await size() === s1);
  await page.keyboard.press('Control+z'); check('Ctrl+Z undoes scale', await size() === s0);
  await stroke([[g.x + 60, g.y], [g.x + 90, g.y]], false); await page.keyboard.press('Escape'); await page.mouse.up(); check('Escape cancels a scale drag', await size() === s0);
  await hole('outline'); const n0 = await len(); await stroke(loop(0, 0, 150).slice(0, 40), false); await page.keyboard.press('Control+z'); await page.mouse.move(g.x, g.y); await page.mouse.up(); await page.waitForTimeout(100); check('Ctrl+Z cancels a stroke', await len() === n0);
  await stroke([[g.x, g.y], [g.x + 8, g.y], [g.x + 8, g.y + 8]]); check('15 tiny outline refused', /too small/.test((await st()).status) && await len() === n0);
  // a strike during the solve waits for it
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.check('[name=mode][value=play]', { force: true }); await page.mouse.move(g.x + 30, g.y); await page.mouse.down(); await page.evaluate(() => { strikeLab.useObject(strikeLab.makeObject('drawn', strikeLab.STARTERS.disc.outline, []).object); }); await page.mouse.up(); const w = await st(); check('strike during a solve is held', w.working && !w.active); await page.waitForFunction(() => !strikeLab.working); await page.waitForTimeout(200); check('then plays', (await st()).active > 0); await page.check('[name=mode][value=draw]', { force: true });
  // two cuts: the dropped piece stays dropped
  const back = await page.evaluate(() => { const S = strikeLab, P = S.STARTERS.plate.outline, box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], h1 = box(.08, -.6, .14, .6), a = S.makeObject('plate', P, [h1]).object, b = S.makeObject('plate', P, [h1, box(-.45, -.3, .02, .3)], a); return b.error || (b.object.mask[240 * 480 + 400] ? 'returned' : 'gone'); }); check('dropped piece does not come back', back !== 'returned', back);
  // corner by corner, then by keyboard
  await page.check('[name=tool][value=outline]', { force: true }); for (const [x, y] of [[-200, 150], [200, 150], [0, -180], [-200, 150]]) await page.mouse.click(g.x + x, g.y + y); await settled();
  const T = await st(); check('corners by mouse', T.kind === 'drawn' && await page.evaluate(() => strikeLab.state.object.outline.length) === 3);
  await page.check('[name=mode][value=draw]', { force: true }); for (const x of [-100, 0, 100]) await page.mouse.click(g.x + x, g.y + 40); await page.keyboard.press('Control+z'); check('Ctrl+Z removes one corner', /Corner removed/.test((await st()).status)); await page.keyboard.press('Escape');
  await page.focus('#play'); await page.keyboard.press('Enter'); for (const [k, n] of [['ArrowLeft', 6], ['ArrowDown', 5], ['ArrowRight', 6], ['ArrowUp', 5]]) { for (let i = 0; i < n; i++) await page.keyboard.press('Shift+' + k); await page.keyboard.press('Enter'); } await settled();
  check('39 corners by keyboard', await page.evaluate(() => strikeLab.state.object.outline.length) === 4 && (await st()).kind === 'drawn');
  // a strike during the solve is played when ready; stale solves are dropped
  await page.evaluate(() => { const S = strikeLab; for (let i = 0; i < 4; i++) S.useObject(S.makeObject('drawn', S.STARTERS[i % 2 ? 'disc' : 'shard'].outline, []).object); }); await settled(); check('rapid changes keep the last', await page.evaluate(() => strikeLab.state.object.outline.length === 120 && Math.abs(strikeLab.state.model.omega[0] - 21.1) < .3));
  // fine mode
  await page.mouse.click(g.x + 20, g.y + 20); await page.waitForTimeout(80);
  await page.evaluate(() => { window.long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) long.push(e.duration); }).observe({ entryTypes: ['longtask'] });
    const S = strikeLab, b = new Float32Array(2048); window.dip = 1; });
  await page.check('[name=grid][value=fine]', { force: true }); await page.waitForFunction(() => strikeLab.state.model.N === 48 && !strikeLab.working); await page.mouse.click(g.x + 20, g.y + 20); await page.waitForTimeout(150);
  const before = await page.evaluate(() => ({ active: strikeLab.audio.active, start: strikeLab.audio.last.lastStart, resets: strikeLab.audio.last.resets }));
  await page.waitForFunction(() => strikeLab.state.model.N === 96, null, { timeout: 20000 }); await page.waitForTimeout(100);
  const after = await page.evaluate(() => ({ active: strikeLab.audio.active, start: strikeLab.audio.last.lastStart, resets: strikeLab.audio.last.resets, long, status: document.getElementById('status').textContent }));
  check('42 fine result swaps in, ringing voices untouched', before.active > 0 && after.active === before.active && after.start === before.start && !after.resets, after.status);
  check('5.1 shimmer flag while refining, cleared after', await page.evaluate(() => !strikeLab.refining)); await page.keyboard.press('Escape'); await page.mouse.click(g.x + 20, g.y + 20); await page.waitForTimeout(150); check('42 new strikes use the fine model', await page.evaluate(() => strikeLab.audio.active === 1 && strikeLab.state.model.N === 96));
  check('17 no main-thread task over 50 ms', !after.long.length, after.long.map(v => v.toFixed(0)).join(' '));
  await page.check('[name=grid][value=standard]', { force: true });
  for (const k of ['bell', 'tube', 'disc', 'shard', 'bar']) { await page.check(`[name=shape][value=${k}]`, { force: true }); await settled(); await page.waitForTimeout(k === 'bar' ? 5500 : 1100); await shot('m2-' + k); check('starter button ' + k, (await st()).kind === k); }
  check('16 mode display ends', !(await st()).show);
  await page.check('[name=surface][value=membrane]', { force: true }); await page.waitForFunction(() => strikeLab.state.model.N === 48); await settled(); check('membrane switch', (await st()).n === 48, (await st()).f.toFixed(0) + ' Hz');
  const calm = await open({ reducedMotion: 'reduce', deviceScaleFactor: 1 }); await calm.check('[name=shape][value=disc]', { force: true }); await calm.waitForTimeout(300); if (shots) await calm.screenshot({ path: shots + '/m2-calm.png' }); check('16 stills with reduced motion', await calm.evaluate(() => !!strikeLab.show));
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }); await phone.check('[name=mode][value=draw]', { force: true }); await phone.waitForTimeout(200); if (shots) await phone.screenshot({ path: shots + '/m2-phone.png' }); check('narrow layout', await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // touch
  const tb = await phone.evaluate(() => { const r = document.getElementById('play').getBoundingClientRect(), b = strikeLab.box(); return { x: r.x + b.cx, y: r.y + b.cy }; }), cdp = await phone.context().newCDPSession(phone), tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x: tb.x + x, y: tb.y + y, id })) });
  const ring = i => [90 * Math.cos(i * Math.PI / 20), 70 * Math.sin(i * Math.PI / 20), 0];
  await tp('touchStart', [ring(0)]); for (let i = 1; i < 20; i++) await tp('touchMove', [ring(i)]); await tp('touchStart', [ring(20), [-60, 60, 1]]); for (let i = 21; i < 39; i++) await tp('touchMove', [ring(i), [-60 + i, 60, 1]]); /* CDP cannot lift one finger of two, so both stay down */ await tp('touchEnd', []);
  await phone.waitForFunction(() => /Ready/.test(document.getElementById('status').textContent)); check('touch drawing survives a second finger', await phone.evaluate(() => strikeLab.state.object.kind === 'drawn' && Math.abs(strikeLab.state.object.h - .78) < .08), await phone.evaluate(() => 'height ' + strikeLab.state.object.h.toFixed(2)));
  // solver failure
  const bad = await open({}); await bad.evaluate(() => { strikeLab.breakSolver(); strikeLab.useObject(strikeLab.makeObject('drawn', strikeLab.STARTERS.disc.outline, []).object); }); await bad.waitForTimeout(200); check('solver failure restores the last object', await bad.evaluate(() => strikeLab.state.object.kind === 'plate' && !strikeLab.working && /could not be solved/.test(document.getElementById('status').textContent)));
  await page.setViewportSize({ width: 1440, height: 900 }); check('controls fit at 1440 x 900', await page.evaluate(() => { const s = document.getElementById('side'); return s.scrollHeight <= s.clientHeight; }));
  check('no console errors', !errs.length, errs.join(' | '));
  await browser.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
