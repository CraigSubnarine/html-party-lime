// Game Night (folder html-party-lime): menus, rooms, sound, saves and accounts (adapted from Card Lime). Room games run on the host's device
// (js/table.js) and every guest's phone shows the views it sends (js/view.js draws them). The host either plays too,
// or hosts on a big screen: a laptop or TV that shows the game for the whole room and doesn't play. On Your Head is
// played on one phone, no room (js/headsup.js). Anything a player typed goes in with textContent only.
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const LIVE = ['headsup', 'imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia', 'sketch', 'wordgrid', 'categories', 'charades'];
const SOON = [];
const TIMERS = [[0.5, 'Half time'], [1, 'Normal'], [2, 'Double time'], [0, 'No timer']];
const timerText = t => (t === 1 || t == null ? '' : ` Timer: ${TIMERS.find(x => x[0] === t)?.[1].toLowerCase()}.`);
const BOARD_WHAT = { headsup: 'Best On Your Head score', imposter: 'Games won', whoami: 'Games won', picong: 'Games won', commess: 'Games won', signals: 'Games won', bluff: 'Games won', trivia: 'Games won', sketch: 'Games won', wordgrid: 'Games won', categories: 'Games won', charades: 'Games won' };
const testSpeed = window.limeSpeed ?? 1; // (the playtest speeds everything up)
const testBots = new URLSearchParams(location.search).has('bots'); // (tests: stand-in players in the lobby)
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th');

const settings = { sound: store.get('party-sound', true), flipTilt: store.get('party-fliptilt', false) };
let save = store.get('party-save', {}); // w_<game>: games won, heads: best On Your Head score, posted_<mode>
const session = (() => { try { return sessionStorage; } catch { return null; } })();
const myId = (() => { let id = session?.getItem('party-id'); if (!id) { id = newId(); session?.setItem('party-id', id); } return id; })(); // per tab, so a reload rejoins
let localName = store.get('party-name', null);
if (!localName) { localName = `Player ${100 + Math.floor(Math.random() * 900)}`; store.set('party-name', localName); }
const myName = () => (account.user && account.name) || localName;

const app = {
  mode: null, // 'host' | 'guest' (a room), or 'heads' (On Your Head on this phone)
  bigScreen: false, // the host is a big screen, not a player
  game: store.get('party-game', 'imposter'), length: store.get('party-length', 'standard'),
  T: null, room: null, seats: [], playing: false, lobby: null, view: null, overShown: null, gid: 0, fxSeen: 0, ctrlKey: null,
};

// ---------- Sound (starts on the first tap: phones block it before) ----------
let ac = null;
function audio() {
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  if (ac?.state === 'suspended') ac.resume().catch(() => {});
}
addEventListener('pointerdown', audio, true);
addEventListener('keydown', audio, true);
function tone(f, dur, type = 'sine', vol = 0.12, at = 0) {
  if (!ac || !settings.sound) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
let noiseBuf = null;
function noise(dur, vol, hp, at = 0) {
  if (!ac || !settings.sound) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + dur);
}
const sfx = {
  turn: () => { tone(784, 0.1, 'sine', 0.1); tone(1175, 0.16, 'sine', 0.08, 0.09); },
  send: () => { tone(660, 0.06, 'triangle', 0.08); tone(990, 0.08, 'triangle', 0.06, 0.05); },
  win: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, 'triangle', 0.13, k * 0.11)),
  big: () => { [392, 523, 659].forEach((f, k) => tone(f, 0.16, 'square', 0.05, k * 0.07)); noise(0.25, 0.12, 3000, 0.05); },
  whoosh: () => { noise(0.28, 0.16, 900); tone(330, 0.12, 'triangle', 0.07); tone(660, 0.2, 'triangle', 0.08, 0.1); },
  pop: () => { tone(900, 0.06, 'sine', 0.08); tone(1350, 0.08, 'sine', 0.05, 0.05); },
  tick: () => tone(1200, 0.04, 'square', 0.04),
  right: () => [660, 880, 1320].forEach((f, k) => tone(f, 0.12, 'triangle', 0.12, k * 0.06)),
  pass: () => noise(0.2, 0.2, 700),
  no: () => tone(160, 0.12, 'square', 0.05),
};

