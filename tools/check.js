// Quick rules check for Game Night (folder html-party-lime), no browser: loads the game's plain scripts in Node (in page order, so they share
// globals as in the browser), then has stand-in players play whole games of each room game, checking that secrets
// stay secret (the imposter never sees the word, nobody sees their own Who Am I word, the big screen sees nobody's,
// Punchline answers stay nameless until the reveal, Broken Telephone pages stay off the big screen until the album),
// plus the text filter, answer matching, plain English content, and Broken Telephone's books and drawings by hand.
// Run from the game folder: node tools/check.js [games]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
for (const f of ['core', 'table', 'content', 'imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia-questions', 'trivia']) vm.runInThisContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), { filename: f + '.js' });

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures++;
  if (!ok || process.env.VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
  return ok;
};
const N = Number(process.argv[2]) || 40;

// ---------- Text ----------
check('filter: swearing starred in family mode, kept with the adults pack', clean('what the fuck', false) === 'what the ****' && clean('what the fuck', true) === 'what the fuck');
check('filter: whole words only', clean('assist the class', false) === 'assist the class');
check('filter: slurs starred even with the adults pack', !/nigga/i.test(clean('nigga', true)));
check('matching: case, accents, "the" and small typos', sameAnswer('the hulk', 'The Hulk|Hulk') && sameAnswer('beyonce', 'Beyoncé|Beyonce') && sameAnswer('Leonardo DiCapprio', 'Leonardo DiCaprio|DiCaprio') && !sameAnswer('cat', 'Bat'));
check('content: every category has words, every word list is clean of repeats', CATEGORIES.every(c => c.words.length >= 20 && new Set(c.words).size === c.words.length), CATEGORIES.filter(c => new Set(c.words).size !== c.words.length).map(c => c.name).join());
// Craig (2026-12-21): plain English, no Trini slang or local references, except the opt-in Trinidad & Tobago category.
const LOCAL = /\b(trini\w*|trinidad|tobago|tanty|steups|fete|lime|liming|maxi|soca|doubles|pelau|roti|callaloo|j'ouvert|carnival|panorama|moko|jumbie|picong|commess|mamaguy|yuh|doh|wha|wine|wining|maracas|aloo|pastelle|sorrel|soucouyant|douen|papa bois|anansi|calypso|kaiso|parang|bacchanal|tabanca|ibis|savannah|lara|machel|sparrow|kitchener|steelpan|panman)\b/i;
const texts = [...CATEGORIES.filter(c => c.id !== 'trinidad').flatMap(c => [c.name, ...c.words]), ...WHOAMI, ...WHOAMI_ADULTS, ...PROMPTS, ...PROMPTS_ADULTS, ...COMMESS_STARTS, ...COMMESS_STARTS_ADULTS,
  ...PC_SAMPLES, ...CM_GUESSES, ...SG_WORDS, ...BLUFFS.flat(), ...TRIVIA.flat(), ...Object.values(GAMES).flatMap(G => [G.name, G.blurb, ...G.rules, ...Object.values(G.lengths)])];
check('content: plain English (Trinidad & Tobago only in its own category)', !texts.some(t => LOCAL.test(t)), texts.filter(t => LOCAL.test(t)).slice(0, 5).join(' | '));
check('content: enough prompts for a full Punchline game of 10', PROMPTS.length >= 10 * 2 + 1 && new Set(PROMPTS).size === PROMPTS.length);

// ---------- Whole games ----------
const secretsLeak = T => {
  const s = T.state, g = T.G.id;
  for (let me = -1; me < s.names.length; me++) {
    const v = JSON.stringify(T.view(me));
    if (g === 'imposter' && s.phase !== 'result' && s.phase !== 'done' && (me === s.imp || me === -1) && v.toLowerCase().includes(`"${shown(s.word).toLowerCase()}"`)) return `seat ${me} sees the word in ${s.phase}`;
    if (g === 'whoami') for (let k = 0; k < s.names.length; k++) if (!s.solved[k] && (k === me || me === -1) && v.includes(`"text":"${shown(s.words[k])}"`)) return `seat ${me} sees ${k}'s word`;
    if (g === 'signals' && s.phase !== 'end' && (me < 0 || me !== sgSignaller(s, sgTeam(me))) && JSON.parse(v).stage[1].cells.some(c => !c.open && c.colour != null)) return `seat ${me} sees the key`;
    if (g === 'picong' && s.phase === 'vote' && JSON.parse(v).stage.some(b => b.items?.some(it => it.seat != null))) return 'names shown before the reveal';
    if (g === 'commess' && CM_TIME[s.phase] && JSON.parse(v).stage.filter(b => b.k === 'page').length > (me < 0 ? 0 : 1)) return `seat ${me} sees other pages in ${s.phase}`;
  }
  return null;
};
for (const g of ['imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia']) for (const n of g === 'signals' ? [4, 5, 8, 10] : [3, 5, 8, 10]) {
  let err = null, leak = null, moves = 0;
  const won = Array(n).fill(0);
  for (let m = 0; m < N && !err; m++) {
    const T = createTable(g, Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'bot' })), { rnd: seeded(m * 13 + n), length: m % 2 ? 'short' : 'standard', adults: m % 3 === 0 });
    try { moves += playOut(T, 20000, T => { leak ??= secretsLeak(T); }); } catch (e) { err = e.message; }
    if (!err && !T.state.over) err = 'never finished';
    if (T.state.over) { won[T.state.over.places[0]]++; if (new Set(T.state.over.places).size !== n) err = `places ${T.state.over.places}`; }
    if (g === 'commess' && T.state.over) for (const book of T.state.books) {
      if (new Set(book.map(p => p.by)).size !== T.state.pages) err = `a book with a repeated player: ${book.map(p => p.by)}`;
      if (book.some((p, k) => !!p.d !== (k % 2 === 1))) err = 'pages not words, drawing, words...';
    }
  }
  check(`${g} with ${n}: ${N} games finish`, !err, err ?? `${Math.round(moves / N)} moves, wins by seat ${won.join('/')}`);
  check(`${g} with ${n}: secrets stay secret`, !leak, leak ?? '');
}
// The countdowns: nobody does anything and every game still ends.
for (const g of ['imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia']) {
  const T = createTable(g, ['A', 'B', 'C', 'D'].map(name => ({ name, kind: 'bot' })), { rnd: seeded(5), length: 'short' });
  let k = 0;
  while (!T.state.over && k++ < 500) { if (T.state.auto == null) break; T.G.advance(T.state); }
  check(`${g}: ends on its own when nobody plays`, !!T.state.over, `phase ${T.state.phase}`);
}
// ---------- Secret Signals by hand ----------
{
  check('signals: enough words, no repeats', SG_WORDS.length >= 25 * 3 && new Set(SG_WORDS).size === SG_WORDS.length);
  const T = createTable('signals', ['A', 'B', 'C', 'D'].map(name => ({ name, kind: 'bot' })), { rnd: seeded(3), length: 'short' });
  const s = T.state, t = s.turn, giver = sgSignaller(s, t), guesser = sgGuessers(s, t)[0];
  check('signals: a clue is one word and not on the board', T.act(giver, { t: 'clue', text: s.words[0] }) && s.phase === 'clue' && T.act(giver, { t: 'clue', text: 'two words' }) && s.phase === 'clue' && !T.act(guesser, { t: 'clue', text: 'Zzz' }) && T.act(giver, { t: 'clue', text: 'Zzz' }) && T.act(giver, { t: 'count', n: 2 }));
  const own = s.key.indexOf(t), trap = s.key.indexOf('x');
  check('signals: the first tap suggests, the second opens', T.act(guesser, { t: 'tap', i: own }) && !s.open[own] && T.act(guesser, { t: 'tap', i: own }) && s.open[own] && s.turn === t);
  T.act(guesser, { t: 'tap', i: trap }); T.act(guesser, { t: 'tap', i: trap });
  check('signals: the trap loses the board', s.phase === 'end' && s.winner === 1 - t);
}
// ---------- Bluff, Trivia, unlimited play and the Timer setting by hand ----------
{
  const bots = n => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'bot' }));
  check('content: trivia lines are a question and four different answers', TRIVIA.every(l => l.length === 5 && new Set(l).size === 5) && new Set(TRIVIA.map(l => l[0])).size === TRIVIA.length && TRIVIA.length >= 15);
  check('content: every bluff has one gap and an answer', BLUFFS.length >= 8 && BLUFFS.every(([f, a]) => f.split('___').length === 2 && a));
  check('content: a big trivia pool', TRIVIA.length >= 500, String(TRIVIA.length));
  const first = createTable('trivia', bots(3), { rnd: seeded(7) }).state.used, next = createTable('trivia', bots(3), { rnd: seeded(7), seen: first }).state.used;
  check('trivia: recent questions are not repeated', first.length === 15 && new Set(first).size === 15 && !next.some(q => first.includes(q)));
  let T = createTable('bluff', bots(3), { rnd: seeded(2) }), s = T.state;
  check('bluff: the truth is refused as a bluff', T.act(0, { t: 'fake', text: shown(s.truth) }) && s.fakes[0] == null && s.tooTrue[0] === 1);
  for (const i of [0, 1]) T.act(i, { t: 'fake', text: 'same thing' });
  T.act(2, { t: 'fake', text: 'other' });
  const real = s.options.findIndex(o => !o.by.length), both = s.options.findIndex(o => o.by.length === 2);
  check('bluff: you cannot pick your own', s.options.length === 3 && !T.act(0, { t: 'pick', i: both }));
  T.act(0, { t: 'pick', i: real }); T.act(1, { t: 'pick', i: real }); T.act(2, { t: 'pick', i: both });
  check('bluff: 1000 for the truth, 500 for each player fooled', s.scores.join() === '1500,1500,0', s.scores.join());
  T = createTable('trivia', bots(3), { rnd: seeded(2) }); s = T.state;
  T.act(1, { t: 'pick', i: s.right }); T.act(0, { t: 'pick', i: s.right }); T.act(2, { t: 'pick', i: (s.right + 1) % 4 });
  check('trivia: the faster right answer scores more', s.scores.join() === '900,1000,0', s.scores.join());
  let seenLeft = [];
  T = createTable('trivia', bots(3).map(x => ({ ...x, kind: 'me' })), { rnd: seeded(2), speed: 1 }, t => seenLeft.push(t.view(0).timer?.left));
  T.pump();
  for (const i of [0, 1, 2]) T.act(i, { t: 'pick', i: 0 });
  check('timer: a new countdown is reported with its own time', seenLeft.at(-1) > 9000 && seenLeft.at(-1) <= 10000, String(seenLeft.at(-1)));
  T.stop();
  T = createTable('whoami', bots(3), { rnd: seeded(4), unlimited: true, length: 'short' }); s = T.state;
  check('who am i: the category with most votes is dealt', s.phase === 'pick' && T.act(0, { t: 'pick', c: 'food' }) && T.act(1, { t: 'pick', c: 'food' }) && T.act(2, { t: 'pick', c: 'animals' }) && s.category === 'Food & drink' && s.words.every(w => WHOAMI_SETS.find(c => c.id === 'food').words.includes(w)));
  check('who am i: every category has a word for all ten players', WHOAMI_SETS.every(c => new Set(c.words).size >= 10));
  for (let k = 0; k < 120; k++) { const i = s.turn; T.act(i, { t: 'ask', text: 'Am I?' }); for (const j of T.G.waiting(s)) T.act(j, { t: 'answer', a: 'no' }); T.act(i, { t: 'pass' }); }
  check('who am i: unlimited never runs out of questions', !s.over && s.history[s.turn].length >= 30);
  T = createTable('signals', bots(4), { rnd: seeded(3) }); s = T.state;
  const giver = sgSignaller(s, s.turn);
  check('signals: a board word as a clue is said back, not stuck', T.act(giver, { t: 'clue', text: s.words[0] }) && s.phase === 'clue' && T.view(giver).ctrl.label.includes(s.words[0]));
  T = createTable('imposter', bots(3), { rnd: seeded(1), timer: 0 });
  T.pump();
  check('timer: off means no countdown on a turn', T.view(0).timer == null);
  const turn = T.state.turn; T.skip();
  check('timer: the host can skip', T.state.turn !== turn);
  T.stop();
  T = createTable('imposter', bots(3), { rnd: seeded(1), timer: 2, speed: 1 }); T.seats.forEach(x => { x.kind = 'me'; }); T.pump();
  check('timer: double time doubles it', T.view(0).timer?.total === 90000, JSON.stringify(T.view(0).timer));
  T.stop();
}
// ---------- Broken Telephone by hand ----------
{
  const art = [['bg', '#112233'], ['#ff00aa', 2, 'rect', 1, 10, 10, 200, 200], [-1, 1, 5, 5, 9, 9], [3, 0, 'tri', 0, -5, 999, 30, 30]];
  check('commess: shapes, any colour, background and eraser are kept (on the page)', JSON.stringify(cmStrokes(art)) === JSON.stringify([art[0], art[1], art[2], [3, 0, 'tri', 0, 0, 600, 30, 30]]), JSON.stringify(cmStrokes(art)));
  check('commess: bad colours, backgrounds and shapes are dropped', JSON.stringify(cmStrokes([['bg', 'url(x)'], ['red', 1, 1, 1], ['#12345', 1, 1, 1], [-2, 1, 1, 1], [0, 1, 'star', 1, 1, 1, 2, 2], [0, 1, 'rect', 1, 1, 1]])) === '[]');
  const names = ['A', 'B', 'C'].map(name => ({ name, kind: 'me' }));
  let T = createTable('commess', names, { rnd: seeded(1), drawSecs: 120, typeSecs: 20, timer: 1, speed: 1 });
  T.pump();
  check('commess: the typing time is the setting', T.view(0).timer?.total === 20000, JSON.stringify(T.view(0).timer));
  for (const i of [0, 1, 2]) T.act(i, { t: 'text', text: 'a hat' });
  check('commess: the drawing time is the setting', T.view(0).timer?.total === 120000, JSON.stringify(T.view(0).timer));
  T.stop();
  T = createTable('commess', names, { rnd: seeded(1), drawSecs: 0, typeSecs: 0, speed: 1 });
  T.pump();
  check('commess: no limit means no countdown, and the host can skip', T.view(0).timer == null && T.state.untimed && (T.skip(), T.state.phase === 'draw'));
  T.stop();
}
{
  const junk = cmStrokes([[0, 1, 10, 20, 30, 40], [99, 0, 1, 1], [1, 7, 1, 1], 'x', [2, 0, null, 1e9, -5, 3.6], [3, 2, 5]]);
  check('commess: drawings from guests are made safe', JSON.stringify(junk) === '[[0,1,10,20,30,40],[2,0,0,600,0,4]]', JSON.stringify(junk));
  check('commess: a drawing is capped', cmStrokes([[0, 0, ...Array(2 * CM_MAX + 2).fill(5)]]).length === 0 && cmStrokes(Array.from({ length: 50 }, () => [0, 0, ...Array(200).fill(5)])).reduce((a, st) => a + (st.length - 2) / 2, 0) <= CM_MAX);
  const T = createTable('commess', ['A', 'B', 'C', 'D'].map(name => ({ name, kind: 'bot' })), { rnd: seeded(9), length: 'short' });
  const s = T.state;
  while (s.phase !== 'album') { const w = T.G.waiting(s); if (w.length) T.G.apply(s, w[0], T.G.bot(s, w[0])); else T.G.advance(s); }
  const by = s.books[0][0].by, fans = [0, 1, 2, 3].filter(i => i !== by);
  check("commess: everyone but the page's maker can ❤ it, once", !T.act(by, { t: 'like' }) && fans.every(i => T.act(i, { t: 'like' })) && !T.act(fans[0], { t: 'like' }));
  while (s.phase === 'album') T.G.advance(s);
  check("commess: a book's ❤s become points at its end", s.phase === 'loved' && s.scores[by] === 300 && s.scores.reduce((a, b) => a + b) === 300, `${s.phase} ${s.scores}`);
  check("commess: the big screen can't ❤", !T.G.canAct(s, -1));
}
console.log(failures ? `${failures} check(s) FAILED` : 'All checks passed');
process.exit(failures ? 1 : 0);
