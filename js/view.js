// Game Night: draws a room game's view (js/table.js): the title and countdown, your secret (your word, or that you're
// the imposter), the stage everyone sees, your controls and the players. The big screen gets the same stage, large,
// with nothing private. What players typed arrives already filtered by the host and goes in with textContent only.
const REACTIONS = ['👍', '😂', '😮', '😡', '🔥', '👏', 'What?!', 'Haha!', 'Nice one!', 'Oh no!', 'No way!', 'Good game'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const initials = name => String(name).trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const hue = name => [...String(name)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
let timerEnd = 0, timerTotal = 0, lastTick = 0;

function render(v) {
  const prev = app.view, fresh = !prev || prev.gid !== v.gid;
  app.view = v;
  if (fresh) { app.fxSeen = Math.max(0, ...v.fx.map(e => e.id)); app.ctrlKey = null; }
  $('ptitle').textContent = v.title ?? '';
  $('roomTag').hidden = !app.code || v.me >= 0; // (on phones the code is with the players, behind your score)
  $('roomTag').textContent = app.code ?? '';
  $('reactBtn').hidden = v.me < 0;
  // The countdown: kept from when it started, so it doesn't jump with every update.
  if (!v.timer) { timerEnd = 0; $('timer').hidden = true; }
  else if (fresh || v.step !== prev?.step || !timerEnd) { timerEnd = Date.now() + v.timer.left; timerTotal = v.timer.total; $('timer').hidden = false; }
  $('party').classList.toggle('board-game', (v.stage ?? []).some(b => b.k === 'grid')); // (25 words need the room)
  $('party').classList.toggle('drawing', v.ctrl?.kind === 'draw');
  drawSecret(v);
  drawStage(v);
  drawCtrl(v);
  fitScreen(); // (a box that was removed with the keyboard up sends no event)
  drawScore(v, prev);
  drawCrew(v, prev);
  const carded = !!v.intro && `${v.gid}.${v.intro.key}` !== app.introKey && !v.over, wait = carded ? playIntro(v.intro) : 0;
  if (carded) app.introKey = `${v.gid}.${v.intro.key}`;
  if (fresh || v.step !== prev.step) enter(wait);
  const alone = v.players.filter(p => p.waiting).length === 1;
  $('party').classList.toggle('mine', !!v.mine && !v.results);
  if (v.mine && !prev?.mine && !v.results) { navigator.vibrate?.(80); if (alone && !carded && !fresh && app.crew?.size === 1) callout({ text: 'Your turn!' }); }
  playFx(v);
  if (v.mine && !prev?.mine && !fresh) sfx.turn();
  if (v.over && app.overShown !== v.gid) { app.overShown = v.gid; setTimeout(() => showOver(v), 900 * testSpeed); }
}
(function tickTimer() {
  if (timerEnd) {
    const left = Math.max(0, timerEnd - Date.now()), frac = timerTotal ? left / timerTotal : 0;
    $('timer').querySelector('i').style.transform = `scaleX(${frac})`;
    $('timer').classList.toggle('low', left < 5000);
    $('timer').lastChild.textContent = `${Math.ceil(left / 1000)}s`;
    const s = Math.ceil(left / 1000);
    if (left > 0 && left < 5000 && s !== lastTick && app.view?.mine) { lastTick = s; sfx.tick(); }
    if (left < 1500 && app.autoSend) { const f = app.autoSend; app.autoSend = null; f(); }
  }
  requestAnimationFrame(tickTimer);
})();

// The keyboard: keep the game screen to what can be seen, and clear the extras while someone is typing.
function fitScreen() {
  const vv = window.visualViewport, el = $('party');
  el.style.setProperty('--vh', `${Math.round(vv?.height ?? innerHeight)}px`);
  el.style.top = `${Math.max(0, vv?.offsetTop ?? 0)}px`;
  el.classList.toggle('typing', !!document.activeElement?.matches('#ctrl input:not([type=color])') && matchMedia('(pointer: coarse)').matches);
}
for (const ev of ['resize', 'scroll']) window.visualViewport?.addEventListener(ev, fitScreen);
for (const ev of ['focusin', 'focusout']) document.addEventListener(ev, () => setTimeout(fitScreen));
addEventListener('resize', fitScreen);
fitScreen();
// Your score in the bar. Tap it for everyone's (drawSheet).
function drawScore(v, prev) {
  const el = $('scoreBtn'), now = v.players[v.me]?.score, was = prev && prev.gid === v.gid ? prev.players[v.me]?.score : null;
  el.hidden = v.me < 0;
  el.querySelector('b').textContent = String(now ?? 0);
  if (!$('sheet').hidden) drawSheet(v);
  if (was == null || !(now > was) || calm()) return;
  const up = text('span', 'gainup', `+${now - was}`);
  el.append(up);
  up.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 20px', offset: 0.2 }, { opacity: 1, translate: '0 22px', offset: 0.8 }, { opacity: 0, translate: '0 14px' }], { duration: 1800 }).onfinish = () => up.remove();
  el.animate([{ scale: 1 }, { scale: 1.18, offset: 0.3 }, { scale: 1 }], { duration: 500 });
}
const avatar = p => { const av = text('span', 'av', initials(p.name)); av.style.setProperty('--h', hue(p.name)); return av; };
function drawSheet(v) {
  const order = v.players.map((_, k) => k).sort((a, b) => (v.players[b].score ?? 0) - (v.players[a].score ?? 0)), ul = document.createElement('ul');
  for (const k of order) {
    const p = v.players[k], li = text('li', [k === v.me && 'you', p.away && 'away'].filter(Boolean).join(' '));
    li.append(avatar(p), text('span', 'nm', k === v.me ? 'You' : p.name), text('span', 'tg', p.away ? 'Away' : p.tag), text('b', '', String(p.score ?? '')));
    ul.append(li);
  }
  $('sheet').replaceChildren(ul, ...(app.code ? [text('p', 'hint', `Room ${app.code}`)] : []));
}
// Who we're waiting for: faces that tick off as people finish. Only when several people act at once, and only for those
// with nothing to do (and the big screen); one person's turn is already in the heading.
function drawCrew(v, prev) {
  const box = $('crew'), step = `${v.gid}.${v.step}`;
  if (app.crewStep !== step) { app.crewStep = step; app.crew = new Set(); }
  v.players.forEach((p, k) => { if (p.waiting) app.crew.add(k); });
  const left = v.players.map((_, k) => k).filter(k => v.players[k].waiting), idle = v.me < 0 || !v.mine, busy = (v.stage ?? []).some(b => ['grid', 'tally', 'versus'].includes(b.k) || b.live != null || b.chat);
  box.replaceChildren();
  box.hidden = !!v.over || !idle || !left.length || app.crew.size < 2 || (v.results ? v.me < 0 : busy);
  if (box.hidden) return;
  if (v.results) { box.append(text('p', '', left.length > 2 ? `Waiting for ${left.length} players` : `Waiting for ${left.map(k => v.players[k].name).join(' and ')}`)); return; }
  const row = text('div', 'faces');
  for (const k of [...app.crew].sort((a, b) => a - b)) {
    const p = v.players[k], d = text('div', p.waiting ? 'face waiting' : 'face done');
    d.dataset.seat = k;
    d.append(avatar(p), text('span', 'nm', k === v.me ? 'You' : p.name));
    row.append(d);
    if (!p.waiting && prev?.step === v.step && prev.players[k]?.waiting && !calm()) d.animate([{ scale: 0.7 }, { scale: 1.2, offset: 0.5 }, { scale: 1 }], { duration: 380 });
  }
  box.append(row);
}
// ---------- Between rounds: a title card wipes over the screen; for Categories a reel of letters spins and lands ----------
const cardTime = ms => ms * Math.min(1, testSpeed * 4);
function playIntro(it) {
  document.querySelector('.intro')?.remove();
  if (calm()) return 0;
  const el = text('div', `intro ${it.tone ?? ''}`), hold = cardTime(it.letter ? 2700 : it.quick ? 850 : 1350), out = cardTime(320);
  el.setAttribute('role', 'status');
  if (it.text) el.append(text('b', '', it.text));
  if (it.letter) {
    const reel = text('div', 'reel'), strip = text('div', 'strip'), abc = 'ABCDEFGHIJKLMNOPRSTW', n = 22;
    for (let k = 0; k < n; k++) strip.append(text('span', '', abc[(k * 7 + it.letter.charCodeAt(0)) % abc.length]));
    strip.append(text('span', 'hit', it.letter));
    strip.setAttribute('aria-hidden', 'true');
    reel.append(strip);
    el.append(reel);
    const spin = cardTime(1900);
    strip.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${(-100 * n) / (n + 1)}%)` }], { duration: spin, easing: 'cubic-bezier(.15,.6,.2,1)', fill: 'forwards' });
    for (let k = 0; k < 12; k++) setTimeout(() => el.isConnected && sfx.tick(), spin * (k / 12) ** 2);
    setTimeout(() => { if (!el.isConnected) return; reel.classList.add('landed'); sfx.right(); navigator.vibrate?.(60); }, spin);
  } else sfx.whoosh();
  if (it.sub) el.append(text('p', '', it.sub));
  $('party').append(el);
  [...el.children].forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(40px) scale(.7)' }, { opacity: 1, transform: 'translateY(-4px) scale(1.05)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: cardTime(380), delay: cardTime(k * 90), fill: 'backwards', easing: 'ease-out' }));
  const gone = el.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: out, delay: hold, easing: 'ease-in' });
  gone.onfinish = () => el.remove();
  return hold;
}
// What's new on the screen slides in, a row at a time.
function enter(wait) {
  if (calm()) return;
  const rows = [...document.querySelectorAll('#secret:not([hidden]), #stage > :not(.plist, .scores, .grid), #stage .plist li, #stage .scores li, #stage .grid .cell, #ctrl > *, #ctrl .opts > *, #ctrl .letters > *')];
  rows.forEach((el, k) => el.animate([{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: cardTime(260), delay: wait + cardTime(Math.min(k * 35, 600)), fill: 'backwards', easing: 'ease-out' }));
}
function drawSecret(v) {
  const el = $('secret');
  el.hidden = !v.secret;
  if (!v.secret) return;
  el.className = `secret${v.secret.bad ? ' bad' : ''}`;
  el.replaceChildren(text('small', '', v.secret.label), text('b', '', v.secret.text), ...(v.secret.sub ? [text('span', '', v.secret.sub)] : []));
}
const who = (v, seat) => (seat == null || !v.players[seat] ? '' : seat === v.me ? 'You' : v.players[seat].name);
function drawStage(v) {
  const box = $('stage');
  box.replaceChildren();
  for (const b of v.stage ?? []) {
    if (b.k === 'prompt') { const d = text('div', `prompt${b.small ? ' small' : ''}`); d.append(text('h2', '', b.text)); if (b.sub) d.append(text('p', '', b.sub)); box.append(d); }
    else if (b.k === 'big') { const d = text('div', 'bigword'); d.append(text('b', '', b.text)); if (b.sub) d.append(text('p', '', b.sub)); box.append(d); }
    else if (b.k === 'list') {
      const d = text('div', `plist${b.items.length > (b.standings && app.bigScreen ? 3 : 5) ? ' many' : ''}${b.chat ? ' chat' : ''}`), ul = document.createElement('ul');
      if (b.title) d.append(text('h3', '', b.title));
      for (const it of b.items) {
        const li = text('li', [it.hl && 'hl', it.win && 'win', it.out && 'out'].filter(Boolean).join(' '));
        if (it.seat != null) li.append(text('span', 'who', who(v, it.seat)));
        li.append(text('span', 'what', it.text));
        if (it.votes?.length) li.append(text('span', 'tag', `${it.votes.length} vote${it.votes.length > 1 ? 's' : ''}`));
        if (it.gain) li.append(text('span', 'tag', `+${it.gain}`));
        if (it.tag) li.append(text('span', 'tag', it.tag));
        ul.append(li);
      }
      d.append(ul);
      box.append(d);
    } else if (b.k === 'tally') { // how the room answered: a headline, then a big count for each answer
      const d = text('div', `tally${b.items.length > 6 ? ' many' : ''}`), row = text('div', 'counts');
      if (b.head) d.append(text('b', `verdict ${b.tone ?? ''}`, b.head));
      for (const it of b.items) {
        const c = text('div', `count ${it.tone}${it.n ? '' : ' none'}`);
        c.append(text('strong', '', String(it.n)), text('span', '', it.label));
        if (it.names?.length) c.append(text('small', '', it.names.join(', ')));
        row.append(c);
      }
      d.append(row);
      box.append(d);
    } else if (b.k === 'versus') {
      const d = text('div', 'versus');
      for (const it of b.items) {
        const a = text('div', `answer${it.win ? ' win' : ''}`);
        a.append(text('span', '', it.text));
        if (it.seat != null) a.append(text('span', 'by', who(v, it.seat)));
        if (it.votes) a.append(text('span', 'votes', it.votes.length ? `Votes: ${it.votes.join(', ')}` : 'No votes'));
        if (it.gain) a.append(text('span', 'gain', `+${it.gain}`));
        d.append(a);
      }
      box.append(d);
    } else if (b.k === 'page') {
      const d = text('div', `page${b.small ? ' small' : ''}${b.live != null ? ' live' : ''}`);
      if (b.cap) d.append(text('p', 'cap', b.cap));
      box.append(d);
      if (b.live != null) { // Quick Sketch: the drawing so far; bits arrive on their own (gotInk)
        const c = document.createElement('canvas'), mine = app.ink?.turn === b.live && app.ink.gid === v.gid;
        c.className = 'art live';
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', 'The drawing so far');
        d.append(c);
        if (!mine) { app.ink = { gid: v.gid, turn: b.live, art: [], back: '#ffffff' }; askInk(); }
        fitArt(c, skArt(app.ink));
        continue;
      }
      if (!b.d) { d.append(text('b', 'words', b.text)); continue; }
      const c = document.createElement('canvas');
      c.className = 'art';
      d.append(c);
      fitArt(c, b.d);
    } else if (b.k === 'grid') { // Secret Signals: 25 words; a colour shows once opened (or to a signaller)
      const d = text('div', 'grid');
      b.cells.forEach((c, i) => {
        const cell = text('button', ['cell', c.colour != null && `c${c.colour}`, c.open && 'open', c.pick && 'pick'].filter(Boolean).join(' '), c.word);
        cell.disabled = !b.tap || c.open;
        if (c.colour != null) cell.setAttribute('aria-label', `${c.word}: ${{ 0: 'Red', 1: 'Blue', n: 'nobody', x: 'the trap' }[c.colour]}`);
        cell.addEventListener('click', () => { sfx.send(); send({ t: 'tap', i }); });
        d.append(cell);
      });
      box.append(d);
    } else if (b.k === 'letters') { // Word Grid on the big screen
      const d = text('div', 'letters');
      d.append(...b.letters.map(l => text('span', 'tile', l)));
      box.append(d);
    } else if (b.k === 'words') { // Word Grid: what the last word did, and the words you have
      const d = text('div', 'words'), row = text('div', 'found');
      const note = text('p', `note${b.note.ok ? ' yes' : b.note.n ? ' no' : ''}`, b.note.text);
      note.setAttribute('role', 'status');
      if (b.note.n && b.note.n !== app.wordNote) { app.wordNote = b.note.n; if (b.note.ok) sfx.pop(); else sfx.no(); }
      row.append(...b.words.map(w => text('span', '', clean(w, false))));
      d.append(note, row);
      box.append(d);
    } else if (b.k === 'letter') { // Categories: the letter
      const d = text('div', 'theletter');
      d.append(text('b', '', b.text), text('p', '', b.sub));
      box.append(d);
    } else if (b.k === 'scores') {
      const d = text('div', 'scores'), ol = document.createElement('ol');
      if (b.title) d.append(text('h3', '', b.title));
      for (const it of b.items) { const li = document.createElement('li'); li.append(text('span', 'n', who(v, it.seat)), text('span', 's', String(it.score))); ol.append(li); }
      d.append(ol);
      box.append(d);
    }
  }
}
// Your controls. Rebuilt only when they change, so an answer you're typing isn't wiped by someone else's move.
function drawCtrl(v) {
  const c = v.ctrl, key = JSON.stringify([v.gid, v.step, c]), box = $('ctrl');
  if (key === app.ctrlKey) return;
  app.ctrlKey = key;
  app.autoSend = null;
  app.onKey = null;
  app.padStop?.();
  app.padStop = null;
  box.replaceChildren();
  if (!c) return;
  if (c.label) box.append(text('p', 'label', c.label));
  if (c.kind === 'wait') { if (c.text) box.append(text('p', 'wait', c.text)); return; }
  if (c.kind === 'draw') { drawPad(box, c); return; }
  if (c.kind === 'letters') { drawLetters(box, c); return; }
  if (c.kind === 'form') { drawForm(box, c); return; }
  if (c.kind === 'judge') { drawJudge(box, c, v); return; }
  if (c.kind === 'write') {
    const form = document.createElement('form'), input = document.createElement('input'), go = text('button', 'primary', c.button ?? 'Send');
    form.className = 'write';
    Object.assign(input, { type: 'text', maxLength: c.max ?? 80, placeholder: c.placeholder ?? '', autocomplete: 'off', enterKeyHint: 'send' });
    input.setAttribute('aria-label', c.placeholder || c.label || 'Your answer');
    form.append(input, go);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = input.value.trim();
      if (!t && !c.optional) { input.focus(); sfx.no(); return; }
      if (c.again) input.value = ''; else input.disabled = go.disabled = true; // (Quick Sketch: guess again and again)
      sfx.send();
      send({ t: c.t, k: c.k, text: t });
    });
    box.append(form);
    if (c.auto) app.autoSend = () => { if (!input.disabled && (input.value.trim() || c.optional)) form.requestSubmit(); };
    if (c.alt) { const alt = text('button', '', c.alt.label); alt.addEventListener('click', () => { alt.disabled = true; send(c.alt.move); }); box.append(alt); }
    if (v.me >= 0 && matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); // (on phones, a tap opens the keyboard)
    return;
  }
  if (c.kind === 'choose') {
    const opts = text('div', `opts${c.options.length <= 4 && c.options.every(o => o.label.length <= 14) ? ' two' : c.options.length > 4 ? (c.options.every(o => o.label.length <= 2) ? ' nums' : ' many') : ''}`);
    for (const o of c.options) {
      const b = text('button', o.tone ?? '', o.label);
      if (o.sub) b.append(text('small', '', o.sub));
      if (o.mark) { const m = text('i', 'mark', o.mark); m.setAttribute('aria-hidden', 'true'); b.prepend(m); }
      b.addEventListener('click', () => { for (const x of opts.children) x.disabled = true; b.classList.add('picked'); sfx.send(); send({ t: c.t, [c.field]: o.value }); });
      opts.append(b);
    }
    box.append(opts);
    return;
  }
  const drawn = Date.now(); // (guard: a double tap mustn't land on the next word's button)
  if (c.kind === 'buttons') for (const bt of c.buttons) {
    const b = text('button', [bt.primary && 'primary', bt.big && 'huge', bt.quiet && 'quiet'].filter(Boolean).join(' '), bt.label);
    b.addEventListener('click', () => { if (c.guard && Date.now() - drawn < 500) return; b.disabled = true; send(bt.move); });
    box.append(b);
  }
}
// Drawings (Broken Telephone): the parts listed at the top of js/commess.js, on a CM_W square page.
const backOf = d => (d[0]?.[0] === 'bg' ? d[0][1] : '#ffffff');
const inkOf = (c, back) => (c === -1 ? back : typeof c === 'string' ? c : CM_COLORS[c]);
function paintStroke(ctx, st, scale, back) {
  if (st[0] === 'bg') return;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = inkOf(st[0], back);
  ctx.lineWidth = CM_SIZES[st[1]] * scale;
  ctx.beginPath();
  if (typeof st[2] === 'string') { // a shape, from one corner to the other
    const [kind, fill] = [st[2], st[3]], [x0, y0, x1, y1] = st.slice(4).map(v => v * scale);
    if (kind === 'line') { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); return; }
    if (kind === 'rect') ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    else if (kind === 'oval') ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 2 * Math.PI);
    else { ctx.moveTo((x0 + x1) / 2, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); }
    if (fill) ctx.fill();
    ctx.stroke();
    return;
  }
  if (st.length === 4) { ctx.arc(st[2] * scale, st[3] * scale, ctx.lineWidth / 2, 0, 2 * Math.PI); ctx.fill(); return; }
  ctx.moveTo(st[2] * scale, st[3] * scale);
  for (let k = 4; k < st.length; k += 2) ctx.lineTo(st[k] * scale, st[k + 1] * scale);
  ctx.stroke();
}
function paint(ctx, strokes, scale, back = backOf(strokes)) {
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const st of strokes) paintStroke(ctx, st, scale, back);
}
function fitArt(c, strokes) {
  c.width = c.height = Math.round((c.clientWidth || 300) * (devicePixelRatio || 1));
  paint(c.getContext('2d'), strokes, c.width / CM_W);
}
// The drawing pad: a pen, an eraser and shapes, any colour and background, undo, clear, Done. Sent by itself when time
// runs out.
const PAD_TOOLS = [ // [id, name, icon]
  ['pen', 'Pen', '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'],
  ['eraser', 'Eraser', '<path d="M9 19l-5-5 9-9 7 7-7 7zM8 10l7 7M9 19h11"/>'],
  ['line', 'Line', '<path d="M5 19L19 5"/>'],
  ['rect', 'Box', '<rect x="4" y="6" width="16" height="12"/>'],
  ['oval', 'Oval', '<ellipse cx="12" cy="12" rx="9" ry="7"/>'],
  ['tri', 'Triangle', '<path d="M12 4l9 16H3z"/>'],
];
function drawPad(box, c) {
  const pad = document.createElement('canvas'), tools = text('div', 'tools'), done = text('button', 'primary', 'Done'), note = text('p', 'padnote', '');
  const strokes = [], pen = { c: 0, w: 1, tool: 'pen', fill: 0, back: '#ffffff' };
  let cur = null, points = 0, sent = false, stash = null;
  pad.className = 'pad';
  pad.setAttribute('aria-label', 'Drawing pad');
  const scale = () => pad.width / CM_W, redraw = () => paint(pad.getContext('2d'), strokes, scale(), pen.back);
  const fit = () => { if (!pad.clientWidth) return; pad.width = pad.height = Math.round(pad.clientWidth * (devicePixelRatio || 1)); redraw(); };
  const at = e => { const r = pad.getBoundingClientRect(); return [Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * CM_W), Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * CM_W)]; };
  const count = () => strokes.reduce((a, st) => a + (typeof st[2] === 'string' ? 2 : (st.length - 2) / 2), 0);
  const full = () => { note.textContent = points >= CM_MAX ? 'This page is full!' : ''; return points >= CM_MAX; };
  const ready = () => { done.disabled = sent || (!strokes.length && pen.back === '#ffffff'); };
  const isShape = () => CM_SHAPES.includes(pen.tool);
  pad.addEventListener('pointerdown', e => {
    if (sent || cur || full()) return;
    try { pad.setPointerCapture(e.pointerId); } catch {}
    const [x, y] = at(e);
    cur = isShape() ? [pen.c, pen.w, pen.tool, pen.fill, x, y, x, y] : [pen.tool === 'eraser' ? -1 : pen.c, pen.w, x, y];
    strokes.push(cur);
    points = count();
    stash = null;
    redraw();
    ready();
  });
  pad.addEventListener('pointermove', e => {
    if (!cur) return;
    if (typeof cur[2] === 'string') { [cur[6], cur[7]] = at(e); redraw(); return; }
    const ctx = pad.getContext('2d'), k = scale();
    for (const p of e.getCoalescedEvents?.() ?? [e]) {
      const [x, y] = at(p), lx = cur[cur.length - 2], ly = cur[cur.length - 1];
      if (Math.hypot(x - lx, y - ly) < 3 || full()) continue;
      cur.push(x, y);
      points++;
      paintStroke(ctx, [cur[0], cur[1], lx, ly, x, y], k, pen.back);
    }
  });
  for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, () => {
    if (cur && typeof cur[2] === 'string' && Math.hypot(cur[6] - cur[4], cur[7] - cur[5]) < 6) { strokes.splice(strokes.indexOf(cur), 1); points = count(); redraw(); ready(); } // (a tap, not a shape)
    cur = null;
  });
  // The tools: what you draw with, the colours, then size, fill, background, undo and clear (undo brings a cleared page back).
  const kit = text('div', 'row kit'), colours = text('div', 'row colours'), more = text('div', 'row more');
  const toolButtons = PAD_TOOLS.map(([id, name, icon]) => {
    const b = text('button', id === pen.tool ? 'on' : '');
    b.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`; // our own icons only
    b.setAttribute('aria-label', name);
    b.title = name;
    b.dataset.tool = id;
    b.addEventListener('click', () => { pen.tool = id; for (const x of toolButtons) x.classList.toggle('on', x === b); fillBtn.disabled = !isShape() || id === 'line'; });
    return b;
  });
  kit.append(...toolButtons);
  const pickColour = (value, el) => { pen.c = value; for (const x of colours.children) x.classList.toggle('on', x === el); if (pen.tool === 'eraser') toolButtons[0].click(); };
  colours.append(...CM_COLORS.map((col, i) => {
    const b = text('button', `sw${i === pen.c ? ' on' : ''}`);
    b.style.background = col;
    b.setAttribute('aria-label', CM_COLOR_NAMES[i]);
    b.addEventListener('click', () => pickColour(i, b));
    return b;
  }));
  const picker = (cls, label, value, onPick) => { // the phone's own colour picker, behind a button of ours
    const wrap = text('label', `pick ${cls}`), input = document.createElement('input'), sign = text('span', '', label);
    input.type = 'color';
    input.value = value;
    input.setAttribute('aria-label', cls === 'back' ? 'Background colour' : 'Any colour');
    for (const ev of ['input', 'change']) input.addEventListener(ev, () => onPick(input.value, wrap));
    wrap.append(sign, input);
    return wrap;
  };
  colours.append(picker('any', '+', '#ff4fa0', (v, wrap) => { wrap.style.background = v; pickColour(v, wrap); }));
  const size = text('button', 'size'), dot = text('i', '');
  const showSize = () => { dot.style.width = dot.style.height = `${[6, 14, 26][pen.w]}px`; size.setAttribute('aria-label', `Brush size ${['small', 'medium', 'big'][pen.w]}`); };
  size.append(dot);
  size.addEventListener('click', () => { pen.w = (pen.w + 1) % CM_SIZES.length; showSize(); });
  showSize();
  const fillBtn = text('button', '', 'Fill'), undo = text('button', '', 'Undo'), clear = text('button', '', 'Clear');
  fillBtn.disabled = true;
  fillBtn.setAttribute('aria-pressed', 'false');
  fillBtn.addEventListener('click', () => { pen.fill = pen.fill ? 0 : 1; fillBtn.classList.toggle('on', !!pen.fill); fillBtn.setAttribute('aria-pressed', String(!!pen.fill)); });
  const back = picker('back', 'Background', pen.back, v => { if (sent) return; pen.back = v; redraw(); ready(); });
  undo.addEventListener('click', () => {
    if (sent) return;
    if (stash) { strokes.push(...stash); stash = null; } else strokes.pop();
    points = count(); full(); redraw(); ready();
  });
  clear.addEventListener('click', () => {
    if (sent || !strokes.length) return;
    stash = strokes.splice(0);
    points = 0; full(); redraw(); ready();
  });
  more.append(size, fillBtn, back, undo, clear);
  tools.append(kit, colours, more);
  if (c.live) { // Quick Sketch: send what changed three times a second, and there's no Done
    let was = [], wasBack = '#ffffff';
    const flush = () => {
      const m = skDiff(was, strokes, wasBack, pen.back);
      if (!m) return;
      was = strokes.map(st => st.slice());
      wasBack = pen.back;
      send({ t: 'ink', turn: c.turn, ...m });
    };
    const timer = setInterval(flush, 300);
    app.padStop = () => clearInterval(timer);
  }
  const submit = () => {
    if (sent) return;
    sent = true;
    done.disabled = true;
    sfx.send();
    send({ t: c.t, d: pen.back === '#ffffff' ? strokes : [['bg', pen.back], ...strokes] });
  };
  done.disabled = true;
  done.addEventListener('click', submit);
  if (c.auto) app.autoSend = submit;
  const padbox = text('div', 'padbox');
  padbox.append(pad);
  box.append(padbox, tools, note, ...(c.live ? [] : [done]));
  new ResizeObserver(fit).observe(pad); // (also the first fit)
}