// ---------- Screens ----------
const nav = [];
const inGame = () => !$('party').hidden || !$('heads').hidden;
function showScreen(id, push = false) {
  const cur = [...document.querySelectorAll('.screen')].find(s => !s.hidden)?.id;
  if (push && cur && !$('ui').hidden) nav.push(cur);
  if (!push) nav.length = 0;
  $('ui').hidden = !id;
  $('ui').classList.toggle('over-game', inGame());
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id) { $(id).scrollTop = 0; $(id).querySelector('.primary:not([hidden]), button:not([hidden])')?.focus({ preventScroll: true }); }
}
function back() {
  const to = nav.pop() ?? (inGame() ? (app.view?.over ? 'over' : 'pause') : 'main');
  showScreen(to, false);
  nav.length = 0;
}
function toMenu() {
  app.T?.stop();
  app.T = null;
  app.room = null;
  app.mode = null;
  app.playing = false;
  app.view = null;
  app.bigScreen = false;
  headsStop?.();
  $('party').hidden = true;
  $('heads').hidden = true;
  $('banner').hidden = true;
  updateMain();
  showScreen('main');
}
function updateMain() {
  const wins = LIVE.filter(g => g !== 'headsup').reduce((a, g) => a + (save[`w_${g}`] || 0), 0);
  $('mainWins').textContent = wins ? `Games won: ${wins}` : '';
}
const text = (tag, cls, t) => { const el = document.createElement(tag); el.className = cls; el.textContent = t ?? ''; return el; };

function openGames() {
  const list = $('gameList');
  list.replaceChildren();
  for (const id of LIVE) {
    const G = GAMES[id], b = document.createElement('button');
    b.dataset.game = id;
    b.innerHTML = `<b>${G.name}</b><small>${G.local ? 'One phone, passed round' : `${G.min}-${G.max} players`}</small><small>${G.blurb}</small>`; // game data only
    list.append(b);
  }
  for (const [name, blurb] of SOON) {
    const b = document.createElement('button');
    b.className = 'soon';
    b.disabled = true;
    b.innerHTML = `<b>${name}</b><small>Coming soon</small><small>${blurb}</small>`;
    list.append(b);
  }
  showScreen('games', true);
}
// This game's house rules: the defaults, changed by whatever was ticked last time.
const gameOpts = (id = app.game) => ({ timer: 1, ...Object.fromEntries((GAMES[id].options ?? []).map(o => [o.id, o.on])), ...(store.get('party-opts', {})[id] ?? {}) });
function openSetup(id) {
  if (id) { app.game = id; store.set('party-game', id); }
  const G = GAMES[app.game];
  $('setupName').textContent = G.name.toUpperCase();
  $('setupBlurb').textContent = G.blurb;
  const labels = G.lengthLabels ?? ['Short game', 'Full game'];
  for (const b of document.querySelectorAll('[data-length]')) { b.classList.toggle('on', b.dataset.length === app.length); b.textContent = labels[b.dataset.length === 'short' ? 0 : 1]; }
  $('lengthNote').textContent = G.lengths[app.length];
  $('optRows').replaceChildren(...(G.options ?? []).map(o => {
    if (o.choices) return selectRow(o.id, o.label, o.choices);
    const row = text('label', 'row'), box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.opt = o.id;
    box.checked = gameOpts()[o.id];
    row.append(text('span', '', o.label), box);
    return row;
  }), ...(G.ownTimer ? [] : [selectRow('timer', 'Timer', TIMERS)]));
  for (const el of ['hostBtn', 'hostScreenBtn', 'hostNote']) $(el).hidden = !!G.local;
  $('headsBtn').hidden = $('catRow').hidden = !G.local;
  if (G.local) headsCats();
  if (id) showScreen('setup', true);
}
function selectRow(id, label, choices) {
  const row = text('label', 'row'), sel = document.createElement('select');
  sel.dataset.opt = id;
  for (const [v, name] of choices) { const o = text('option', '', name); o.value = v; sel.append(o); }
  sel.value = gameOpts()[id];
  row.append(text('span', '', label), sel);
  return row;
}
function openRules(id = app.view?.game ?? app.game) {
  const G = GAMES[id];
  $('rulesName').textContent = G.name.toUpperCase();
  $('rulesList').innerHTML = G.rules.map(r => `<li>${r}</li>`).join(''); // game data only
  showScreen('rules', true);
}

