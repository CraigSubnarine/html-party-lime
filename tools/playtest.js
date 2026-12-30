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
  check(`${label}: menu links back to CS-TCG, on screen`, await page.locator("#main a[href=\"https://cs-tcg.com/\"]").evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await tap('[data-action=play]');
  check(`${label}: the game list`, (await page.locator('#gameList button:not(.soon)').count()) === 8);
  await shot(`${label}-games.png`);
  await tap('[data-game=headsup]');
  check(`${label} On Your Head: categories to pick`, (await page.locator('#catList button').count()) >= 10);
  await tap('[data-length=short]');
  await tap('#catList [data-cat="foods"]');
  await shot(`${label}-heads-setup.png`);
  await tap('[data-action=heads]');
  await page.waitForFunction(() => !document.getElementById('hCount').hidden || document.getElementById('hWord').textContent, null, { timeout: 5000 });
  await page.waitForFunction(() => document.getElementById('hCount').hidden && document.getElementById('hWord').textContent.length > 1, null, { timeout: 8000 });
  const first = await page.textContent('#hWord');
  check(`${label} On Your Head: a Food & Drink word shows`, await page.evaluate(w => CATEGORIES.find(c => c.id === 'foods').words.includes(w), first), first);
  await shot(`${label}-heads-word.png`);
  for (let k = 0; k < 3; k++) { await tap('#hRight'); await page.waitForTimeout(80); }
  await tap('#hPass');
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
    if (!document.getElementById('ui').hidden || document.getElementById('party').hidden) return false;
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
  for (let g = 0; g < guests; g++) others.push(await open(ctx, q, ['Ann', 'Bo', 'Cy'][g], true));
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

(async () => {
  const srv = await serve(path.resolve(__dirname, '..'));
  url = srv.url;
  const browser = await chromium.launch();
  try {
    if (!REAL) { await solo(browser, 'phone', PHONE); await solo(browser, 'desktop', DESKTOP); }
    await room(browser, 'imposter');
    if (!REAL) await room(browser, 'whoami');
    await room(browser, 'picong');
    if (!REAL) await room(browser, 'picong', { bigScreen: true, guests: 3 });
    await room(browser, 'commess');
    if (!REAL) await room(browser, 'commess', { bigScreen: true, guests: 3 });
  } catch (e) { check('playtest ran', false, e.stack); }
  await browser.close();
  srv.close();
  console.log(failures.length ? `${failures.length} FAILED: ${failures.join(', ')}` : 'All playtest checks passed');
  process.exit(failures.length ? 1 : 0);
})();