// Quick Sketch: a bit of the drawing arrived. If something is missing in between, ask the host for all of it.
function gotInk(d) {
  if (!d || !Array.isArray(d.d) || d.gid !== app.view?.gid && app.mode === 'guest') return;
  if (app.ink?.turn !== d.turn || app.ink.gid !== d.gid) app.ink = { gid: d.gid, turn: d.turn, art: [], back: '#ffffff' };
  if (!skInk(app.ink, d)) return askInk();
  const c = document.querySelector('#stage canvas.live');
  if (c) fitArt(c, skArt(app.ink));
}
let askedInk = 0;
function askInk() {
  if (app.mode !== 'guest' || Date.now() - askedInk < 1200) return;
  askedInk = Date.now();
  app.room.move({ t: 'inkAll' });
}

// Word Grid: drag through touching letters and let go, tap them one by one, or type.
function drawLetters(box, c) {
  const grid = text('div', 'letters live'), word = text('p', 'spell'), row = text('div', 'pair'), clear = text('button', '', 'Clear'), enter = text('button', 'primary', 'Enter word'), done = text('button', 'quiet', "I'm finished");
  let path = [], typed = '', down = false, moved = false;
  const tiles = c.letters.map((l, i) => { const t = text('button', 'tile', l); t.dataset.i = i; return t; });
  const spelt = () => typed || path.map(i => c.letters[i]).join('').toLowerCase();
  const show = () => {
    const on = typed ? wgPath(c.letters, typed) ?? [] : path;
    tiles.forEach((t, i) => { t.classList.toggle('on', on.includes(i)); t.classList.toggle('last', on.at(-1) === i); });
    word.textContent = spelt().toUpperCase();
    enter.disabled = spelt().length < 3;
  };
  const wipe = () => { path = []; typed = ''; show(); };
  const go = () => { const w = spelt(); if (w.length >= 3) send({ t: 'word', text: w }); wipe(); };
  // The tile under a finger: only its middle counts, so a diagonal doesn't catch the corners.
  const under = e => tiles.findIndex(t => { const r = t.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.44; });
  grid.addEventListener('pointerdown', e => {
    const i = under(e);
    if (i < 0) return;
    e.preventDefault();
    try { grid.setPointerCapture(e.pointerId); } catch {}
    down = true; moved = false; typed = '';
    if (path.at(-1) === i && path.length > 1) { down = false; return go(); } // (the last letter again: that's the word)
    if (path.length && !path.includes(i) && wgTouch(path.at(-1), i)) path.push(i); else path = path.length === 1 && path[0] === i ? [] : [i];
    show();
  });
  grid.addEventListener('pointermove', e => {
    if (!down) return;
    const i = under(e);
    if (i < 0 || i === path.at(-1)) return;
    if (i === path.at(-2)) path.pop(); // (back over the letter before: undo)
    else if (!path.includes(i) && (!path.length || wgTouch(path.at(-1), i))) path.push(i); else return;
    moved = true;
    navigator.vibrate?.(8);
    show();
  });
  for (const ev of ['pointerup', 'pointercancel']) grid.addEventListener(ev, () => { if (down && moved) go(); down = false; });
  grid.addEventListener('click', e => { const t = e.target.closest('.tile'); if (e.detail || !t) return; const i = +t.dataset.i; typed = ''; if (!path.length || (!path.includes(i) && wgTouch(path.at(-1), i))) path.push(i); else path = [i]; show(); }); // (a screen reader or the keyboard)
  app.onKey = e => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') go();
    else if (e.key === 'Backspace') { typed = spelt().slice(0, -1); path = []; show(); }
    else if (/^[a-z]$/i.test(e.key)) { typed = (spelt() + e.key.toLowerCase()).slice(0, 16); path = []; show(); }
    else return;
    e.preventDefault();
  };
  clear.addEventListener('click', wipe);
  enter.addEventListener('click', go);
  done.addEventListener('click', () => { if (done.dataset.sure) { done.disabled = true; return send({ t: 'done' }); } done.dataset.sure = '1'; done.textContent = 'Tap again: no more words for you'; setTimeout(() => { delete done.dataset.sure; done.textContent = "I'm finished"; }, 3000); });
  grid.append(...tiles);
  row.append(clear, enter);
  box.append(word, grid, row, done);
  show();
}
addEventListener('keydown', e => { if (app.onKey && $('ui').hidden && !$('party').hidden && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== 'INPUT') app.onKey(e); });

