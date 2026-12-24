// Acceptance tests for milestone M6, drones. Run: node tests/m6.cjs [screenshot folder]. PART=sound or PART=play runs one half.
const { chromium } = require('playwright'), path = require('path'), shots = process.argv[2], part = process.env.PART || 'all';
let fails = 0; const check = (id, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${info}`); };
const url = 'file://' + path.resolve(__dirname, '../index.html'), errs = [], f = (a, d = 1) => a.map(v => v.toFixed(d)).join(' ');
async function open(browser, o) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true, ...o }), p = await c.newPage();
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(300); return p;
}
async function sound(browser) {
  const page = await open(browser), R = await page.evaluate(async () => {
    const S = strikeLab, SR = 48000, o = {}, mk = (k, material, more) => { const m = S.analytic(k); m.rev = k; return { ...S.state, mute: null, shape: k, material, model: m, object: S.makeObject(k, S.STARTERS[k].outline, []).object, ...more }; };
    const P = a => Array.from({ length: 6 }, (_, i) => a[i] ? { x: a[i][0], y: a[i][1] } : null), dB = v => 10 * Math.log10(v + 1e-30), en = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return s / (b - a); };
    const peak = x => x.reduce((m, v) => Math.max(m, Number.isFinite(v) ? Math.abs(v) : 1e9), 0);
    const amp = (x, hz, a, n = 24000) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), q = 2 * Math.PI * hz * i / SR; re += w * x[a + i] * Math.cos(q); im -= w * x[a + i] * Math.sin(q); } return 20 * Math.log10(4 * Math.hypot(re, im) / n + 1e-9); };
    const disc = mk('disc', 'steel'), A = [-.42, 0], B = [0, 0], run = (st, pts, gain, mix, secs, more = [], seed = 1) => { const e = S.feedEvent(st, P(pts), gain, mix, seed); return S.renderEvents(st, [e, ...more.map(m => typeof m === 'function' ? m(e) : m)], secs, true); };
    const track = ([l, r], hz, a, b) => { const t = []; for (let i = a; i < b; i++) t.push(Math.max(amp(l, hz, i * 24000), amp(r, hz, i * 24000))); return t; }, swing = t => Math.max(...t) - Math.min(...t);
    const [ha, hb] = S.feedPoints(disc, S.objectModes(disc), P([A, B])).map(q => q && q.f); o.hz = [ha, hb];
    const one = await run(disc, [A], .5, .5, 12), apart = await run(disc, [A, B], .5, 0, 24), joined = await run(disc, [A, B], .5, 1, 24);
    o.one = track(one, ha, 6, 23); let c = 0; for (let i = 96000; i < 480000; i++) c += one[0][i] * one[1][i]; o.corr = c / Math.sqrt(en(one[0], 96000, 480000) * en(one[1], 96000, 480000)) / 384000;
    o.apart = [ha, hb].map(h => swing(track(apart, h, 8, 47))); o.joined = [ha, hb].map(h => swing(track(joined, h, 8, 47))); o.quiet = []; for (let i = 2; i < 24; i++) o.quiet.push(dB(en(joined[0], i * SR, i * SR + SR) + en(joined[1], i * SR, i * SR + SR)));
    const rel = await run(disc, [A, B], .5, .5, 8, [e => ({ type: 'release', id: e.id, at: 144000 })]); o.after = [dB(en(rel[0], 120000, 144000)), dB(en(rel[0], 336000, 384000))];
    const cut = await run(disc, [A, B], .5, 0, 9, [e => ({ ...S.feedEvent(disc, P([A]), .5, 0, 1), type: 'points', id: e.id, at: 144000 })]); o.cut = [track(cut, hb, 5, 6)[0], track(cut, hb, 17, 18)[0], track(cut, ha, 17, 18)[0]];
    const again = await run(disc, [A, B], .5, 1, 4); o.same = again[0].reduce((m, v, i) => Math.max(m, Math.abs(v - joined[0][i])), 0);
    const hush = await run(disc, [A, B], .5, .5, 6, [{ ...S.dampEvent(disc, ...A), at: 144000 }]); o.hush = [dB(en(hush[0], 120000, 144000)), dB(en(hush[0], 240000, 288000))];
    const J = [S.feedEvent(disc, P([A, B]), .5, .5, 1)]; for (let i = 1; i < 300; i++) J.push({ ...S.feedEvent(disc, P([[-.42 + i * .0028, .1 * Math.sin(i / 20)], B]), .5, .5, 1), type: 'points', id: J[0].id, at: i * 480 }); const drag = await S.renderEvents(disc, J, 3, true), d2 = x => { let m = 0; for (let i = 4000; i < x.length - 1; i++) m = Math.max(m, Math.abs(x[i + 1] - 2 * x[i] + x[i - 1])); return m; }; o.drag = [d2(drag[0]), d2(apart[0]), peak(drag[0])];
    { const Q = P([[-.45, .3], [.3, -.3], [0, 0]]), pl = mk('plate', 'steel'), ms = S.objectModes(pl), a = S.feedPoints(pl, ms, Q); Q.forEach((p, i) => { if (p) p.m = ms[a[i].k].k; }); Q[0] = null; const c = S.feedPoints(pl, ms, Q); o.stick = [a[1].k, c[1].k, a[2].k, c[2].k]; }
    { const mu = { type: 'mute', at: 0, model: S.idOf(disc), vec: new Float64Array(96) }, q = await run(disc, [A, B], .5, .5, 3, [mu]); o.muted = dB(en(q[0], 96000, 144000)); }
    o.empty = S.feedPoints(disc, [], P([A])).every(q => q === null);
    const six = [[-.45, .3], [.3, -.3], [0, 0], [.42, .1], [-.2, -.2], [.1, .3]]; o.wild = []; for (const m of Object.keys(S.MATERIALS)) { const w = await run(mk('plate', m), six, 1, 1, 6); o.wild.push([m, Math.max(peak(w[0]), peak(w[1])), dB(en(w[0], 192000, 288000))]); }
    { const st = mk('plate', 'steel', { count: 96 }), t = performance.now(); await run(st, six, 1, 1, 5); o.cpu = (performance.now() - t) / 5000; }
    { const T = { st: disc, log: [{ type: 'feed', at: 0, gid: 1, seed: 1, st: disc, pts: P([A, B]), gain: .5, mix: .6 }, { type: 'release', at: 96000, gid: 1 }] }, a = await S.renderTake(T), v = S.vary(T.log, 1, 1, .5), w = await S.renderTake(T, v); o.take = [a.peak, w.peak, Math.abs(v[0].pts[0].x - A[0])]; }
    return o;
  });
  check('60 each point drives its own mode', Math.abs(R.hz[0] - R.hz[1]) > 50, f(R.hz) + ' Hz');
  check('60 one point holds a steady drone', Math.max(...R.one) - Math.min(...R.one) < 8 && Math.min(...R.one) > -30, `${f([Math.min(...R.one), Math.max(...R.one)])} dB`);
  check('61 points interact', Math.max(...R.joined) > 15 && Math.max(...R.apart) < 8, `swing ${f(R.joined)} dB joined, ${f(R.apart)} dB at 0%`);
  check('61 the drone never dies out', Math.min(...R.quiet) > Math.max(...R.quiet) - 20, `${f([Math.min(...R.quiet), Math.max(...R.quiet)])} dB`);
  check('62 stopping lets it ring away', R.after[1] < R.after[0] - 10, f(R.after) + ' dB'); check('62 removing one point leaves the other', R.cut[1] < R.cut[0] - 15 && R.cut[2] > -30, f(R.cut) + ' dB');
  check('62 a damping finger quiets it', R.hush[1] < R.hush[0] - 6, f(R.hush) + ' dB'); check('62 moving a point does not click', R.drag[0] < R.drag[1] * 3 && R.drag[2] < 2, f(R.drag, 4));
  check('62 removing the first point keeps the others on pitch', R.stick[0] === R.stick[1] && R.stick[2] === R.stick[3], R.stick.join(' ')); check('62 muting everything is silent', R.muted < -80, R.muted.toFixed(0) + ' dB'); check('62 an object with no modes is harmless', R.empty);
  check('63 six points at full on every material', R.wild.every(w => w[1] < 3 && w[2] > -60), R.wild.map(w => `${w[0]} ${w[1].toFixed(2)} ${w[2].toFixed(0)}dB`).join(', '));
  check('63 cost', R.cpu < 0.35, (R.cpu * 100).toFixed(0) + '% of real time'); check('64 same notes, same sound', R.same === 0, R.same); check('64 takes and variations', R.take[0] > .01 && R.take[1] > .01 && R.take[2] > 0, f(R.take, 3)); check('65 stereo with no room', R.corr < .95 && R.corr > 0, R.corr.toFixed(2));
}
async function play(browser) {
  const p = await open(browser), get = () => p.evaluate(() => ({ n: strikeLab.feed.pts.filter(Boolean).length, on: strikeLab.feed.on, gid: strikeLab.feed.gid, pts: strikeLab.feed.pts, st: document.getElementById('status').textContent, bar: !document.getElementById('feedbar').hidden }));
  const r = await p.locator('#play').boundingBox(), at = (x, y) => [r.x + r.width / 2 + x * r.width, r.y + r.height / 2 + y * r.height], pick = v => p.click(`#acts label:has(input[value=${v}])`), level = () => p.evaluate(async () => { const m = () => Math.max(...strikeLab.audio.levels); await new Promise(q => setTimeout(q, 300)); return m(); });
  check('66 drone controls hidden until needed', !(await get()).bar); await pick('feed'); check('66 drone controls shown', (await get()).bar); await p.waitForTimeout(300); // the object settles below the taller bar
  await p.mouse.click(...at(-.15, .02)); await p.mouse.click(...at(.05, .1)); await p.waitForTimeout(1200); let g = await get(); check('66 clicks place points and start', g.n === 2 && g.on && g.gid > 0 && /drives/.test(g.st), g.st); check('66 it sounds', await level() > .003);
  const x0 = g.pts[0].x; await p.mouse.move(...at(-.15, .02)); await p.mouse.down(); await p.mouse.move(...at(-.05, -.02), { steps: 8 }); await p.mouse.up(); g = await get(); check('66 drag moves a point', g.n === 2 && Math.abs(g.pts[0].x - x0) > .05, `${x0.toFixed(2)} to ${g.pts[0].x.toFixed(2)}`);
  await p.mouse.click(...at(.05, .1)); g = await get(); check('66 click removes a point', g.n === 1);
  await p.focus('#play'); await p.keyboard.press('ArrowRight'); const cur = await get(); await p.keyboard.press('Enter'); g = await get(); check('66 keyboard places or removes', g.n !== cur.n, `${cur.n} to ${g.n}`);
  if (g.n < cur.n) { await p.keyboard.press('Enter'); } const before = JSON.stringify((await get()).pts); await p.keyboard.press('Shift+ArrowDown'); check('66 keyboard moves a point', JSON.stringify((await get()).pts) !== before);
  await p.click('#feedclear'); g = await get(); check('66 clear', g.n === 0 && !g.gid);
  for (let i = 0; i < 7; i++) await p.mouse.click(...at(-.18 + (i % 4) * .12, i < 4 ? -.05 : .12)); g = await get(); check('66 six at most', g.n === 6 && /all 6/.test(g.st), g.st);
  await p.focus('#play'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); g = await get(); check('66 Escape stops the sound, keeps the points', g.n === 6 && !g.on && !g.gid && await level() < .003);
  await p.click('#feedon'); await pick('strike'); await p.mouse.click(...at(0, .05)); await p.waitForTimeout(200); g = await get(); check('66 other tools play over it', g.gid > 0 && g.n === 6 && g.bar);
  const gid = g.gid; await p.click('label:has(input[name=material][value=brass])'); await p.waitForTimeout(600); g = await get(); check('66 a new material carries on', g.gid > gid); await p.click('label:has(input[name=shape][value=disc])'); await p.waitForTimeout(600); g = await get(); check('66 a new shape keeps points that still fit', g.gid > gid && g.n > 0 && g.n <= 6, g.n + ' left');
  await p.click('#rec'); await p.waitForFunction(() => strikeLab.rec.mode === 'on', null, { timeout: 5000 }); await p.waitForTimeout(1200); await p.click('#rec'); await p.waitForFunction(() => strikeLab.rec.mode === 'idle' && strikeLab.lane, null, { timeout: 60000 });
  const t = await p.evaluate(() => ({ peak: strikeLab.lane.peak, types: strikeLab.take.log.map(n => n.type) })); g = await get(); check('64 a running drone is recorded', t.peak > .01 && t.types[0] === 'feed' && t.types.includes('release') && !g.gid, t.types.join(' ') + ' ' + t.peak.toFixed(3));
  await p.check('[name=mode][value=draw]', { force: true }); g = await get(); check('66 hidden while drawing', !g.bar && !g.gid); await p.check('[name=mode][value=play]', { force: true });
  await p.focus('#feedgain'); await p.keyboard.press('ArrowRight'); check('66 sliders reach the drone', await p.evaluate(() => strikeLab.feed.gain) === .41);
  const n = (await get()).n; await p.check('[name=panel][value=vary]', { force: true }); await p.fill('#prename', 'Drone test'); await p.click('#presave'); await p.click('#feedclear'); await p.locator('#presets button').first().click(); await p.waitForTimeout(400); g = await get(); check('66 presets keep points, silently', g.n === n && !g.gid, `${g.n} of ${n}`);
  await p.click('#feedclear'); await pick('feed'); await p.waitForTimeout(300); await p.evaluate(() => { strikeLab.feed.pts[0] = { x: 0, y: .42 }; }); await p.fill('#prename', 'Disc edge'); await p.click('#presave'); await p.click('label:has(input[name=shape][value=tube])'); await p.waitForTimeout(500); const gone = (await get()).n;
  await p.locator('#presets li', { hasText: 'Disc edge' }).locator('button').first().click(); await p.waitForTimeout(500); g = await get(); check('66 presets keep points from another shape', gone === 0 && g.n === 1 && Math.abs(g.pts[0].y - .42) < 1e-6, `${gone}, ${g.n}`);
  await p.check('[name=panel][value=sound]', { force: true }); await p.click('#feedon'); await p.waitForTimeout(300); const g0 = (await get()).gid; await p.click('label:has(input[name=material][value=oak])'); await p.mouse.click(...at(0, 0)); await p.waitForTimeout(400); g = await get(); check('66 quick edits keep the new material', g.gid > g0 && g.n === 2, `${g0} to ${g.gid}, ${g.n} points`);
  if (shots) { await pick('feed'); await p.click('#feedon'); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(shots, 'm6.png') }); }
  const w = await open(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await w.tap('#acts label:has(input[value=feed])'); const q = await w.locator('#play').boundingBox(); await w.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await w.waitForTimeout(500);
  const m = await w.evaluate(() => ({ n: strikeLab.feed.pts.filter(Boolean).length, over: document.documentElement.scrollWidth - innerWidth })); check('66 phone: tap places, nothing runs off', m.n === 1 && m.over <= 0, JSON.stringify(m));
}
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  if (part !== 'play') await sound(browser); if (part !== 'sound') await play(browser);
  check('no errors', !errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
})();