// ---------- Rooms: hosting (as a player or on a big screen) and joining ----------
const BOT_NAMES = ['Sam', 'Alex', 'Ravi', 'Mia', 'Leo', 'Keisha', 'Marcus', 'Joy'];
const botName = seats => BOT_NAMES.find(n => !seats.some(s => s.name === n)) ?? 'Stand-in';
function startTable(seats) {
  app.seats = seats;
  app.gid++;
  app.overShown = null;
  app.T = createTable(app.game, seats, { ...gameOpts(), ...(GAMES[app.game].ownTimer ? { timer: 1 } : {}), length: app.length, speed: testSpeed, seen: store.get(`party-seen-${app.game}`, []) }, onTableChange);
  if (app.T.state.used) store.set(`party-seen-${app.game}`, [...store.get(`party-seen-${app.game}`, []), ...app.T.state.used].slice(-400));
  app.T.gid = `${myId}-${app.gid}`;
  showParty();
  app.T.pump(); // (first, so the first screens show their countdown)
  onTableChange();
}
const mySeat = () => (app.bigScreen ? -1 : app.seats.findIndex(s => s.kind === 'me'));
// The host's game changed: draw it here and send every guest their own view.
function onTableChange() {
  const T = app.T;
  if (!T) return;
  for (const [k, s] of T.seats.entries()) {
    if (s.kind !== 'guest') continue;
    const v = { ...T.view(k), gid: T.gid }, key = JSON.stringify({ ...v, timer: !!v.timer });
    if (T.sent?.[k] === key) continue; // (a drawing is 10-45 KB: don't resend an unchanged view)
    (T.sent ??= {})[k] = key;
    app.room.view(s.id, v).catch(() => {});
  }
  for (const d of T.state.ink?.splice(0) ?? []) { app.room.ink({ ...d, gid: T.gid }); gotInk({ ...d, gid: T.gid }); }
  render({ ...T.view(mySeat()), gid: T.gid });
}
// Quick Sketch: someone missed a bit of the drawing (or came back), so everyone gets all of it, at most once a second.
let inkAllAt = 0;
function inkAll() {
  const s = app.T?.state;
  if (s?.phase !== 'draw' || !s.art || (!s.art.length && s.back === '#ffffff') || Date.now() - inkAllAt < 1000) return;
  inkAllAt = Date.now();
  app.room.ink({ turn: s.turn, at: 0, d: s.art, back: s.back, gid: app.T.gid });
}
function showParty() {
  $('party').hidden = false;
  $('party').classList.toggle('bigscreen', app.bigScreen);
  showScreen(null);
}
async function startHost(bigScreen) {
  const code = newCode(), btn = $(bigScreen ? 'hostScreenBtn' : 'hostBtn'), was = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Opening the room...';
  try {
    app.room = await hostRoom(code, myId, myName(), {
      join: guestJoins, sync: guestSync,
      move: (id, m) => { const k = app.seats.findIndex(s => s.id === id); if (m?.t === 'name') return renameSeat(k, m.name); if (k >= 0 && app.T) { if (m?.t === 'react') app.T.react(k, m.r); else if (m?.t === 'inkAll') inkAll(); else app.T.act(k, m); } },
      gone: guestGone, back: id => { const s = app.seats.find(x => x.id === id); if (s) { s.away = false; seatsChanged(); } },
    });
  } catch (e) { banner(e.message, 'OK'); return; } finally { btn.disabled = false; btn.textContent = was; }
  app.mode = 'host';
  app.bigScreen = bigScreen;
  app.code = code;
  app.seats = bigScreen ? [] : [{ name: myName(), kind: 'me', id: myId }];
  app.playing = false;
  showLobby();
}
function lobbyData() {
  return { game: app.game, length: app.length, opts: gameOpts(), code: app.code, playing: app.playing, seats: app.seats.map(s => ({ name: s.name, bot: s.kind === 'bot', away: !!s.away, id: s.id ?? null, host: s.kind === 'me' })) };
}
// A guest says hello: back to their own seat, or a free seat before the game starts. Returns why not, or null.
function guestJoins(id, name) {
  const G = GAMES[app.game], seats = app.seats;
  const k = seats.findIndex(s => s.id === id);
  if (k >= 0) { seats[k] = { name, kind: 'guest', id }; if (app.T) { app.T.state.names[k] = name; delete app.T.sent?.[k]; } seatsChanged(); return null; }
  if (app.playing) return 'That game has already started. Try again when it ends.';
  if (seats.length >= G.max) return 'That room is full.';
  seats.push({ name, kind: 'guest', id });
  seatsChanged();
  return null;
}
function guestSync(id) {
  app.room.lobby(lobbyData());
  const k = app.seats.findIndex(s => s.id === id);
  if (app.playing && app.T && k >= 0) app.room.view(id, { ...app.T.view(k), gid: app.T.gid }).catch(() => {});
}
function guestGone(id, forGood) {
  const k = app.seats.findIndex(s => s.id === id);
  if (k < 0) return;
  if (forGood && !app.playing) app.seats.splice(k, 1);
  else app.seats[k].away = true; // (the countdowns keep the game moving without them)
  seatsChanged();
}
function seatsChanged() {
  if (app.mode !== 'host') return;
  app.room.lobby(lobbyData());
  if (app.T && app.playing) onTableChange();
  showLobby(false);
}
async function deal() {
  const G = GAMES[app.game], room = app.room;
  if (app.seats.length < G.min || app.dealing) return;
  if (G.load) {
    app.dealing = true;
    try { await G.load(); } catch { return banner("Couldn't load the word list. Check your connection and try again.", 'OK'); } finally { app.dealing = false; }
    if (app.room !== room || app.playing && !app.T?.state.over || app.seats.length < G.min) return; // (the room changed meanwhile)
  }
  app.playing = true;
  startTable(app.seats);
  app.room.lobby(lobbyData());
}
function backToRoom() {
  app.T?.stop();
  app.T = null;
  app.playing = false;
  app.seats = app.seats.filter(s => s.kind !== 'guest' || !s.away);
  $('party').hidden = true;
  app.room.lobby(lobbyData());
  showLobby();
}
const currentScreen = () => [...document.querySelectorAll('.screen')].find(s => !s.hidden)?.id;
// A player who isn't signed in picks their name in the lobby. Names can change between games, not during one.
const cleanName = t => String(t ?? '').trim().replace(/\s+/g, ' ').slice(0, 16).trim();
function renameSeat(k, raw) { // (the host's side)
  const name = cleanName(raw), seat = app.seats[k];
  if (!seat || !name || app.playing || seat.name === name) return;
  seat.name = name;
  seatsChanged();
}
let nameWait = null;
function setMyName(raw) {
  clearTimeout(nameWait);
  const name = cleanName(raw);
  if (!name || name === localName) return;
  localName = name;
  store.set('party-name', name);
  $('nameInput').value = name;
  if (app.mode === 'host') renameSeat(app.seats.findIndex(s => s.kind === 'me'), name);
  else if (app.mode === 'guest') app.room.move({ t: 'name', name });
}
function showLobby(go = true) {
  const host = app.mode === 'host', d = host ? lobbyData() : app.lobby;
  if (!d) return;
  const G = GAMES[d.game], short = Math.max(0, G.min - d.seats.length);
  $('lobbyName').textContent = G.name.toUpperCase();
  $('lobbyNameRow').hidden = !!account.user || d.playing || (host && !!app.bigScreen);
  if (document.activeElement !== $('lobbyNameInput')) $('lobbyNameInput').value = localName;
  $('code').textContent = d.code;
  $('shareBtn').hidden = !host;
  $('lobbyNote').textContent = `${G.lengths[d.length]}.${d.opts?.adults ? ' Adults pack on.' : ''}${d.opts?.unlimited ? ' Unlimited guesses.' : ''}${G.ownTimer ? ` To draw: ${d.opts?.drawSecs ? `${d.opts.drawSecs} s` : 'no limit'}. To type: ${d.opts?.typeSecs ? `${d.opts.typeSecs} s` : 'no limit'}.` : timerText(d.opts?.timer)} ${host ? `Friends open ${location.host}${location.pathname.replace(/index\.html$/, '')} on their phones, tap Join a room and type the code.${app.bigScreen ? ' This screen shows the game for the room.' : ''}` : ''}`;
  $('seatList').replaceChildren(...d.seats.map((s, k) => {
    const li = document.createElement('li');
    li.append(text('span', 'n', s.name), text('span', 'k', s.id === myId ? (host ? 'You · host' : 'You') : s.host ? 'Host' : s.bot ? 'Stand-in' : s.away ? 'Away' : 'Friend')); // names: text only
    if (host && s.bot) { const x = text('button', '', '×'); x.dataset.drop = k; x.setAttribute('aria-label', `Remove ${s.name}`); li.append(x); }
    return li;
  }));
  $('addBotBtn').hidden = !host || !testBots || d.seats.length >= G.max;
  $('dealBtn').hidden = !host;
  $('dealBtn').disabled = short > 0;
  $('dealBtn').textContent = short ? `Waiting for ${short} more player${short > 1 ? 's' : ''}` : 'Start';
  $('lobbyWait').hidden = host;
  $('lobbyWait').textContent = d.playing ? "A game is on: you'll be in the next one." : 'Waiting for the host to start...';
  $('lobbyLeave').textContent = host ? 'Close the room' : 'Leave room';
  if (go && $('lobby').hidden) showScreen('lobby');
}
async function joinGo() {
  const code = cleanCode($('codeInput').value);
  if (code.length !== 4) { $('joinErr').textContent = 'The code is 4 letters.'; return; }
  $('joinErr').textContent = 'Joining...';
  try {
    app.room = await joinRoom(code, myId, myName(), {
      lobby: d => {
        app.lobby = d;
        const ended = !d.playing && (!inGame() || app.view?.over);
        if (ended && inGame()) $('party').hidden = true;
        showLobby(ended && ['join', 'over', 'lobby'].includes(currentScreen()));
      },
      view: v => { if (app.mode !== 'guest') return; if (!inGame() || v.gid !== app.view?.gid) showParty(); render(v); },
      ink: gotInk,
      host: here => banner(here ? null : 'The host has dropped out. Waiting for them to come back...'),
      closed: reason => { toMenu(); banner(reason, 'OK'); },
    });
  } catch (e) { $('joinErr').textContent = e.message; return; }
  app.mode = 'guest';
  app.code = code;
  $('joinErr').textContent = '';
  if (!app.lobby) app.lobby = { game: 'imposter', length: 'standard', code, seats: [], playing: false };
  if (!inGame()) showLobby(true);
}
function banner(msg, button = 'Leave') {
  $('banner').hidden = !msg;
  $('bannerText').textContent = msg ?? '';
  $('bannerBtn').textContent = button;
}
function leaveGame() {
  if (app.mode === 'host') app.room?.close();
  if (app.mode === 'guest') app.room?.leave();
  toMenu();
}
const joinLink = () => `${location.origin}${location.pathname}?room=${app.code}`;
function share() {
  const msg = `Come play ${GAMES[app.game].name} in Game Night. Room code ${app.code}`;
  if (navigator.share) navigator.share({ title: 'Game Night', text: msg, url: joinLink() }).catch(() => {});
  else navigator.clipboard?.writeText(`${msg}: ${joinLink()}`).then(() => { $('shareBtn').textContent = 'Link copied'; setTimeout(() => { $('shareBtn').textContent = 'Share the room'; }, 2000); }, () => {});
}
// Your move: the host's game takes it straight away; a guest sends it to the host.
function send(move) {
  if (app.mode === 'guest') app.room.move(move);
  else if (app.T && !app.T.act(mySeat(), move)) sfx.no();
}

