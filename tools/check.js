// Quick rules check for Party Lime, no browser: loads the game's plain scripts in Node (in page order, so they share
// globals as in the browser), then has stand-in players play whole games of each room game, checking that secrets
// stay secret (the imposter never sees the word, nobody sees their own Who Am I word, the big screen sees nobody's,
// Picong answers stay nameless until the reveal), plus the text filter and answer matching by hand.
// Run from the game folder: node tools/check.js [games]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
for (const f of ['core', 'table', 'content', 'imposter', 'whoami', 'picong']) vm.runInThisContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), { filename: f + '.js' });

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
check('matching: case, accents, "the" and small typos', sameAnswer('the hulk', 'The Hulk|Hulk') && sameAnswer('beyonce', 'Beyoncé|Beyonce') && sameAnswer('Machel Montanno', 'Machel Montano|Machel') && !sameAnswer('cat', 'Bat'));
check('content: every category has words, every word list is clean of repeats', CATEGORIES.every(c => c.words.length >= 20 && new Set(c.words).size === c.words.length), CATEGORIES.filter(c => new Set(c.words).size !== c.words.length).map(c => c.name).join());
check('content: enough prompts for a full Picong game of 8', PROMPTS.length >= 8 * 2 + 1 && new Set(PROMPTS).size === PROMPTS.length);

// ---------- Whole games ----------
const secretsLeak = T => {
  const s = T.state, g = T.G.id;
  for (let me = -1; me < s.names.length; me++) {
    const v = JSON.stringify(T.view(me));
    if (g === 'imposter' && s.phase !== 'result' && s.phase !== 'done' && (me === s.imp || me === -1) && v.toLowerCase().includes(`"${shown(s.word).toLowerCase()}"`)) return `seat ${me} sees the word in ${s.phase}`;
    if (g === 'whoami') for (let k = 0; k < s.names.length; k++) if (!s.solved[k] && (k === me || me === -1) && v.includes(`"text":"${shown(s.words[k])}"`)) return `seat ${me} sees ${k}'s word`;
    if (g === 'picong' && s.phase === 'vote' && JSON.parse(v).stage.some(b => b.items?.some(it => it.seat != null))) return 'names shown before the reveal';
  }
  return null;
};
for (const g of ['imposter', 'whoami', 'picong']) for (const n of [3, 5, 8]) {
  let err = null, leak = null, moves = 0;
  const won = Array(n).fill(0);
  for (let m = 0; m < N && !err; m++) {
    const T = createTable(g, Array.from({ length: n }, (_, i) => ({ name: `P${i}`, kind: 'bot' })), { rnd: seeded(m * 13 + n), length: m % 2 ? 'short' : 'standard', adults: m % 3 === 0 });
    try { moves += playOut(T, 20000, T => { leak ??= secretsLeak(T); }); } catch (e) { err = e.message; }
    if (!err && !T.state.over) err = 'never finished';
    if (T.state.over) { won[T.state.over.places[0]]++; if (new Set(T.state.over.places).size !== n) err = `places ${T.state.over.places}`; }
  }
  check(`${g} with ${n}: ${N} games finish`, !err, err ?? `${Math.round(moves / N)} moves, wins by seat ${won.join('/')}`);
  check(`${g} with ${n}: secrets stay secret`, !leak, leak ?? '');
}
// The countdowns: nobody does anything and every game still ends.
for (const g of ['imposter', 'whoami', 'picong']) {
  const T = createTable(g, ['A', 'B', 'C', 'D'].map(name => ({ name, kind: 'bot' })), { rnd: seeded(5), length: 'short' });
  let k = 0;
  while (!T.state.over && k++ < 500) { if (T.state.auto == null) break; T.G.advance(T.state); }
  check(`${g}: ends on its own when nobody plays`, !!T.state.over, `phase ${T.state.phase}`);
}
console.log(failures ? `${failures} check(s) FAILED` : 'All checks passed');
process.exit(failures ? 1 : 0);
