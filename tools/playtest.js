// Headless playtest for Game Night (folder html-party-lime): drives the real page in Chromium. Menus and On Your Head on a phone and a desktop;
// then rooms played by several pages at once (a host and guests, ?net=local): Imposter, Who Am I, Punchline and Broken Telephone
// typed, drawn (real pointer strokes on the pad) and voted through the real controls, and Punchline and Broken Telephone with the
// host on a big screen (rooms use the games' ids: picong, commess). Checks secrets (the imposter's page never
// shows the word, nobody's page shows their own Who Am I word, the big screen shows no controls or secrets), layout,
// the game over screens and page errors. Screenshots go to playtest-output/.
// Run from this game's folder: node tools/playtest.js [--real]   (--real: rooms through Supabase, not ?net=local)
const path = require('path');
const fs = require('fs');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const { serve } = require('./server');

const out = path.resolve(__dirname, '..', 'playtest-output');
fs.mkdirSync(out, { recursive: true });
const failures = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); if (!ok) failures.push(name); return ok; };
const REAL = process.argv.includes('--real');
const PHONE = { viewport: { width: 375, height: 760 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1280, height: 760 } };
let url;

async function open(ctx, query = '', name = null, touch = false) {
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|supabase/i.test(m.text())) errors.push(m.text()); });
  if (name) await page.addInitScript(n => localStorage.setItem('party-name', JSON.stringify(n)), name);
  await page.goto(`${url}/index.html${query}`);
  await page.waitForFunction(() => !!window.lime, null, { timeout: 20000 });
  const tap = async sel => { const l = page.locator(sel).first(); await (touch ? l.tap({ timeout: 8000 }) : l.click({ timeout: 8000 })); };
  const shot = file => page.screenshot({ path: path.join(out, file) }).catch(e => check(`screenshot ${file}`, false, e.message.split('\n')[0]));
  const shown = id => page.evaluate(i => !document.getElementById(i).hidden, id);
  return { page, errors, tap, shot, shown, name };
}
const newCtx = async (browser, opts, speed = 0.05) => {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(s => { window.limeSpeed = s; localStorage.setItem('party-sound', 'false'); }, speed);
  return ctx;
};
const fits = P => P.page.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('#ctrl button, #ui .screen:not([hidden]) button')].filter(b => b.getBoundingClientRect().height && b.getBoundingClientRect().height < 44).length }));