// ---------- Game over ----------
function showOver(v) {
  const G = GAMES[v.game];
  if (!inGame() || app.view?.gid !== v.gid) return;
  // Points are each row's last cell. Everyone tied for first wins; nobody wins if nobody scored.
  const pts = seat => v.over.rows.find(r => r.seat === seat)?.cells.at(-1) ?? 0, top = pts(v.over.places[0]), tops = v.over.places.filter(i => pts(i) === top);
  const place = v.me < 0 ? 0 : 1 + v.over.places.filter(i => pts(i) > pts(v.me)).length, won = place === 1 && top > 0;
  const drew = v.over.teams && new Set(tops.map(i => v.over.rows.find(r => r.seat === i).cells[0])).size > 1; // (both teams on the same points)
  $('overTitle').textContent = !(top > 0) ? 'NOBODY SCORED!' : drew ? "IT'S A TIE!" : v.me < 0 ? (v.over.teams && top > 0 ? `${v.over.rows.find(r => r.seat === tops[0]).cells[0].toUpperCase()} TEAM WINS!` : tops.length > 1 ? "IT'S A TIE!" : `${v.players[tops[0]].name.toUpperCase()} WINS!`)
    : won ? (v.over.teams ? 'YOUR TEAM WINS!' : tops.length > 1 ? 'TIED FOR 1ST!' : 'YOU WIN!') : v.over.teams ? 'THE OTHER TEAM WINS' : `${ordinal(place).toUpperCase()} PLACE`;
  const t = $('overTable');
  t.replaceChildren();
  const head = document.createElement('tr');
  for (const h of ['', ...v.over.head]) head.append(text('th', '', h));
  t.append(head);
  for (const r of v.over.rows) {
    const tr = document.createElement('tr');
    if (r.seat === v.me) tr.className = 'me';
    tr.append(text('td', '', v.players[r.seat].name));
    for (const c of r.cells) tr.append(text('td', '', String(c)));
    t.append(tr);
  }
  $('overNote').textContent = v.over.note ?? '';
  let score = null;
  if (won && v.me >= 0) { save[`w_${v.game}`] = (save[`w_${v.game}`] || 0) + 1; score = save[`w_${v.game}`]; }
  $('overWins').textContent = v.me < 0 ? '' : `${G.name} games won: ${save[`w_${v.game}`] || 0}`;
  store.set('party-save', save);
  if (won || v.me < 0) { sfx.win(); confetti(); }
  const guest = app.mode === 'guest';
  $('againBtn').hidden = guest;
  $('otherCatBtn').hidden = true;
  $('overWait').hidden = !guest;
  $('overMenu').textContent = guest ? 'Leave room' : 'Back to the room';
  $('overRank').textContent = '';
  showScreen('over');
  if (score != null) postScore(v.game, score);
}
async function postScore(mode, score) {
  if (!account.user) return;
  $('overRank').textContent = 'Posting...';
  if (score > (save[`posted_${mode}`] || 0)) { save[`posted_${mode}`] = score; store.set('party-save', save); }
  const ok = await account.post(score, mode);
  syncSave();
  if (!ok) { $('overRank').textContent = "Offline: it'll post next time you're connected."; return; }
  const me = await account.standing(mode);
  if (!$('over').hidden) $('overRank').textContent = me ? `Leaderboard: #${me.rank} of ${me.of}` : '';
}

