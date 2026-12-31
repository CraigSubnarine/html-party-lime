// Bluff: a strange but true fact with a gap. Everyone makes up an answer to fill it, then picks which of them is the
// real one. 1000 points for finding the truth, 500 for every player your bluff fools. The last question counts double.
const BLUFFS = [
  ['A group of flamingos is called a ___.', 'flamboyance'], ['A group of owls is called a ___.', 'parliament'], ['A group of rhinos is called a ___.', 'crash'],
  ['A group of jellyfish is called a ___.', 'smack'], ['A group of porcupines is called a ___.', 'prickle'], ['A baby puffin is called a ___.', 'puffling'],
  ['A baby hedgehog is called a ___.', 'hoglet'], ['A baby porcupine is called a ___.', 'porcupette'], ['The plastic tip on a shoelace is called an ___.', 'aglet'],
  ['The dot over the letter i is called a ___.', 'tittle'], ['The smell of rain on dry ground is called ___.', 'petrichor'], ['The space between your eyebrows is called the ___.', 'glabella'],
  ['The groove between your nose and top lip is called the ___.', 'philtrum'], ['The pale half-moon at the bottom of a fingernail is called the ___.', 'lunula'],
  ['The formal name for the # symbol is the ___.', 'octothorpe'], ["Scotland's national animal is the ___.", 'unicorn'], ['Wombats leave droppings shaped like ___.', 'cubes|dice'],
  ['Sea otters sometimes hold ___ while they sleep, so they do not drift apart.', 'hands|paws'], ["A shrimp's heart is in its ___.", 'head'], ['An octopus has ___ hearts.', 'three|3'],
  ['Bubble wrap was first meant to be sold as ___.', 'wallpaper'], ['A famous children\'s modelling dough was first made to clean ___.', 'wallpaper|walls'], ['The first webcam was set up to watch a ___.', 'coffee pot'],
  ['Long before video games, Nintendo made ___.', 'playing cards|cards'], ['The man who designed the Pringles can had some of his ashes buried in a ___.', 'Pringles can'],
  ['In Switzerland it is against the law to keep just one ___.', 'guinea pig'], ['Before orange ones became popular, many carrots were ___.', 'purple'],
  ['The first thing ever sold on eBay was a broken ___.', 'laser pointer'], ['In 1932 the Australian army went to war against ___.', 'emus'],
  ['One of the shortest wars in history was between Britain and ___.', 'Zanzibar'], ['Koalas have ___ that look almost exactly like ours.', 'fingerprints'],
  ['To a plant scientist, a banana is a kind of ___.', 'berry'], ['In the 1830s, tomato ketchup was sold as ___.', 'medicine'], ['Some turtles can breathe through their ___.', 'bottoms|butts|bums'],
  ['Some snails can sleep for up to three ___.', 'years'], ['The university of Oxford is older than the ___ Empire.', 'Aztec'], ['Astronauts in space grow a little ___.', 'taller'],
];

