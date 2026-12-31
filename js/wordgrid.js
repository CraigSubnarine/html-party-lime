// Word Grid (a word hunt on 16 letters, like Boggle). Everyone hunts the same board at once: words run through touching
// letters, no letter twice. When the time is up, words that only you found score; a word two players found cancels out
// (or not: a room setting). Words are checked against words/en.txt, which only the host's device loads, when the game
// starts (GAMES.wordgrid.load). It's the public domain ENABLE list, 3 to 10 letters, without slurs.
// A word with a + after it is an everyday one (from the MIT licensed wordlist-english): those are the ones the game talks about.
let WG_WORDS = null, WG_COMMON = null; // Sets, once loaded
function wgLoad(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  WG_COMMON = new Set(lines.filter(w => w.endsWith('+')).map(w => w.slice(0, -1)));
  WG_WORDS = new Set(lines.map(w => (w.endsWith('+') ? w.slice(0, -1) : w)));
}
const WG_LETTERS = 'EEEEEEEEEEETTTTTTTAAAAAAAAOOOOOOOIIIIIINNNNNNSSSSSSHHHHRRRRRRDDDDLLLLLCCCUUUMMMWWFFGGGYYPPPBBVKJXQZ';
const wgPoints = w => (w.length >= 8 ? 1100 : [0, 0, 0, 100, 100, 200, 300, 500][w.length]);

GAMES.wordgrid = {
  id: 'wordgrid', name: 'Word Grid', min: 2, max: 10,
  blurb: 'Hunt for words in the same 16 letters. Like Boggle.',
  lengths: { short: '2 boards', standard: '4 boards' },
  options: [{ id: 'shared', label: 'Words others found still score', on: false }],
  rules: [
    'Everyone gets the <b>same 16 letters</b> for two minutes. Find words of <b>3 letters or more</b>.',
    'Drag across letters that <b>touch</b>, corners count. You can also tap them one by one, or type on a keyboard. No letter twice in a word.',
    'A word <b>someone else found too</b> scores nothing (the host can change that).',
    '3 or 4 letters: 100 points. 5: 200. 6: 300. 7: 500. 8 or more: 1100. Most points wins.',
  ],
  async load() {
    if (WG_WORDS) return;
    const r = await fetch('words/en.txt');
    if (!r.ok) throw new Error('no word list');
    wgLoad(await r.text());
  },
  start(names, opts) {
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 2 : 4, round: 0, scores: names.map(() => 0), shared: !!opts.shared, rnd: opts.rnd ?? rand, auto: null };
    wgRound(s);
    return s;
  },
  waiting(s) {
    return s.names.map((_, i) => i).filter(i => (s.phase === 'hunt' ? !s.done[i] : s.phase === 'reveal' && !s.ready[i]));
  },
  apply(s, i, m) {
    if (s.phase === 'hunt' && !s.done[i]) {
      if (m.t === 'done') { s.done[i] = true; if (s.done.every(Boolean)) wgScore(s); return true; }
      if (m.t !== 'word') return false;
      const w = String(m.text ?? '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 17), say = (text, ok = false) => { s.note[i] = { text, ok, n: (s.note[i]?.n ?? 0) + 1 }; return true; };
      if (w.length < 3) return say('3 letters or more');
      if (s.found[i].includes(w)) return say(`You have ${w} already`);
      if (!wgPath(s.letters, w)) return say(`${w} isn't on the board`);
      if (!WG_WORDS.has(w)) return say(`${w} isn't in our dictionary`);
      s.found[i].push(w);
      return say(`${w}: ${wgPoints(w)}`, true);
    }
    if (s.phase === 'reveal' && m.t === 'ready' && !s.ready[i]) { s.ready[i] = true; if (s.ready.every(Boolean)) wgRound(s); return true; }
    return false;
  },
  advance(s) { s.auto = null; if (s.phase === 'hunt') wgScore(s); else if (s.phase === 'reveal') wgRound(s); },
  view(s, me) {
    let stage, ctrl = null;
    if (s.phase === 'hunt') {
      const mine = me >= 0 && !s.done[me];
      stage = me < 0 ? [{ k: 'letters', letters: s.letters }, { k: 'prompt', text: 'Find the words!', sub: `${s.total} everyday words are hiding here` }]
        : [{ k: 'words', words: [...s.found[me]].reverse(), note: s.note[me] ?? { text: 'Drag across letters that touch', ok: false, n: 0 } }];
      if (me >= 0) ctrl = mine ? { kind: 'letters', letters: s.letters } : { kind: 'wait', text: 'Finished!' };
    } else {
      const order = s.names.map((_, i) => i).sort((a, b) => s.gain[b] - s.gain[a]), nice = w => clean(w, false);
      stage = [{ k: 'list', title: `${s.total} everyday words were hiding`, items: order.map(i => {
        const best = s.found[i].filter(w => s.shared || !s.twice.has(w)).sort((a, b) => b.length - a.length);
        return { seat: i, text: best.length ? `${best.slice(0, 5).map(nice).join(', ')}${best.length > 5 ? ` and ${best.length - 5} more` : ''}` : s.found[i].length ? 'Only words others found too' : 'No words', tag: `+${s.gain[i]}`, win: s.gain[i] > 0 && s.gain[i] === s.gain[order[0]] };
      }) }];
      if (!s.shared && s.twice.size) stage.push({ k: 'prompt', small: true, text: 'Cancelled out', sub: [...s.twice].sort((a, b) => b.length - a.length).slice(0, 8).map(nice).join(', ') });
      if (s.missed.length) stage.push({ k: 'prompt', small: true, text: 'Nobody found', sub: s.missed.join(', ') });
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next board', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Board ${s.round} of ${s.rounds}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'reveal' ? (s.gain[i] ? `+${s.gain[i]}` : '') : s.done?.[i] ? 'Done' : '' })),
      secret: null, stage, ctrl,
      intro: { key: s.round, text: `Board ${s.round}`, sub: 'Find words of 3 letters or more' },
    };
  },
  bot(s, i) {
    if (s.phase === 'reveal') return { t: 'ready' };
    if (s.found[i].length >= 6 || s.rnd() < 0.15) return { t: 'done' };
    return { t: 'word', text: pick(s.all, s.rnd) ?? 'zzz' };
  },
};