// ---------- Accounts and the leaderboard ----------
let syncedFor = null;
const account = createArcade('html-party-lime', acct => {
  const inn = !!acct.user;
  for (const el of document.querySelectorAll('.signin')) el.hidden = inn || !acct.online;
  for (const el of document.querySelectorAll('.acct')) el.hidden = !inn;
  for (const el of document.querySelectorAll('.acctName')) el.textContent = acct.name ?? ''; // player input: text only
  $('nameRow').hidden = $('nameInput').hidden = inn;
  if (inn) $('lobbyNameRow').hidden = true;
  $('nameNote').textContent = inn ? 'In rooms you use your leaderboard name.' : 'Shown to the others in a room.';
  if (inn && syncedFor !== acct.user.id) { syncedFor = acct.user.id; syncSave(); }
});
async function syncSave() {
  save = await account.sync(save, mergeMax);
  store.set('party-save', save);
  for (const mode of LIVE) {
    const best = mode === 'headsup' ? save.heads || 0 : save[`w_${mode}`] || 0;
    if (best > (save[`posted_${mode}`] || 0)) { save[`posted_${mode}`] = best; account.post(best, mode); }
  }
  store.set('party-save', save);
  updateMain();
}
let boardMode = 'headsup';
async function openBoard(mode = boardMode) {
  boardMode = mode;
  if ($('board').hidden) showScreen('board', true);
  $('boardTabs').replaceChildren(...LIVE.map(g => { const b = text('button', g === mode ? 'on' : '', GAMES[g].name); b.dataset.board = g; return b; }));
  $('boardWhat').textContent = BOARD_WHAT[mode];
  $('boardList').replaceChildren();
  $('boardYou').textContent = 'Loading...';
  const [rows, me] = await Promise.all([account.top(mode), account.standing(mode)]);
  if ($('board').hidden || boardMode !== mode) return;
  if (!rows) { $('boardYou').textContent = "Couldn't load the leaderboard. Check your connection."; return; }
  $('boardList').replaceChildren(...rows.map((r, i) => {
    const li = document.createElement('li');
    if (r.me) li.className = 'me';
    li.append(text('span', 'r', String(i + 1)), text('span', 'n', r.name), text('span', 's', r.score.toLocaleString())); // names: text only
    return li;
  }));
  $('boardYou').textContent = !rows.length ? 'No one on this board yet. Be the first!' : me && !rows.some(r => r.me) ? `You: #${me.rank} of ${me.of} · ${me.score}` : account.user ? '' : 'Sign in (in Settings) to join the board.';
}
async function signIn() {
  const msg = document.querySelector('.acctMsg');
  msg.hidden = true;
  if (!(await account.signIn())) { msg.textContent = "Can't reach sign-in right now. Check your connection."; msg.hidden = false; }
}
function openName() { showScreen('nameScreen', true); $('acctNameInput').value = account.name ?? ''; $('acctNameErr').textContent = ''; }
async function saveName() { const err = await account.rename($('acctNameInput').value); if (err) $('acctNameErr').textContent = err; else back(); }

