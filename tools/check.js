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
for (const f of ['core', 'table', 'content', 'imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia-questions', 'trivia', 'sketch', 'wordgrid', 'categories', 'charades']) vm.runInThisContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), { filename: f + '.js' });

wgLoad(fs.readFileSync(path.join(root, 'words', 'en.txt'), 'utf8'));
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
  ...PC_SAMPLES, ...CM_GUESSES, ...SG_WORDS, ...SK_WORDS, ...CH_WORDS.map(w => w.word), ...CT_CATEGORIES, ...BLUFFS.flat(), ...TRIVIA.flat(), ...Object.values(GAMES).flatMap(G => [G.name, G.blurb, ...G.rules, ...Object.values(G.lengths)])];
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
    if (g === 'sketch' && s.phase === 'draw' && me !== s.artist && s.gain[me] == null && new RegExp(`\\b${s.word}\\b`, 'i').test(v)) return `seat ${me} sees the word`;
    if (g === 'charades' && s.phase === 'act' && me !== s.actor && v.includes(`"${s.card.word}"`)) return `seat ${me} sees the word`;
    if (g === 'wordgrid' && s.phase === 'hunt') { const seen = JSON.parse(v).stage.find(b => b.words)?.words ?? []; if (seen.some(w => !s.found[me].includes(w))) return `seat ${me} sees other players' words`; }
    if (g === 'categories' && s.phase === 'fill' && s.answers.some((a, k) => k !== me && a?.some(x => x && v.includes(`"${x}"`)))) return `seat ${me} sees answers early`;
    if (g === 'commess' && CM_TIME[s.phase] && JSON.parse(v).stage.filter(b => b.k === 'page').length > (me < 0 ? 0 : 1)) return `seat ${me} sees other pages in ${s.phase}`;
  }
  return null;
};
for (const g of ['imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia', 'sketch', 'wordgrid', 'categories', 'charades']) for (const n of g === 'signals' || g === 'charades' ? [4, 5, 8, 10] : [3, 5, 8, 10]) {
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
for (const g of ['imposter', 'whoami', 'picong', 'commess', 'signals', 'bluff', 'trivia', 'sketch', 'wordgrid', 'categories', 'charades']) {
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
// ---------- Quick Sketch, Word Grid and Categories by hand ----------
{
  const me = n => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'me' }));
  check('sketch: enough words, no repeats', SK_WORDS.length >= 200 && new Set(SK_WORDS).size === SK_WORDS.length, String(SK_WORDS.length));
  let T = createTable('sketch', me(4), { rnd: seeded(2), length: 'short' }), s = T.state;
  const a = s.artist, [x, y, z] = [0, 1, 2, 3].filter(i => i !== a);
  check('sketch: only the artist picks the word', !T.act(x, { t: 'pick', i: 0 }) && T.act(a, { t: 'pick', i: 1 }) && s.phase === 'draw');
  const tick = s.tick, ink = (i, m) => T.act(i, { t: 'ink', turn: s.turn, back: '#ffffff', ...m });
  check('sketch: only the artist draws, and drawing keeps the timer', !ink(x, { at: 0, d: [[0, 1, 1, 1]] }) && ink(a, { at: 0, d: [[0, 1, 1, 1]] }) && ink(a, { at: 0, k0: 4, d: [[0, 1, 9, 9]] }) && s.art.length === 1 && s.art[0].join() === '0,1,1,1,9,9' && s.tick === tick);
  check('sketch: bits that do not fit or are unsafe are refused', !ink(a, { at: 5, d: [[0, 1, 1, 1]] }) && !ink(a, { at: 1, d: [['red', 1, 1, 1]] }) && !ink(a, { at: 0, k0: 99, d: [[0, 1, 9, 9]] }) && !ink(a, { at: 0, d: [], back: 'url(x)' }));
  // Whatever the artist does, the bits rebuild the same drawing on another phone.
  const rnd = seeded(8), far = { art: [], back: '#ffffff' }, now = [];
  let was = [], back = '#ffffff', wasBack = back, ok = true;
  for (let k = 0; k < 400; k++) {
    const r = rnd(), p = () => Math.floor(rnd() * 600);
    if (r < 0.45 && now.length && typeof now.at(-1)[2] !== 'string') now.at(-1).push(p(), p());
    else if (r < 0.6) now.push([k % 9, 1, p(), p()]);
    else if (r < 0.7) now.push([1, 1, 'rect', 0, p(), p(), p(), p()]);
    else if (r < 0.8 && typeof now.at(-1)?.[2] === 'string') now.at(-1)[6] = p();
    else if (r < 0.9) now.pop();
    else if (r < 0.92) now.length = 0;
    else back = r < 0.96 ? '#ff0000' : '#ffffff';
    if (rnd() < 0.5) continue;
    const m = skDiff(was, now, wasBack, back);
    if (m) ok = ok && skInk(far, skDelta({ ...JSON.parse(JSON.stringify(m)), turn: 1 }));
    was = now.map(st => [...st]); wasBack = back;
    ok = ok && JSON.stringify(far) === JSON.stringify({ art: now, back });
  }
  check('sketch: the drawing sent in bits is the same drawing', ok);
  T.act(x, { t: 'guess', text: `a big ${s.word}` }); T.act(y, { t: 'guess', text: 'zzzz' });
  check('sketch: first right guess 500, artist 100, a wrong guess can try again', s.gain[x] === 500 && s.gain[a] === 100 && T.G.waiting(s).includes(y) && !T.G.waiting(s).includes(x));
  T.act(z, { t: 'guess', text: s.word }); T.act(y, { t: 'guess', text: s.word });
  check('sketch: it ends when everyone has it', s.phase === 'reveal' && s.scores[z] === 400 && s.scores[y] === 300 && s.scores[a] === 300);
  const L = ['C', 'A', 'T', 'S', 'Qu', 'I', 'Z', 'E', 'R', 'O', 'N', 'D', 'M', 'U', 'L', 'P'];
  check('word grid: words run through touching letters, none twice, Qu is one tile', wgPath(L, 'cat')?.join() === '0,1,2' && wgPath(L, 'quiz')?.join() === '4,5,6' && !wgPath(L, 'car') && !wgPath(L, 'tat') && wgPath(L, 'cats'));
  check('word grid: a real dictionary, British spelling too', WG_WORDS.size > 100000 && ['colour', 'color', 'favourite', 'quiz'].every(w => WG_WORDS.has(w)) && !WG_WORDS.has('zzz') && WG_COMMON.has('house') && !WG_COMMON.has('aa'));
  const t0 = Date.now(), boards = Array.from({ length: 12 }, (_, k) => wgBoard(seeded(k + 1)));
  check('word grid: every board has plenty of everyday words', boards.every(b => b.easy >= 40), `${boards.map(b => b.easy)} in ${Math.round((Date.now() - t0) / 12)} ms each`);
  for (const shared of [false, true]) {
    T = createTable('wordgrid', me(2), { rnd: seeded(1), length: 'short', shared }); s = T.state; s.letters = L;
    for (const w of ['cat', 'quiz', 'cat', 'zzz', 'car']) T.act(0, { t: 'word', text: w });
    T.act(1, { t: 'word', text: 'CAT' }); T.act(0, { t: 'done' }); T.act(1, { t: 'done' });
    check(`word grid: shared words ${shared ? 'score with the setting on' : 'cancel out'}`, s.found[0].join() === 'cat,quiz' && s.scores.join() === (shared ? '200,100' : '100,0'), s.scores.join());
  }
  check('categories: enough, no repeats', CT_CATEGORIES.length >= CT_SIZE * 8 && new Set(CT_CATEGORIES).size === CT_CATEGORIES.length);
  T = createTable('categories', me(3), { rnd: seeded(1), length: 'short' }); s = T.state; s.letter = 'B';
  T.act(0, { t: 'answers', a: ['The Bat', 'bee', 'bun', 'cat', '', 'bin'] });
  T.act(1, { t: 'answers', a: ['bat!', 'bear', 'bus', 'dog', '', 5] });
  T.act(2, { t: 'answers', a: 'junk' });
  check('categories: a junk form is refused', s.phase === 'fill' && T.act(2, { t: 'answers', a: [] }) && s.phase === 'judge');
  const next = () => { for (const i of [0, 1, 2]) T.act(i, { t: 'ready' }); };
  next(); // 1: the same answer, 50 each
  check('categories: nobody can knock out their own', !T.act(0, { t: 'no', i: 0 }));
  T.act(1, { t: 'no', i: 0 }); T.act(2, { t: 'no', i: 0 }); T.act(2, { t: 'no', i: 1 }); next(); // 2: bee is out, bear stays
  T.act(1, { t: 'no', i: 0 }); T.act(1, { t: 'no', i: 0 }); next(); // 3: a no taken back
  next(); next(); next(); // 4: the wrong letter, 5: empty, 6: bin
  check('categories: 100 alone, 50 shared, out or the wrong letter is nothing', s.phase === 'total' && s.scores.join() === '250,250,0', `${s.phase} ${s.scores}`);
}
// ---------- Charades by hand ----------
{
  const me = n => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'me' }));
  check('charades: enough words, no repeats', CH_WORDS.length >= 200 && new Set(CH_WORDS.map(w => w.word.toLowerCase())).size === CH_WORDS.length, String(CH_WORDS.length));
  const T = createTable('charades', me(5), { rnd: seeded(4), length: 'short' }), s = T.state, turns = [0, 0], acted = new Set();
  const mate = [0, 1, 2, 3, 4].find(i => i !== s.actor && sgTeam(i) === s.team);
  check('charades: only the actor starts and scores', !T.act(mate, { t: 'go' }) && T.act(s.actor, { t: 'go' }) && !T.act(mate, { t: 'got', k: 0 }));
  const tick = s.tick, team = s.team, a = s.actor;
  check('charades: a late double tap counts once, and the clock keeps running', T.act(a, { t: 'got', k: 0 }) && !T.act(a, { t: 'got', k: 0 }) && s.points[team] === 1 && s.points[1 - team] === 0 && s.tick === tick);
  check('charades: three passes, then no more', T.act(a, { t: 'pass', k: 1 }) && T.act(a, { t: 'pass', k: 2 }) && T.act(a, { t: 'pass', k: 3 }) && !T.act(a, { t: 'pass', k: 4 }) && s.points[team] === 1);
  T.G.advance(s);
  check('charades: time up shows the words', s.phase === 'recap' && JSON.stringify(T.view(-1)).includes(s.card.word));
  while (!s.over) { if (s.phase === 'ready') { turns[s.team]++; acted.add(s.actor); } T.G.advance(s); }
  check('charades: uneven teams get the same number of turns, and everyone acts', turns[s.team] + turns[1 - s.team] === 5 && acted.size >= 4 && s.turns === 6, `${turns} ${acted.size}`);
  const U = createTable('charades', me(5), { rnd: seeded(9), length: 'standard' }), u = U.state, count = Array(5).fill(0), by = [0, 0];
  while (!u.over) { if (u.phase === 'ready') { count[u.actor]++; by[u.team]++; } U.G.advance(u); }
  check('charades: a long game: everyone acts at least twice', by[0] === by[1] && Math.min(...count) >= 2, `${count}`);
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