GAMES.bluff = {
  id: 'bluff', name: 'Bluff', min: 3, max: 10,
  blurb: 'Make up a fake answer, fool your friends, find the real one.',
  lengths: { short: '5 questions', standard: '8 questions' },
  rules: [
    'A strange but <b>true fact</b> comes up with a gap in it.',
    'Everyone <b>makes up an answer</b> to fill the gap, one that sounds real.',
    'Then all the answers are shown together with the real one. <b>Pick the truth</b> (not your own).',
    '<b>1000 points</b> for finding the truth and <b>500</b> for each player your answer fools. The last question counts double.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand;
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 5 : 8, round: 0, scores: names.map(() => 0), rnd, deck: shuffle([...BLUFFS], rnd), auto: null };
    blRound(s);
    return s;
  },
  waiting(s) {
    const all = s.names.map((_, i) => i);
    if (s.phase === 'write') return all.filter(i => s.fakes[i] == null);
    if (s.phase === 'pick') return all.filter(i => s.picks[i] == null);
    if (s.phase === 'reveal') return all.filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'write' && m.t === 'fake' && s.fakes[i] == null) {
      const text = tidy(m.text, 40);
      if (!text) return false;
      if (sameAnswer(text, s.truth)) { s.tooTrue[i]++; return true; } // (told to make up a different one)
      s.fakes[i] = text;
      if (s.fakes.every(f => f != null)) blOptions(s);
      return true;
    }
    if (s.phase === 'pick' && m.t === 'pick' && s.picks[i] == null) {
      const o = s.options[m.i];
      if (!o || o.by.includes(i)) return false;
      s.picks[i] = m.i;
      if (s.picks.every(p => p != null)) blScore(s);
      return true;
    }
    if (s.phase === 'reveal' && m.t === 'ready') {
      s.ready[i] = true;
      if (s.ready.every(Boolean)) blRound(s);
      return true;
    }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'write') blOptions(s);
    else if (s.phase === 'pick') blScore(s);
    else if (s.phase === 'reveal') blRound(s);
  },
  view(s, me) {
    const name = i => s.names[i], fact = { k: 'prompt', text: s.fact };
    let stage, ctrl = null;
    if (s.phase === 'write') {
      stage = [{ ...fact, sub: me >= 0 && s.fakes[me] != null ? '' : 'Make up an answer that sounds true' }];
      if (me >= 0) ctrl = s.fakes[me] != null ? { kind: 'wait', text: 'Sent!' }
        : { kind: 'write', t: 'fake', label: s.tooTrue[me] ? `That's the real answer! Make up a different one (${s.tooTrue[me]})` : '', placeholder: 'Sounds true...', max: 40, button: 'Send' };
    } else if (s.phase === 'pick') {
      stage = [{ ...fact, sub: 'Which one is true?' }, ...(me >= 0 ? [] : [{ k: 'list', items: s.options.map(o => ({ text: o.text })) }])];
      if (me >= 0) ctrl = s.picks[me] != null ? { kind: 'wait', text: 'Picked!' }
        : { kind: 'choose', t: 'pick', field: 'i', options: s.options.map((o, k) => ({ label: o.text, value: k, by: o.by })).filter(o => !o.by.includes(me)).map(({ label, value }) => ({ label, value })) };
    } else {
      const real = s.options.findIndex(o => !o.by.length), found = s.picks.filter(p => p === real).length;
      stage = [{ k: 'big', text: shown(s.truth), sub: s.fact }, { k: 'tally', head: found ? `${found} found it!` : 'Nobody found it!', tone: found ? 'yes' : 'no', items: s.options.map((o, k) => [o, k]).sort((a, b) => !!a[0].by.length - !!b[0].by.length) /* the truth first */.map(([o, k]) => ({
        label: o.by.length ? `"${o.text}" by ${o.by.map(name).join(' and ')}` : `"${o.text}" TRUE`, tone: o.by.length ? 'plain' : 'yes',
        n: s.picks.filter(p => p === k).length, names: s.names.filter((_, v) => s.picks[v] === k) })).filter(x => x.n) }]; // (only the answers someone fell for, or found)
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next question', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Question ${s.round} of ${s.rounds}${s.round === s.rounds ? ' · double points' : ''}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'reveal' && s.gain[i] ? `+${s.gain[i]}` : '' })),
      secret: null, stage, ctrl,
      intro: s.phase === 'write' ? { key: s.round, text: s.round === s.rounds ? 'Last one!' : `Question ${s.round}`, sub: s.round === s.rounds ? 'Double points' : '', quick: true } : null,
    };
  },
  bot(s, i) {
    if (s.phase === 'write') return { t: 'fake', text: pick(['a sponge', 'seven', 'a teapot', 'cheese', 'a wobble', 'blue', 'a kettle'].filter(w => !sameAnswer(w, s.truth)), s.rnd) };
    if (s.phase === 'pick') return { t: 'pick', i: pick(s.options.map((_, k) => k).filter(k => !s.options[k].by.includes(i)), s.rnd) };
    return { t: 'ready' };
  },
};

function blRound(s) {
  s.auto = null;
  if (s.round >= s.rounds) return blOver(s);
  s.round++;
  [s.fact, s.truth] = s.deck.pop();
  s.fakes = s.names.map(() => null);
  s.tooTrue = s.names.map(() => 0);
  s.picks = s.names.map(() => null);
  s.ready = s.names.map(() => false);
  s.gain = s.names.map(() => 0);
  s.phase = 'write';
  countdown(s, 75000);
}
// The truth and everyone's bluffs, shuffled. The same bluff from two players is one answer that both of them own.
function blOptions(s) {
  const options = [{ text: shown(s.truth).toLowerCase(), by: [] }];
  s.fakes.forEach((f, i) => {
    if (f == null) return;
    const text = clean(f, false).toLowerCase(), same = options.find(o => o.by.length && norm(o.text) === norm(text));
    if (same) same.by.push(i); else options.push({ text, by: [i] });
  });
  s.options = shuffle(options, s.rnd);
  s.phase = 'pick';
  countdown(s, 45000);
}
function blScore(s) {
  const times = s.round === s.rounds ? 2 : 1;
  s.picks.forEach((p, i) => {
    if (p == null) return;
    const o = s.options[p];
    if (!o.by.length) s.gain[i] += 1000 * times;
    for (const by of o.by) s.gain[by] += 500 * times;
  });
  s.gain.forEach((g, i) => { s.scores[i] += g; });
  fx(s, 'say', 'The truth!', null, true, { tone: 'yes' });
  s.phase = 'reveal';
  countdown(s, 20000);
}
function blOver(s) {
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
}