// Categories: one box for each category. Sent by itself when the time runs out.
function drawForm(box, c) {
  const form = document.createElement('form'), go = text('button', 'primary', c.button);
  form.className = 'fields';
  const bad = i => i.value.trim() && !ctBare(i.value).startsWith(c.letter.toLowerCase());
  const inputs = c.fields.map((f, k) => {
    const row = text('label', ''), i = document.createElement('input');
    Object.assign(i, { type: 'text', maxLength: c.max, placeholder: `${c.letter}...`, autocomplete: 'off', enterKeyHint: k + 1 < c.fields.length ? 'next' : 'done' });
    i.addEventListener('input', () => row.classList.toggle('bad', !!bad(i)));
    i.addEventListener('focus', () => setTimeout(() => row.scrollIntoView({ block: 'nearest' }), 250));
    i.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); (inputs[k + 1] ?? go).focus(); });
    row.append(text('span', '', f), i);
    form.append(row);
    return i;
  });
  let sent = false;
  const submit = () => { if (sent) return; sent = true; go.disabled = true; for (const i of inputs) i.disabled = true; sfx.send(); send({ t: c.t, a: inputs.map(i => i.value.trim()) }); };
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  form.append(go);
  box.append(form);
  app.autoSend = submit;
  if (matchMedia('(pointer: fine)').matches) inputs[0].focus({ preventScroll: true });
}
// Categories: everyone's answers. Tap one to say no to it, tap again to take that back.
function drawJudge(box, c, v) {
  const list = text('div', `judge${c.items.length > 5 ? ' many' : ''}`), next = text('button', 'primary', c.button);
  for (const it of c.items) {
    const b = text('button', [it.no && 'no', it.out && 'out'].filter(Boolean).join(' '));
    b.disabled = !it.can;
    b.setAttribute('aria-pressed', String(it.no));
    b.append(text('span', 'who', who(v, it.seat)), text('span', 'what', it.text), text('span', 'tag', it.tag || (it.no ? 'No' : '')));
    b.addEventListener('click', () => { sfx.send(); send({ t: 'no', i: it.i }); });
    list.append(b);
  }
  next.addEventListener('click', () => { next.disabled = true; send({ t: 'ready' }); });
  box.append(list, next);
}