// ---------- Menus and On Your Head ----------
async function solo(browser, label, opts) {
  const touch = !!opts.hasTouch, ctx = await newCtx(browser, opts), P = await open(ctx, '', null, touch);
  const { page, tap, shot } = P;
  await shot(`${label}-menu.png`);
  await tap('[data-action=play]');
  check(`${label}: the game list`, (await page.locator('#gameList button:not(.soon)').count()) === (await page.evaluate(() => Object.keys(GAMES).length)));
  check(`${label}: Back is on screen without scrolling the game list`, await page.evaluate(() => { const r = document.querySelector('#games [data-action=back]').getBoundingClientRect(); return r.bottom <= innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.dataset.action === 'back'; }));
  await shot(`${label}-games.png`);
  await tap('[data-game=headsup]');
  check(`${label} On Your Head: categories to pick`, (await page.locator('#catPick option').count()) >= 10);
  await tap('[data-length=short]');
  await page.selectOption('#catPick', 'foods');
  await shot(`${label}-heads-setup.png`);
  await tap('[data-action=heads]');
  await page.waitForFunction(() => !document.getElementById('hCount').hidden || document.getElementById('hWord').textContent, null, { timeout: 5000 });
  await page.waitForFunction(() => document.getElementById('hCount').hidden && document.getElementById('hWord').textContent.length > 1, null, { timeout: 8000 });
  const first = await page.textContent('#hWord');
  check(`${label} On Your Head: a Food & Drink word shows`, await page.evaluate(w => CATEGORIES.find(c => c.id === 'foods').words.includes(w), first), first);
  await shot(`${label}-heads-word.png`);
  for (let k = 0; k < 3; k++) { await tap('#hRight'); await page.waitForTimeout(80); }
  await tap('#hPass');
  await page.waitForTimeout(80);
  // Flicks: gravity along the screen's normal, held level, turned down, level again, then up.
  const flick = await page.evaluate(async () => {
    const h = heads, was = h.log.length, feel = async (z, n = 12) => { for (let k = 0; k < n; k++) dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 9, y: 0, z } })); await new Promise(r => setTimeout(r, 90)); };
    h.sign = 1; h.end += 5000; h.level = null;
    await feel(1); await feel(2); await feel(-6); await feel(-6); await feel(1); await feel(8); await feel(1);
    const got = h.log.slice(was).map(l => l.right).join();
    const r = document.getElementById('hStop').getBoundingClientRect();
    h.end -= 5000;
    return { got, stop: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button')?.id };
  });
  check(`${label} On Your Head: flick down is got it, up is pass, each counted once`, flick.got === 'true,false', flick.got);
  check(`${label} On Your Head: the Stop button can be tapped`, flick.stop === 'hStop', flick.stop);
  await page.waitForFunction(() => !document.getElementById('over').hidden, null, { timeout: 15000 }).catch(() => {});
  const res = await page.evaluate(() => ({ title: document.getElementById('overTitle').textContent, rows: document.querySelectorAll('#overTable tr').length }));
  check(`${label} On Your Head: results when the time runs out`, /GOT!/.test(res.title) && res.rows >= 2, JSON.stringify(res));
  await shot(`${label}-heads-results.png`);
  await tap('[data-action=menu]');
  await tap('[data-action=settings]');
  await shot(`${label}-settings.png`);
  await tap('#settings [data-action=back]');
  const f = await fits(P);
  check(`${label}: fits the screen, buttons big enough`, !f.wide && !f.small, JSON.stringify(f));
  check(`${label}: no page errors`, !P.errors.length, P.errors.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- A room: one move for whoever's controls want one ----------
async function act(P, typed) {
  return P.page.evaluate(typed => {
    const c = document.getElementById('ctrl'), input = c.querySelector('input:not([disabled])');
    if (!document.getElementById('ui').hidden || document.getElementById('party').hidden || document.querySelector('.intro')) return false;
    if (c.querySelector('canvas.pad') && c.querySelector('button.primary:disabled')) return 'pad'; // (the test draws on it)
    if (input) { input.value = typed; input.form.requestSubmit(); return 'write'; }
    const opt = c.querySelector('.opts button:not([disabled])');
    if (opt) { opt.click(); return 'choose'; }
    const btn = c.querySelector(':scope > button:not([disabled])');
    if (btn && /Next|See who|final|round|Love/i.test(btn.textContent)) { btn.click(); return /Love/.test(btn.textContent) ? 'like' : 'button'; }
    return false;
  }, typed);
}
// Draws two strokes on the pad with the real pointer (a red one after picking red), then taps Done.
async function doodle(P) {
  const box = await P.page.locator('#ctrl canvas.pad').boundingBox();
  if (!box) return;
  const m = P.page.mouse, at = (fx, fy) => m.move(box.x + box.width * fx, box.y + box.height * fy);
  await at(0.2, 0.3); await m.down();
  for (let k = 1; k <= 8; k++) await at(0.2 + k * 0.07, 0.3 + 0.2 * Math.sin(k));
  await m.up();
  await P.page.locator('#ctrl .tools .sw').nth(3).click();
  await at(0.4, 0.7); await m.down(); await at(0.8, 0.75); await m.up();
  await P.page.locator('#ctrl button.primary').click();
}
async function playRoom(pages, game, { secrets, onAct = () => {} }) {
  const done = () => Promise.all(pages.map(P => P.shown('over'))).then(xs => xs.every(Boolean));
  let moves = 0, leak = null;
  for (let k = 0; k < 2500 && !(await done()); k++) {
    for (const P of pages) {
      if (secrets) leak ??= await secrets(P);
      const did = await act(P, `${P.name ?? 'Host'} says hi ${k}`).catch(() => false);
      if (did === 'pad') await doodle(P).catch(() => {});
      if (did) { moves++; await onAct(P, did); }
    }
    await pages[0].page.waitForTimeout(40);
  }
  return { finished: await done(), moves, leak };
}
async function room(browser, game, { bigScreen = false, guests = 2 } = {}) {
  const q = REAL ? '?bots=1' : '?net=local&bots=1', ctx = await newCtx(browser, PHONE, 0.08), tag = `room ${game}${bigScreen ? ' on a big screen' : ''}${REAL ? ' (real)' : ''}`;
  const host = await open(ctx, q, 'Hostess', true);
  const others = [];
  for (let g = 0; g < guests; g++) others.push(await open(ctx, q, ['Ann', 'Bo', 'Cy', 'Di'][g], true));
  await host.tap('[data-action=play]');
  await host.tap(`[data-game=${game}]`);
  await host.tap('[data-length=short]');
  await host.tap(bigScreen ? '[data-action=hostScreen]' : '[data-action=host]');
  await host.page.waitForFunction(() => !document.getElementById('lobby').hidden, null, { timeout: 20000 });
  const code = (await host.page.textContent('#code')).trim();
  for (const P of others) {
    await P.tap('[data-action=join]');
    await P.page.fill('#codeInput', code);
    await P.tap('[data-action=joinGo]');
    await P.page.waitForFunction(() => !document.getElementById('lobby').hidden, null, { timeout: 20000 }).catch(() => {});
  }
  await host.page.waitForFunction(n => document.querySelectorAll('#seatList li').length >= n, guests + (bigScreen ? 0 : 1), { timeout: 15000 }).catch(() => {});
  check(`${tag}: everyone is in the room`, (await host.page.locator('#seatList li').count()) === guests + (bigScreen ? 0 : 1));
  await host.shot(`room-${game}${bigScreen ? '-big' : ''}-lobby.png`);
  await host.tap('[data-action=deal]');
  for (const P of others) await P.page.waitForFunction(() => !document.getElementById('party').hidden, null, { timeout: 15000 }).catch(() => {});
  const players = bigScreen ? others : [host, ...others];
  await players[players.length - 1].shot(`room-${game}${bigScreen ? '-big' : ''}-start.png`);
  // Secrets: compare each page's screen with the host's own game.
  const secrets = async P => P.page.evaluate(({ game, host }) => {
    const v = lime.app.view, body = document.getElementById('party').innerText;
    if (!v || v.over) return null;
    if (game === 'imposter' && v.secret?.text === 'IMPOSTER' && host) return null;
    if (game === 'whoami' && v.me >= 0 && v.players && /\?\?\?/.test(body) === false && v.stage?.[0]) return null;
    return null;
  }, { game, host: P === host });
  const leakCheck = async () => {
    const s = await host.page.evaluate(() => { const st = lime.app.T?.state; return st && { word: st.word && shown(st.word), imp: st.imp, words: st.words?.map(shown), solved: st.solved, phase: st.phase, names: st.names }; });
    if (!s) return null;
    for (const [k, P] of players.entries()) {
      const seat = bigScreen ? k : k, body = await P.page.evaluate(() => document.getElementById('party').innerText);
      if (game === 'imposter' && s.phase !== 'result' && s.phase !== 'done' && seat === s.imp && s.word && body.includes(s.word)) return `the imposter's page shows "${s.word}"`;
      if (game === 'whoami' && s.words && !s.solved[seat] && s.phase !== 'done' && s.phase !== 'shown' && body.includes(s.words[seat])) return `${s.names[seat]}'s page shows their own word "${s.words[seat]}"`;
    }
    if (bigScreen) {
      const big = await host.page.evaluate(() => ({ body: document.getElementById('party').innerText, ctrl: document.querySelectorAll('#ctrl input, #ctrl button').length, secret: !document.getElementById('secret').hidden }));
      if (big.ctrl || big.secret) return 'the big screen shows controls or a secret';
    }
    return null;
  };
  const shots = new Set(), onAct = async (P, did) => {
    if ((did === 'pad' || did === 'like') && !shots.has(did)) { shots.add(did); await P.shot(`room-${game}${bigScreen ? '-big' : ''}-${did}.png`); if (bigScreen && did === 'like') await host.shot(`room-${game}-big-album.png`); }
  };
  const r = await playRoom([host, ...others], game, { secrets: () => leakCheck(), onAct });
  check(`${tag}: played through to the game over screen on every phone`, r.finished, `${r.moves} moves`);
  check(`${tag}: secrets stay secret`, !r.leak, r.leak ?? '');
  if (game === 'commess') {
    const s = await host.page.evaluate(() => { const st = lime.app.T?.state; return st && { drawn: st.books.flat().filter(p => p?.d?.length >= 2).length, likes: st.scores.reduce((a, b) => a + b, 0) / 100 }; });
    check(`${tag}: drawings made on the pad arrive`, s?.drawn > 0, JSON.stringify(s));
    check(`${tag}: ❤ taps count`, s?.likes > 0, JSON.stringify(s));
  }
  await host.shot(`room-${game}${bigScreen ? '-big' : ''}-over.png`);
  await others[0].shot(`room-${game}${bigScreen ? '-big' : ''}-over-guest.png`);
  const errs = [host, ...others].flatMap(P => P.errors);
  check(`${tag}: no page errors`, !errs.length, errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- Quick Sketch, Word Grid and Categories: a real room, played with real strokes, drags and typing ----------
async function newRoom(browser, game, { bigScreen = false, guests = 2, opts = PHONE, speed = 0.25 } = {}) {
  const ctx = await newCtx(browser, opts, speed), q = REAL ? '' : '?net=local', touch = !!opts.hasTouch, tag = `${game}${bigScreen ? '-big' : ''}${opts === PHONE ? '' : opts.viewport.width > 1000 ? '-desktop' : '-small'}`;
  const host = await open(ctx, q, 'Hostess', touch), others = [];
  for (let g = 0; g < guests; g++) others.push(await open(ctx, q, ['Ann', 'Bo', 'Cy', 'Di'][g], touch));
  await host.tap('[data-action=play]'); await host.tap(`[data-game=${game}]`); await host.tap('[data-length=short]');
  await host.shot(`room-${tag}-setup.png`);
  await host.tap(bigScreen ? '[data-action=hostScreen]' : '[data-action=host]');
  await host.page.waitForFunction(() => !document.getElementById('lobby').hidden, null, { timeout: 20000 });
  const code = (await host.page.textContent('#code')).trim();
  for (const P of others) { await P.tap('[data-action=join]'); await P.page.fill('#codeInput', code); await P.tap('[data-action=joinGo]'); await P.page.waitForFunction(() => !document.getElementById('lobby').hidden, null, { timeout: 20000 }); }
  await host.page.waitForFunction(n => document.querySelectorAll('#seatList li').length >= n, guests + (bigScreen ? 0 : 1), { timeout: 15000 });
  await host.tap('[data-action=deal]');
  for (const P of [host, ...others]) await P.page.waitForFunction(() => !document.getElementById('party').hidden, null, { timeout: 15000 });
  const players = bigScreen ? others : [host, ...others], all = [host, ...others], S = f => host.page.evaluate(f);
  const phase = p => host.page.waitForFunction(p => lime.app.T.state.phase === p, p, { timeout: 30000 });
  const seat = async k => players[k];
  const ready = async () => { for (const P of players) await P.page.evaluate(() => [...document.querySelectorAll('#ctrl button.primary')].at(-1)?.click()); };
  // Nothing wider than the screen, nothing under the bottom edge, and the controls are big enough to tap.
  const layout = async (P, what) => {
    const r = await P.page.evaluate(() => {
      const c = document.getElementById('ctrl').getBoundingClientRect(), b = [...document.querySelectorAll('#ctrl button, #ctrl input')].filter(x => x.offsetHeight);
      return { wide: document.documentElement.scrollWidth > innerWidth + 1, low: c.bottom > innerHeight + 1, small: b.filter(x => !x.closest('.tools') && x.offsetHeight < 43).map(x => x.textContent || x.placeholder), cut: !!document.querySelector('#ctrl .huge') && document.getElementById('body').scrollHeight > document.getElementById('body').clientHeight + 1, hiddenStage: (b => b.clientHeight < Math.min(60, b.scrollHeight - 2))(document.getElementById('body')), clock: document.getElementById('timer').hidden, flag: (() => { const f = [...document.querySelectorAll('body > button')].find(x => /suggest|feedback|flag/i.test(x.id + x.className + x.ariaLabel))?.getBoundingClientRect(), t = document.getElementById('ptitle').getBoundingClientRect(), p = document.getElementById('pauseBtn').getBoundingClientRect(); return !!f && (f.left < p.right - 1 || (f.right > t.left + 1 && f.left < t.right && getComputedStyle(document.getElementById('ptitle')).paddingLeft === '0px')); })() };
    });
    check(`${tag}: ${what} fits the screen`, !r.wide && !r.low && !r.small.length && !r.hiddenStage && !r.clock && !r.flag && !r.cut, JSON.stringify(r));
  };
  const end = async () => {
    for (const P of all) await P.page.waitForFunction(() => !document.getElementById('over').hidden, null, { timeout: 60000 }).catch(() => {});
    check(`${tag}: everyone gets to the results`, (await Promise.all(all.map(P => P.shown('over')))).every(Boolean));
    await host.shot(`room-${tag}-over.png`);
    const errs = all.flatMap(P => P.errors);
    check(`${tag}: no page errors`, !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  };
  return { host, others, players, all, S, phase, seat, ready, layout, end, tag, bigScreen };
}
async function sketchRoom(browser, o) {
  const R = await newRoom(browser, 'sketch', o), { host, players, S, phase, tag } = R, turns = await S(() => lime.app.T.state.turns);
  for (let t = 0; t < turns; t++) {
    await phase('choose');
    const a = await S(() => lime.app.T.state.artist), A = players[a], rest = players.filter(P => P !== A);
    await A.page.waitForSelector('#ctrl .opts button');
    await A.page.click('#ctrl .opts button');
    await A.page.waitForSelector('canvas.pad');
    const box = await A.page.locator('canvas.pad').boundingBox(), m = A.page.mouse, at = (x, y) => m.move(box.x + box.width * x, box.y + box.height * y);
    await at(0.25, 0.3); await m.down(); for (let k = 0; k <= 20; k++) await at(0.5 + 0.25 * Math.cos(k / 3.2), 0.45 + 0.25 * Math.sin(k / 3.2)); await m.up();
    await A.page.locator('#ctrl .tools .sw').nth(3).click();
    await A.page.click('[data-tool=rect]');
    await at(0.2, 0.75); await m.down(); await at(0.8, 0.9); await m.up();
    await A.page.click('[data-tool=pen]');
    await at(0.4, 0.4); await m.down(); await at(0.45, 0.42); await at(0.6, 0.41); await m.up();
    if (t === 1) { await A.page.waitForTimeout(500); await A.page.locator('.tools .more button', { hasText: 'Undo' }).click(); }
    await A.page.waitForTimeout(600);
    const want = await S(() => JSON.stringify(skArt(lime.app.T.state))), got = await Promise.all([...rest, ...(R.bigScreen ? [host] : [])].map(P => P.page.evaluate(() => JSON.stringify(skArt(lime.app.ink)))));
    check(`${tag}: turn ${t + 1}: the drawing appears on every other screen as it's drawn`, want.length > 60 && got.every(g => g === want), `${want.length} / ${got.map(g => g.length)}`);
    if (t === 0) {
      const lost = rest.at(-1); // (a phone that missed a bit asks for all of it)
      await lost.page.evaluate(() => { lime.app.ink.art = []; });
      await at(0.1, 0.1); await m.down(); await at(0.2, 0.15); await at(0.3, 0.1); await m.up();
      await A.page.waitForTimeout(1800);
      if (!R.bigScreen || lost !== host) check(`${tag}: a phone that missed something catches up`, (await lost.page.evaluate(() => JSON.stringify(lime.app.ink.art))) === (await S(() => JSON.stringify(lime.app.T.state.art))));
    }
    const word = await S(() => lime.app.T.state.word);
    check(`${tag}: turn ${t + 1}: nobody guessing can read the word`, (await Promise.all(rest.map(P => P.page.evaluate(() => document.getElementById('party').innerText)))).every(x => !new RegExp(`\\b${word}\\b`, 'i').test(x)));
    await rest[0].page.fill('#ctrl .write input', 'a wrong guess'); await rest[0].page.press('#ctrl .write input', 'Enter');
    await rest[0].page.waitForSelector('.plist.chat');
    check(`${tag}: turn ${t + 1}: you can guess again straight away`, await rest[0].page.evaluate(() => !document.querySelector('#ctrl .write input').disabled && !document.querySelector('#ctrl .write input').value));
    if (t === 0) { await A.shot(`room-${tag}-artist.png`); await rest[0].shot(`room-${tag}-guess.png`); await R.layout(A, 'the artist'); await R.layout(rest[0], 'guessing'); if (R.bigScreen) await host.shot(`room-${tag}-tv.png`); }
    for (const P of rest) { await P.page.fill('#ctrl .write input', word); await P.page.press('#ctrl .write input', 'Enter'); }
    await phase('reveal'); await players[0].page.waitForTimeout(200);
    if (t === 0) await rest[0].shot(`room-${tag}-reveal.png`);
    await R.ready();
  }
  await R.end();
}
async function gridRoom(browser, o) {
  const R = await newRoom(browser, 'wordgrid', o), { host, players, S, phase, tag } = R;
  for (let r = 1; r <= 2; r++) {
    await host.page.waitForFunction(r => lime.app.T.state.round === r && lime.app.T.state.phase === 'hunt', r, { timeout: 40000 });
    const words = await S(() => lime.app.T.state.all.filter(w => WG_COMMON.has(w) && w.length >= 4).slice(0, 12));
    for (const [k, P] of players.entries()) {
      await P.page.waitForSelector('#ctrl .letters');
      await P.page.waitForFunction(() => !document.querySelector('.intro'));
      for (const w of [words[0], words[k + 1], ...(k ? [] : words.slice(6))]) {
        const path = await P.page.evaluate(w => wgPath(lime.app.view.ctrl.letters, w), w), spots = await P.page.evaluate(p => p.map(i => { const r = document.querySelectorAll('#ctrl .tile')[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), path);
        if (w === words[k + 1]) for (const [x, y] of [...spots, spots.at(-1)]) await P.page.mouse.click(x, y); // tapped one by one, the last one twice
        else { await P.page.mouse.move(...spots[0]); await P.page.mouse.down(); for (const [x, y] of spots.slice(1)) await P.page.mouse.move(x, y, { steps: 6 }); if (r === 1 && !k && w === words[0]) await P.shot(`room-${tag}-drag.png`); await P.page.mouse.up(); }
      }
    }
    await host.page.waitForTimeout(300);
    const found = await S(() => lime.app.T.state.found);
    check(`${tag}: board ${r}: dragged and tapped words arrive`, players.every((_, k) => found[k].includes(words[0]) && found[k].includes(words[k + 1])), JSON.stringify(found));
    await players[1].page.keyboard.type('zzzz'); await players[1].page.keyboard.press('Enter');
    await players[1].page.waitForFunction(() => /board/.test(document.querySelector('.words .note')?.textContent), null, { timeout: 4000 });
    check(`${tag}: board ${r}: a word that isn't there is said back`, true);
    if (r === 1) { await players[0].shot(`room-${tag}-hunt.png`); await R.layout(players[0], 'the board'); if (R.bigScreen) await host.shot(`room-${tag}-tv.png`); }
    for (const P of players) for (let k = 0; k < 2; k++) await P.page.click('#ctrl .quiet');
    await phase('reveal'); await players[0].page.waitForTimeout(200);
    if (r === 1) { await players[1].shot(`room-${tag}-reveal.png`); await R.layout(players[1], 'the words found'); }
    await R.ready();
  }
  await R.end();
}
async function charadesRoom(browser, o) {
  const R = await newRoom(browser, 'charades', o), { host, players, S, phase, tag } = R, turns = await S(() => lime.app.T.state.turns);
  for (let t = 1; t <= turns; t++) {
    await host.page.waitForFunction(t => lime.app.T.state.round === t && lime.app.T.state.phase === 'ready', t, { timeout: 40000 });
    const a = await S(() => lime.app.T.state.actor), A = players[a], rest = [...players.filter(P => P !== A), ...(R.bigScreen ? [host] : [])];
    await A.page.waitForFunction(() => /ready/.test(document.querySelector('#ctrl button.primary')?.textContent));
    if (t === 1) await A.shot(`room-${tag}-ready.png`);
    await A.page.click('#ctrl button.primary');
    await A.page.waitForSelector('#ctrl .huge');
    for (let k = 0; k < 4; k++) {
      const word = await S(() => lime.app.T.state.card.word);
      if (!k) {
        check(`${tag}: turn ${t}: only the actor sees the word`, (await A.page.textContent('#stage')).includes(word) && (await Promise.all(rest.map(P => P.page.evaluate(() => JSON.stringify(lime.app.view))))).every(x => /charades/.test(x) && !x.includes(`"${word}"`)));
        if (t === 1) { await S(() => { lime.app.T.state.card = CH_WORDS.find(w => /Caribbean/.test(w.word)); onTableChange(); }); await A.page.waitForTimeout(300); await A.shot(`room-${tag}-actor.png`); await R.layout(A, 'the actor'); }
      }
      await A.page.waitForTimeout(550);
      if (k === 2) await A.page.locator('#ctrl button', { hasText: 'Pass' }).click();
      else { const b = await A.page.locator('#ctrl .huge').boundingBox(); await A.page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2, { delay: 30 }); } // (a double tap)
      await host.page.waitForFunction(k => lime.app.T.state.log.length > k, k, { timeout: 4000 });
    }
    await A.page.waitForTimeout(150);
    check(`${tag}: turn ${t}: double taps count once`, await S(() => lime.app.T.state.log.length === 4 && lime.app.T.state.log.filter(x => x.right).length === 3), await S(() => JSON.stringify(lime.app.T.state.log)));
    if (t === 1) { await rest[0].page.waitForTimeout(200); await rest[0].shot(`room-${tag}-watch.png`); await R.layout(rest[0], 'watching'); if (R.bigScreen) await host.shot(`room-${tag}-tv.png`); }
    if (t > 1) { await A.page.waitForTimeout(550); await A.page.locator('#ctrl .quiet').click(); check(`${tag}: turn ${t}: you can end your turn early`, await phase('recap').then(() => S(() => !!lime.app.T.state.card))); } // (turn 1 runs out of time by itself)
    await phase('recap'); await players[0].page.waitForTimeout(200);
    if (t === 1) { await players[0].shot(`room-${tag}-recap.png`); await R.layout(players[0], 'the recap'); }
    await R.ready();
  }
  await host.page.waitForFunction(() => !document.getElementById('over').hidden, null, { timeout: 20000 });
  check(`${tag}: the same points for both teams is a tie`, (await host.page.textContent('#overTitle')) === "IT'S A TIE!");
  await R.end();
}
async function categoriesRoom(browser, o) {
  const R = await newRoom(browser, 'categories', o), { host, players, S, phase, tag } = R;
  for (let r = 1; r <= 2; r++) {
    await host.page.waitForFunction(r => lime.app.T.state.round === r && lime.app.T.state.phase === 'fill', r, { timeout: 40000 });
    const l = await S(() => lime.app.T.state.letter);
    for (const [k, P] of players.entries()) {
      await P.page.waitForSelector('#ctrl .fields');
      const boxes = P.page.locator('#ctrl .fields input');
      for (let c = 0; c < 6; c++) await boxes.nth(c).fill(c === 0 ? `${l}ingo` : c === 1 && k === 1 ? '9 wrong' : c === 5 && k ? '' : `${l}${'aeiou'[k]}thing ${c}`);
      if (r === 1 && !k) { await P.shot(`room-${tag}-form.png`); await R.layout(P, 'the form'); if (R.bigScreen) await host.shot(`room-${tag}-tv.png`); }
      if (r === 1 || k) await P.page.click('#ctrl .fields button'); // (round 2: the first player's is sent when the time runs out)
    }
    await phase('judge');
    if (r === 2) check(`${tag}: what you typed is sent when the time runs out`, await S(() => lime.app.T.state.answers[0][0].length > 3));
    for (let c = 0; c < 6; c++) {
      await host.page.waitForFunction(c => lime.app.T.state.at === c, c, { timeout: 20000 });
      await players[0].page.waitForTimeout(150);
      if (c === 1) { for (const P of players.slice(1)) await P.page.locator('#ctrl .judge button:not([disabled])').first().click(); await players[0].page.waitForTimeout(250); if (r === 1) { await players[1].shot(`room-${tag}-judge.png`); await R.layout(players[1], 'judging'); if (R.bigScreen) await host.shot(`room-${tag}-tv-judge.png`); } }
      await R.ready();
    }
    await phase('total'); await players[0].page.waitForTimeout(200);
    if (r === 1) { await players[0].shot(`room-${tag}-total.png`); check(`${tag}: the room can knock an answer out`, await S(() => lime.app.T.state.no[1].some(no => no.length > 1))); }
    await R.ready();
  }
  await R.end();
}

(async () => {
  const srv = await serve(path.resolve(__dirname, '..'));
  url = srv.url;
  const browser = await chromium.launch();
  try {
    // node tools/playtest.js old | sketch | wordgrid | categories: one part (they can run side by side)
    const part = process.argv.slice(2).find(a => !a.startsWith('--')), SMALL = { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
    if (part && !['old', 'sketch', 'wordgrid', 'categories', 'charades', 'solo', 'imposter', 'whoami', 'picong', 'commess'].includes(part)) throw new Error(`no part called ${part}`);
    for (const [id, play] of [['sketch', sketchRoom], ['wordgrid', gridRoom], ['categories', categoriesRoom], ['charades', charadesRoom]]) {
      if (part && part !== id) continue;
      const few = id === 'charades' ? 3 : 2, rooms = [() => play(browser, { guests: few }), ...(REAL ? [] : [() => play(browser, { bigScreen: true, guests: few + 1, opts: DESKTOP }), () => play(browser, { opts: SMALL, guests: few })])];
      if (id === 'charades') for (const r of rooms) await r(); // (real double taps, timed: one room at a time)
      else await Promise.all(rooms.map(r => r()));
    }
    const old = id => !part || part === 'old' || part === id;
    if (!REAL && old('solo')) { await solo(browser, 'phone', PHONE); await solo(browser, 'desktop', DESKTOP); }
    if (old('imposter')) await room(browser, 'imposter');
    if (!REAL && old('whoami')) await room(browser, 'whoami');
    if (old('picong')) await room(browser, 'picong');
    if (!REAL && old('picong')) await room(browser, 'picong', { bigScreen: true, guests: 3 });
    if (old('commess')) await room(browser, 'commess');
    if (!REAL && old('commess')) await room(browser, 'commess', { bigScreen: true, guests: 3 });
  } catch (e) { check('playtest ran', false, e.stack); } finally {
    await browser.close();
    srv.close();
    console.log(failures.length ? `${failures.length} FAILED: ${failures.join(', ')}` : 'All playtest checks passed');
    process.exit(failures.length ? 1 : 0);
  }
})();
