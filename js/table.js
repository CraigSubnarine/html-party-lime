// Game Night: runs one game in one room. Each game's rules are pure (js/imposter.js, ...):
//   start(names, opts), waiting(s) (who still has to act), apply(s, seat, move) (false if not allowed),
//   advance(s) (a countdown ran out, or a pause ended), view(s, seat) and bot(s, seat) (a stand-in player for tests).
//   Optional: load() (async, before start: the word list), quiet(move) (a move that changes no turn or timer),
//   canAct(s, seat), a move nobody is waited for (a ❤ in Broken Telephone's album).
// view(s, -1) is the big screen: only what the whole room may see. s.auto (ms) asks for advance(s) after that long;
// s.tick changes when a new countdown starts, so a move in the meantime doesn't restart it. s.over ends the game.
//
// A view is { title, players: [{ score, tag, done }], stage: [blocks everyone sees], ctrl: your controls,
// secret: { label, text } only you see, intro }. The screen (js/view.js) knows nothing about the games.
// intro: { key, text, sub, letter, tone, quick } is a title card, played once each time its key changes (a new round or
// turn); letter spins a reel of letters that lands on it.
const GAMES = {};
// A moment worth a call-out (the imposter caught, a LANDSLIDE!). Also carries reactions sent in rooms.
function fx(s, k, text, seat = null, big = false, extra = {}) {
  (s.fx ??= []).push({ id: (s.fxId = (s.fxId ?? 0) + 1), k, text, seat, big, ...extra });
  if (s.fx.length > 12) s.fx.shift();
}
// Starts a countdown of ms (the screen shows it as a bar); advance(s) runs when it ends.
function countdown(s, ms) { s.auto = ms; s.tick = (s.tick ?? 0) + 1; }
const REACT_GAP = 1500;

function createTable(gameId, seats, opts = {}, onChange = () => {}) {
  const G = GAMES[gameId];
  let timer = null, due = 0, tick = null;
  const T = {
    G, seats, // [{ name, kind: 'me' | 'guest' | 'bot', id, away }]
    state: G.start(seats.map(s => s.name), opts),
    paused: false,
    factor: opts.timer ?? 1, // the room's Timer setting: 0.5, 1, 2, or 0 for no time limit on anyone's move
    speed: opts.speed ?? 1, // multiplies every wait (tests: almost 0)
    isBot: i => seats[i].kind === 'bot',
    act(i, move) {
      if (T.state.over || !(G.waiting(T.state).includes(i) || G.canAct?.(T.state, i)) || !G.apply(T.state, i, move)) return false;
      if (G.quiet?.(move)) onChange(T); else changed(); // (drawing as you go: no turn or timer changes)
      return true;
    },
    view(i) {
      const s = T.state, v = G.view(s, i), w = G.waiting(s);
      v.players = (v.players ?? s.names.map(() => ({}))).map((x, k) => ({ ...x, name: seats[k].name, bot: seats[k].kind === 'bot', away: !!seats[k].away, you: k === i, waiting: w.includes(k) }));
      v.me = i;
      v.game = G.id;
      v.results = ['result', 'reveal', 'scores', 'total', 'recap', 'end'].includes(s.phase); // (a pause to look at: who's still to tap Next hardly matters)
      v.over = s.over ?? null;
      v.mine = w.includes(i);
      v.fx = (s.fx ?? []).slice(-8);
      v.timer = s.auto != null && due ? { left: Math.max(0, due - Date.now()), total: length() } : null;
      v.step = `${s.round ?? 0}.${s.phase}.${s.tick ?? 0}`; // changes when the game moves on (the screen resets its inputs)
      return v;
    },
    pump,
    // The host moves the game on (what the countdown would have done): for rooms with no timer.
    skip() { if (!T.state.over && T.state.auto != null) { G.advance(T.state); changed(); } },
    react(i, r) {
      const now = Date.now();
      if (!Number.isInteger(r) || r < 0 || r > 40 || now - (T.lastReact[i] ?? 0) < REACT_GAP) return;
      T.lastReact[i] = now;
      fx(T.state, 'react', '', i, false, { r });
      onChange(T);
    },
    lastReact: {},
    stop() { clearTimeout(timer); T.paused = true; },
    resume() { T.paused = false; pump(); },
  };
  function changed() { arm(); onChange(T); pump(); } // (armed first, so the screens get the new countdown's time)
  function arm() { const s = T.state; if (s.auto != null && s.tick !== tick && !s.over) { tick = s.tick; due = length() ? Date.now() + length() : 0; } else if (s.auto == null) { tick = null; due = 0; } }
  // How long this countdown runs. The Timer setting only changes the ones someone has to act in; a pause to show a
  // result always ends by itself. 0: no limit.
  function length() { const s = T.state; return s.auto * T.speed * (G.waiting(s).length ? (s.untimed ? 0 : T.factor) : 1); }
  // One timer: a stand-in player's move, or the end of the countdown (kept from when it started).
  function pump() {
    clearTimeout(timer);
    const s = T.state;
    if (T.paused || s.over) return;
    arm();
    const b = G.waiting(s).find(T.isBot);
    if (b != null) {
      timer = setTimeout(() => {
        if (T.paused || !G.waiting(T.state).includes(b)) return pump();
        if (G.apply(T.state, b, G.bot(T.state, b))) changed(); else { console.error('bot move refused', G.id, b); pump(); }
      }, (700 + Math.random() * 900) * T.speed);
    } else if (s.auto != null && due) {
      timer = setTimeout(() => { if (T.state.auto != null && T.state.tick === tick) { G.advance(T.state); changed(); } else pump(); }, Math.max(0, due - Date.now()));
    }
  }
  return T;
}

// Plays a whole game with stand-in players and no timers (tools/check.js). Countdowns end at once.
function playOut(T, maxMoves = 20000, onMove = () => {}) {
  let moves = 0;
  while (!T.state.over && moves < maxMoves) {
    const s = T.state, w = T.G.waiting(s);
    if (w.length) {
      const move = T.G.bot(s, w[0]);
      if (!T.G.apply(s, w[0], move)) throw new Error(`${T.G.id}: bot move refused: ${JSON.stringify(move)} in phase ${s.phase}`);
    } else if (s.auto != null) T.G.advance(s);
    else throw new Error(`${T.G.id}: stuck in phase ${s.phase}`);
    moves++;
    onMove(T);
  }
  return moves;
}
