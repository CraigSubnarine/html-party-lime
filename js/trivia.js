// Trivia race: a general knowledge question with four answers, everyone at once. 500 points for a right answer, plus a
// speed bonus: 500 to the first right answer, 400 to the second, and so on.
// The questions are in trivia-questions.js; capitals and chemical symbols are made into questions here.
const TRIVIA_SETS = (() => {
  const sets = Object.values(TRIVIA_TEXT).map(t => t.split('\n').map(l => l.split('|')));
  const pairs = list => list.split(',').map(p => p.split(':'));
  // Three wrong answers from the same list, the same ones every time.
  const quiz = (list, ask) => list.map(([a, b], i) => [ask(a), b, ...[1, 2, 3].map(k => list[(i + k * Math.floor(list.length / 4)) % list.length][1])]);
  return [...sets, TRIVIA_CAPITALS.flatMap(r => quiz(pairs(r), c => `What is the capital of ${c}?`)), quiz(pairs(TRIVIA_SYMBOLS), e => `What is the chemical symbol for ${e.toLowerCase()}?`)];
})();
const TRIVIA = TRIVIA_SETS.flat();

// The order questions come in (the next one is at the end): the subjects take turns, so no game is all one thing, and
// questions this phone has had recently wait until the fresh ones run out.
function tvDeck(seen, rnd) {
  const old = new Set(seen), order = [];
  const sets = TRIVIA_SETS.map(set => shuffle(set.filter(q => !old.has(q[0])), rnd));
  while (sets.some(x => x.length)) for (const set of shuffle([...sets], rnd)) if (set.length) order.push(set.pop());
  return [...shuffle(TRIVIA.filter(q => old.has(q[0])), rnd), ...order.reverse()];
}

// Each of the four answers has its own colour and shape, so you can find it at a glance.
const TV_MARKS = ['▲', '◆', '●', '■'];

GAMES.trivia = {
  id: 'trivia', name: 'Trivia race', min: 2, max: 10,
  blurb: 'Quick-fire general knowledge. Right answers score, fast ones score more.',
  lengths: { short: '8 questions', standard: '15 questions' },
  rules: [
    'Everyone gets the same question with <b>four answers</b> on their phone. You get one pick.',
    'A right answer is <b>500 points</b>, plus a speed bonus: 500 for the first right answer, 400 for the second, and so on.',
    'Most points at the end wins.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand;
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 8 : 15, round: 0, scores: names.map(() => 0), rnd, deck: tvDeck(opts.seen ?? [], rnd), auto: null };
    s.used = s.deck.slice(-s.rounds).map(q => q[0]); // (remembered by the host's phone)
    tvRound(s);
    return s;
  },
  waiting(s) {
    const all = s.names.map((_, i) => i);
    if (s.phase === 'ask') return all.filter(i => s.picks[i] == null);
    if (s.phase === 'reveal') return all.filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'ask' && m.t === 'pick' && s.picks[i] == null && Number.isInteger(m.i) && s.options[m.i] != null) {
      s.picks[i] = m.i;
      if (m.i === s.right) s.gain[i] = 500 + Math.max(0, 500 - 100 * s.order++);
      if (s.picks.every(p => p != null)) tvReveal(s);
      return true;
    }
    if (s.phase === 'reveal' && m.t === 'ready') {
      s.ready[i] = true;
      if (s.ready.every(Boolean)) tvRound(s);
      return true;
    }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'ask') tvReveal(s);
    else if (s.phase === 'reveal') tvRound(s);
  },
  view(s, me) {
    const reveal = s.phase === 'reveal';
    let stage, ctrl = null;
    if (!reveal) {
      stage = [{ k: 'prompt', text: s.q, sub: '' }, ...(me < 0 ? [{ k: 'list', items: s.options.map((o, k) => ({ text: `${TV_MARKS[k]} ${o}` })) }] : [])];
      if (me >= 0) ctrl = s.picks[me] != null ? { kind: 'wait', text: 'Locked in!' } : { kind: 'choose', t: 'pick', field: 'i', options: s.options.map((label, value) => ({ label, value, mark: TV_MARKS[value], tone: `a${value}` })) };
    } else {
      const mine = me >= 0 ? (s.picks[me] === s.right ? { head: 'CORRECT!', tone: 'yes' } : { head: s.picks[me] == null ? 'TOO SLOW!' : 'WRONG!', tone: 'no' }) : { head: s.options[s.right], tone: 'yes' };
      stage = me >= 0 ? [{ k: 'tally', ...mine, items: [] }, { k: 'prompt', small: true, text: 'The answer', sub: s.options[s.right] }, tvStandings(s, me)] : [{ k: 'prompt', text: s.q, sub: '' }, { k: 'tally', ...mine, items: s.options.map((o, k) => ({ label: `${TV_MARKS[k]} ${o}${k === s.right ? ' ✓' : ''}`, tone: `a${k}${k === s.right ? ' right' : ''}`, n: s.picks.filter(p => p === k).length, names: s.names.filter((_, v) => s.picks[v] === k) })) }, tvStandings(s, me)];
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next question', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Question ${s.round} of ${s.rounds}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: reveal && s.gain[i] ? `+${s.gain[i]}` : '' })),
      secret: null, stage, ctrl,
      intro: reveal ? null : { key: s.round, text: s.round === s.rounds ? 'Last question!' : `Question ${s.round}`, quick: true },
    };
  },
  bot(s) {
    if (s.phase === 'ask') return { t: 'pick', i: s.rnd() < 0.5 ? s.right : Math.floor(s.rnd() * 4) };
    return { t: 'ready' };
  },
};

// Where everyone stands, between questions: the top five, and you if you're further down.
function tvStandings(s, me) {
  const all = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  const place = i => 1 + all.filter(j => s.scores[j] > s.scores[i]).length; // (equal scores share a place)
  return { k: 'list', title: 'Standings', standings: true, items: all.filter((i, k) => k < 5 || i === me).map(i => ({ text: `${place(i)}. ${i === me ? 'You' : s.names[i]}`, tag: `${s.scores[i]}${s.gain[i] ? ` (+${s.gain[i]})` : ''}`, hl: i === me })) };
}
function tvRound(s) {
  s.auto = null;
  if (s.round >= s.rounds) {
    const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
    s.phase = 'done';
    s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
    return;
  }
  s.round++;
  const [q, answer, ...wrong] = s.deck.pop();
  s.q = q;
  s.options = shuffle([answer, ...wrong], s.rnd);
  s.right = s.options.indexOf(answer);
  s.picks = s.names.map(() => null);
  s.ready = s.names.map(() => false);
  s.gain = s.names.map(() => 0);
  s.order = 0;
  s.phase = 'ask';
  countdown(s, 20000);
}
// The points from tvRound's picks are added once, when the answer is shown.
function tvReveal(s) {
  s.gain.forEach((g, i) => { s.scores[i] += g; });
  s.phase = 'reveal';
  countdown(s, 10000); // (time to see the standings)
}