// ---------- Input ----------
function pause() {
  if (!inGame() || !$('ui').hidden) return;
  $('quitBtn').textContent = 'Leave the game';
  $('quitBtn').dataset.armed = '';
  $('pauseNote').textContent = app.mode === 'heads' ? '' : 'The game keeps going while this menu is open.';
  $('skipBtn').hidden = !(app.mode === 'host' && app.T && (app.T.factor === 0 || app.T.state.untimed));
  showScreen('pause');
}
function resume() { showScreen(null); }
$('ui').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.game) return openSetup(b.dataset.game);
  if (b.dataset.length) { app.length = b.dataset.length; store.set('party-length', app.length); return openSetup(); }
  if (b.dataset.board) return openBoard(b.dataset.board);
  if (b.dataset.drop != null) { app.seats.splice(+b.dataset.drop, 1); return seatsChanged(); }
  const a = b.dataset.action;
  if (a === 'play') openGames();
  else if (a === 'join') { showScreen('join', true); $('joinErr').textContent = ''; $('codeInput').focus({ preventScroll: true }); }
  else if (a === 'joinGo') joinGo();
  else if (a === 'host') startHost(false);
  else if (a === 'hostScreen') startHost(true);
  else if (a === 'heads') headsStart();
  else if (a === 'rules') openRules();
  else if (a === 'settings') showScreen('settings', true);
  else if (a === 'board') openBoard();
  else if (a === 'back') back();
  else if (a === 'share') share();
  else if (a === 'addBot') { app.seats.push({ name: botName(app.seats), kind: 'bot' }); seatsChanged(); }
  else if (a === 'deal') deal();
  else if (a === 'leave') leaveGame();
  else if (a === 'resume') resume();
  else if (a === 'skip') { app.T?.skip(); resume(); }
  else if (a === 'quit') { // a second tap to be sure
    if (app.mode === 'heads' || b.dataset.armed) leaveGame();
    else { b.dataset.armed = '1'; b.textContent = app.mode === 'host' ? 'Tap again: this ends the game for everyone' : 'Tap again to leave'; }
  } else if (a === 'again') { if (app.mode === 'heads') headsStart(); else deal(); }
  else if (a === 'otherCat') { $('heads').hidden = true; app.mode = null; openSetup('headsup'); showScreen('setup'); }
  else if (a === 'menu') { if (app.mode === 'host') backToRoom(); else leaveGame(); }
  else if (a === 'signin') signIn();
  else if (a === 'signout') account.signOut();
  else if (a === 'rename') openName();
  else if (a === 'saveName') saveName();
});
$('codeInput').addEventListener('input', e => { e.target.value = cleanCode(e.target.value); });
$('codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') joinGo(); });
$('optRows').addEventListener('change', e => {
  const all = store.get('party-opts', {});
  all[app.game] = { ...gameOpts(), [e.target.dataset.opt]: e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value) };
  store.set('party-opts', all);
  if (GAMES[app.game].local) headsCats();
});
$('acctNameInput').addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });
$('lobbyNameInput').addEventListener('input', e => { clearTimeout(nameWait); nameWait = setTimeout(() => setMyName(e.target.value), 500); });
$('lobbyNameInput').addEventListener('change', e => { setMyName(e.target.value); e.target.value = localName; });
$('lobbyNameInput').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('nameInput').addEventListener('change', e => {
  const n = e.target.value.trim().replace(/\s+/g, ' ').slice(0, 16);
  if (n) { localName = n; store.set('party-name', n); }
  e.target.value = localName;
});
$('sound').addEventListener('change', e => { settings.sound = e.target.checked; store.set('party-sound', settings.sound); });
$('flipTilt').addEventListener('change', e => { settings.flipTilt = e.target.checked; store.set('party-fliptilt', settings.flipTilt); });
$('bannerBtn').addEventListener('click', () => { if ($('bannerBtn').textContent === 'OK') banner(null); else leaveGame(); });
$('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); pause(); }); // (acts as the finger lands)
$('pauseBtn').addEventListener('click', e => { if (e.detail === 0) pause(); }); // (the keyboard)
addEventListener('keydown', e => {
  if (e.key === 'Escape' && inGame() && e.target.tagName !== 'INPUT') { if ($('ui').hidden) pause(); else if (!$('pause').hidden) resume(); }
});

// ---------- Start ----------
$('sound').checked = settings.sound;
$('flipTilt').checked = settings.flipTilt;
$('nameInput').value = localName;
updateMain();
showScreen('main');
{
  const code = cleanCode(new URLSearchParams(location.search).get('room') ?? '');
  if (code.length === 4) { showScreen('join', true); $('codeInput').value = code; }
}
window.lime = { app, send, render: v => render(v), GAMES }; // (for the playtest)

// Phones dim and lock after half a minute untouched: keep the screen on during a game (Charades, a long drawing).
let awake = null;
async function keepAwake() {
  if (document.hidden || $('party').hidden || !navigator.wakeLock || (awake && !awake.released)) return;
  try { awake = await navigator.wakeLock.request('screen'); if ($('party').hidden) letSleep(); } catch {} // (battery saver says no)
}
function letSleep() { awake?.release().catch(() => {}); awake = null; }
new MutationObserver(() => ($('party').hidden ? letSleep() : keepAwake())).observe($('party'), { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('visibilitychange', keepAwake);