const wgTouch = (a, b) => a !== b && Math.abs((a % 4) - (b % 4)) < 2 && Math.abs((a >> 2) - (b >> 2)) < 2;
// The tiles that spell a word, in order, or null. (The Q tile is Qu.)
function wgPath(letters, word) {
  const go = (at, path) => {
    if (at === word.length) return path;
    for (let k = 0; k < 16; k++) {
      const t = letters[k].toLowerCase();
      if (!word.startsWith(t, at) || path.includes(k) || (path.length && !wgTouch(path.at(-1), k))) continue;
      const all = go(at + t.length, [...path, k]);
      if (all) return all;
    }
    return null;
  };
  return word ? go(0, []) : null;
}
// Every word on a board: first the words whose letters are all there (quick), then the ones that really run through it.
function wgAll(letters) {
  const bit = ch => 1 << (ch.charCodeAt(0) - 97), have = letters.join('').toLowerCase().split('').reduce((m, ch) => m | bit(ch), 0), out = [];
  for (const w of WG_WORDS) {
    let ok = true;
    for (let k = 0; k < w.length && ok; k++) ok = !!(have & bit(w[k]));
    if (ok && wgPath(letters, w)) out.push(w);
  }
  return out;
}
// A board worth playing: 4 to 7 vowels, plenty of words and a long one. The best of a few tries.
function wgBoard(rnd) {
  let best = null;
  for (let k = 0; k < 12; k++) {
    let letters, vowels;
    do {
      letters = Array.from({ length: 16 }, () => { const l = pick(WG_LETTERS, rnd); return l === 'Q' ? 'Qu' : l; });
      vowels = letters.filter(l => 'AEIOU'.includes(l)).length;
    } while (vowels < 4 || vowels > 7 || letters.some(l => letters.filter(x => x === l).length > 3));
    const all = wgAll(letters);
    const easy = all.filter(w => WG_COMMON.has(w));
    if (!best || easy.length > best.easy) best = { letters, all, easy: easy.length };
    if (easy.length >= 60 && easy.some(w => w.length >= 6)) break;
  }
  return best;
}
function wgRound(s) {
  s.auto = null;
  if (s.round >= s.rounds) {
    const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
    s.phase = 'done';
    s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
    return;
  }
  s.round++;
  const { letters, all } = wgBoard(s.rnd);
  Object.assign(s, { letters, all, total: all.filter(w => WG_COMMON.has(w)).length, found: s.names.map(() => []), note: s.names.map(() => null), done: s.names.map(() => false), ready: s.names.map(() => false), gain: s.names.map(() => 0), phase: 'hunt' });
  countdown(s, 120000);
}
function wgScore(s) {
  const count = {};
  for (const w of s.found.flat()) count[w] = (count[w] ?? 0) + 1;
  s.twice = new Set(Object.keys(count).filter(w => count[w] > 1));
  s.found.forEach((words, i) => { s.gain[i] = words.filter(w => s.shared || !s.twice.has(w)).reduce((a, w) => a + wgPoints(w), 0); s.scores[i] += s.gain[i]; });
  s.missed = s.all.filter(w => WG_COMMON.has(w) && !count[w] && clean(w, false) === w).sort((a, b) => b.length - a.length).slice(0, 5);
  s.phase = 'reveal';
  countdown(s, 25000);
}