// ---------- Call-outs, reactions, confetti ----------
function playFx(v) {
  const news = v.fx.filter(e => e.id > (app.fxSeen ?? 0));
  if (!news.length) return;
  app.fxSeen = Math.max(...news.map(e => e.id));
  news.forEach((e, k) => setTimeout(() => { if (app.view?.gid === v.gid) (e.k === 'react' ? bubble(e) : callout(e)); }, 450 * k * Math.min(1, testSpeed * 4)));
}
function callout(e) {
  const el = text('div', `callout${e.big ? '' : ' small'}${e.tone ? ` ${e.tone}` : ''}`, e.text);
  document.body.append(el);
  el.animate([{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%, -70%) scale(1)', opacity: 0 }], { duration: (e.big ? 1700 : 1200) * Math.min(1, testSpeed * 4), easing: 'ease-out' }).onfinish = () => el.remove();
  if (e.big) sfx.big(); else sfx.pop();
}
function bubble(e) {
  const say = REACTIONS[e.r], p = app.view?.players[e.seat]; // (from their face if it's showing, or else in from under the bar, with their name)
  if (!p || !say) return;
  const face = document.querySelector(`#crew [data-seat="${e.seat}"]`)?.getBoundingClientRect(), bar = $('bar').getBoundingClientRect();
  const r = face ?? { left: innerWidth / 2, width: 0, top: bar.bottom + 60 + 36 * (e.id % 3) };
  const el = text('div', `bubble${face && say.length <= 2 ? ' emoji' : ''}`, face ? say : `${e.seat === app.view.me ? 'You' : p.name}: ${say}`);
  Object.assign(el.style, { left: `${Math.max(60, Math.min(innerWidth - 60, r.left + r.width / 2))}px`, top: `${r.top - 4}px` });
  document.body.append(el);
  el.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0, translate: '0 -10px' }], { duration: 2600, easing: 'ease-out' }).onfinish = () => el.remove();
  sfx.pop();
}
function confetti() {
  if (calm()) return;
  const colors = ['#b8ec4a', '#ffd84a', '#ff5ab4', '#4ac0ff', '#ffffff', '#ff9a3a'];
  for (let k = 0; k < 70; k++) {
    const c = text('div', 'confetti');
    Object.assign(c.style, { left: `${Math.random() * 100}vw`, background: colors[k % colors.length] });
    document.body.append(c);
    c.animate([{ transform: 'translate(0, 0) rotate(0deg)' }, { transform: `translate(${(Math.random() - 0.5) * 160}px, ${innerHeight + 40}px) rotate(${360 + Math.random() * 720}deg)` }], { duration: 1800 + Math.random() * 1400, delay: Math.random() * 500, fill: 'backwards' }).onfinish = () => c.remove();
  }
}
$('reacts').replaceChildren(...REACTIONS.map((r, i) => { const b = text('button', r.length > 2 ? 'ph' : '', r); b.dataset.react = i; return b; }));
$('reactBtn').addEventListener('click', e => { e.stopPropagation(); $('reacts').hidden = !$('reacts').hidden; });
$('reacts').addEventListener('click', e => {
  const b = e.target.closest('[data-react]');
  if (!b) return;
  $('reacts').hidden = true;
  if (app.mode === 'guest') app.room.move({ t: 'react', r: +b.dataset.react }); else app.T?.react(mySeat(), +b.dataset.react);
});
$('scoreBtn').addEventListener('click', () => { $('sheet').hidden = !$('sheet').hidden; if (!$('sheet').hidden && app.view) drawSheet(app.view); });
$('party').addEventListener('click', e => { if (!e.target.closest('#reacts, #reactBtn')) $('reacts').hidden = true; if (!e.target.closest('#sheet, #scoreBtn')) $('sheet').hidden = true; });
