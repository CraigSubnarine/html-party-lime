// Quick Sketch (a draw-and-guess race, like Pictionary). One player picks a word and draws it while everyone else watches
// the drawing appear and types guesses. The first right guess scores 500, the next 400, and so on down to 100; the
// artist gets 100 for everyone who works it out. Everyone draws once (Short) or twice.
// The drawing is strokes, as in js/commess.js. It never goes in a view while it's being drawn: the artist's pad sends
// only what changed (a 'delta', skInk) and the host passes that on to the room (s.ink, js/ui.js), so a view stays small.
const SK_WORDS = ['anchor', 'ant', 'apple', 'arrow', 'astronaut', 'axe', 'balloon', 'banana', 'barn', 'baseball', 'basket', 'bat', 'bathtub', 'beach', 'bear', 'bed', 'bee', 'bell', 'bicycle', 'birthday cake', 'boat', 'book', 'boot', 'bowling', 'bow tie', 'bridge', 'broom', 'bucket', 'bus', 'butterfly', 'cactus', 'camel', 'camera', 'campfire', 'candle', 'car', 'carrot', 'castle', 'cat', 'chair', 'cheese', 'cherry', 'chess', 'chicken', 'chimney', 'clock', 'cloud', 'clown', 'compass', 'cookie', 'cow', 'crab', 'crocodile', 'crown', 'cup', 'desert', 'diamond', 'dice', 'dinosaur', 'dog', 'dolphin', 'door', 'dragon', 'drum', 'duck', 'ear', 'earthquake', 'egg', 'elephant', 'envelope', 'eye', 'factory', 'fan', 'fence', 'fire engine', 'firework', 'fish', 'fishing', 'flag', 'flower', 'football', 'fork', 'fountain', 'fox', 'frog', 'frying pan', 'ghost', 'giraffe', 'glasses', 'glove', 'goat', 'grapes', 'guitar', 'hammer', 'hammock', 'hamburger', 'handcuffs', 'hat', 'heart', 'hedgehog', 'helicopter', 'helmet', 'hot dog', 'hourglass', 'house', 'ice cream', 'igloo', 'island', 'jellyfish', 'kangaroo', 'key', 'king', 'kite', 'knife', 'ladder', 'lamp', 'leaf', 'light bulb', 'lighthouse', 'lightning', 'lion', 'lizard', 'lock', 'lollipop', 'magnet', 'map', 'mermaid', 'microphone', 'moon', 'mountain', 'mouse', 'mousetrap', 'moustache', 'mushroom', 'nest', 'ninja', 'nose', 'octopus', 'onion', 'owl', 'paintbrush', 'palm tree', 'panda', 'parachute', 'parrot', 'peacock', 'pencil', 'penguin', 'piano', 'picnic', 'pig', 'pineapple', 'pirate', 'pizza', 'police', 'popcorn', 'present', 'pumpkin', 'pyramid', 'queen', 'rabbit', 'rain', 'rainbow', 'robot', 'rocket', 'roller coaster', 'rose', 'sailor', 'sandcastle', 'sandwich', 'saw', 'scarecrow', 'school', 'scissors', 'shark', 'sheep', 'ship', 'shoe', 'shower', 'skateboard', 'skeleton', 'sleeping', 'slide', 'snail', 'snake', 'snowman', 'sock', 'spaghetti', 'spider', 'spoon', 'stairs', 'star', 'submarine', 'suitcase', 'sun', 'surfing', 'sword', 'table', 'teapot', 'teeth', 'telescope', 'television', 'tent', 'tiger', 'toaster', 'toilet', 'toothbrush', 'tornado', 'tractor', 'train', 'treasure', 'tree', 'trophy', 'turtle', 'umbrella', 'unicorn', 'vampire', 'violin', 'volcano', 'watch', 'waterfall', 'watermelon', 'whale', 'wheel', 'windmill', 'window', 'witch', 'wizard', 'zebra', 'zip'];

GAMES.sketch = {
  id: 'sketch', name: 'Quick Sketch', min: 3, max: 10,
  blurb: 'One draws, everyone else races to guess it. Like Pictionary.',
  lengths: { short: 'Everyone draws once', standard: 'Everyone draws twice' },
  rules: [
    'On your turn, pick one of <b>three words</b> and draw it. No letters or numbers!',
    'Everyone else sees your drawing <b>as you draw it</b> and types guesses, as many as they like. Small spelling mistakes are fine.',
    'The first right guess is <b>500 points</b>, the second 400, and so on. The artist gets <b>100</b> for each player who gets it.',
    'The turn ends when everyone has it or the time runs out. Most points wins.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand, old = new Set(opts.seen ?? []), n = names.length;
    const order = shuffle(names.map((_, i) => i), rnd);
    const s = { names, n, turns: opts.length === 'short' ? n : 2 * n, turn: 0, order, scores: names.map(() => 0), rnd, auto: null, ink: [] };
    s.deck = [...shuffle(SK_WORDS.filter(w => old.has(w)), rnd), ...shuffle(SK_WORDS.filter(w => !old.has(w)), rnd)];
    s.used = s.deck.slice(-3 * s.turns); // (remembered by the host's phone)
    skTurn(s);
    return s;
  },
  waiting(s) {
    const all = s.names.map((_, i) => i);
    if (s.phase === 'choose') return [s.artist];
    if (s.phase === 'draw') return all.filter(i => i !== s.artist && s.gain[i] == null);
    if (s.phase === 'reveal') return all.filter(i => !s.ready[i]);
    return [];
  },
  canAct: (s, i) => s.phase === 'draw' && i === s.artist,
  quiet: m => m.t === 'ink', // (a bit of drawing: nobody's turn changes)
  apply(s, i, m) {
    if (s.phase === 'choose' && m.t === 'pick' && i === s.artist && s.choices[m.i]) { skDraw(s, m.i); return true; }
    if (s.phase === 'draw' && m.t === 'ink' && i === s.artist && m.turn === s.turn) {
      const d = skDelta(m);
      if (!d || !skInk(s, d)) return false;
      s.ink.push(d);
      return true;
    }
    if (s.phase === 'draw' && m.t === 'guess' && i !== s.artist && s.gain[i] == null) {
      const text = tidy(m.text, 40);
      if (!text) return false;
      if (skRight(text, s.word)) {
        s.gain[i] = Math.max(100, 500 - 100 * s.got++);
        s.gain[s.artist] = (s.gain[s.artist] ?? 0) + 100;
        s.guesses.push({ by: i, right: true });
        if (s.got === 1) fx(s, 'say', `${s.names[i]} got it first!`, i, false, { tone: 'yes' });
        if (!this.waiting(s).length) skReveal(s);
      } else {
        const close = norm(s.word).length > 3 && editDistance(norm(text), norm(s.word)) <= 2;
        s.note[i] = close ? `"${text}" is very close!` : '';
        s.guesses.push({ by: i, text: clean(text, false) });
      }
      return true;
    }
    if (s.phase === 'reveal' && m.t === 'ready') { s.ready[i] = true; if (s.ready.every(Boolean)) skTurn(s); return true; }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'choose') skDraw(s, 0);
    else if (s.phase === 'draw') skReveal(s);
    else if (s.phase === 'reveal') skTurn(s);
  },
  view(s, me) {
    const artist = s.names[s.artist], mine = me === s.artist;
    let stage, ctrl = null, secret = null;
    if (s.phase === 'choose') {
      stage = [{ k: 'prompt', text: mine ? 'Your turn to draw' : `${artist} is picking a word`, sub: mine ? 'Pick the one you can draw best' : 'Get ready to guess' }];
      if (mine) ctrl = { kind: 'choose', t: 'pick', field: 'i', options: s.choices.map((label, value) => ({ label, value })) };
    } else if (s.phase === 'draw') {
      const said = { k: 'list', chat: true, items: s.guesses.slice(-4).reverse().map(g => ({ seat: g.by, text: g.right ? 'got it!' : g.text, win: !!g.right })) };
      if (mine) {
        stage = [{ k: 'prompt', text: `Draw: ${s.word}`, sub: s.got ? `${s.got} of ${s.n - 1} got it` : 'No letters or numbers' }, ...(s.guesses.length ? [{ ...said, items: said.items.slice(0, 2) }] : [])];
        ctrl = { kind: 'draw', live: true, turn: s.turn };
      } else {
        const got = me >= 0 && s.gain[me] != null;
        stage = [{ k: 'prompt', text: got ? s.word : skBlanks(s.word), sub: (me >= 0 && !got && s.note[me]) || `${artist} is drawing` }, { k: 'page', live: s.turn }, ...(s.guesses.length ? [said] : [])];
        if (me >= 0) ctrl = got ? { kind: 'wait', text: `You got it! +${s.gain[me]}` } : { kind: 'write', t: 'guess', again: true, placeholder: 'What is it?', max: 40, button: 'Guess' };
      }
    } else if (s.phase === 'reveal') {
      const got = s.names.map((_, i) => i).filter(i => i !== s.artist && s.gain[i]).sort((a, b) => s.gain[b] - s.gain[a]);
      stage = [{ k: 'prompt', text: s.word, sub: got.length ? `${got.length} of ${s.n - 1} got it` : 'Nobody got it' }, { k: 'page', cap: `Drawn by ${artist}`, d: skArt(s) }];
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.turn >= s.turns ? 'See who won' : 'Next drawing', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Drawing ${s.turn} of ${s.turns}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'reveal' && s.gain[i] ? `+${s.gain[i]}` : s.phase === 'draw' ? (i === s.artist ? 'Drawing' : s.gain[i] != null ? 'Got it' : '') : '' })),
      secret, stage, ctrl,
      intro: s.phase === 'choose' ? { key: s.turn, text: mine ? 'You draw!' : `${artist} draws`, quick: true } : null,
    };
  },
  bot(s) {
    if (s.phase === 'choose') return { t: 'pick', i: Math.floor(s.rnd() * 3) };
    if (s.phase === 'draw') return { t: 'guess', text: s.rnd() < 0.3 ? s.word : pick(SK_WORDS, s.rnd) };
    return { t: 'ready' };
  },
};

const skBlanks = w => w.split(' ').map(x => Array(x.length).fill('_').join(' ')).join('   ');
// Right if it's the word, or a phrase with the word in it ("a red apple"), so nobody gives it away by accident.
const skRight = (guess, word) => sameAnswer(guess, word) || ` ${guess.toLowerCase().replace(/[^a-z ]/g, '')} `.includes(` ${word} `);
const skArt = s => (s.back === '#ffffff' ? s.art : [['bg', s.back], ...s.art]);
function skTurn(s) {
  s.auto = null;
  if (s.turn >= s.turns) {
    const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
    s.phase = 'done';
    s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
    return;
  }
  s.artist = s.order[s.turn % s.n];
  s.turn++;
  s.choices = s.deck.splice(-3);
  s.word = null;
  s.art = [];
  s.back = '#ffffff';
  s.guesses = [];
  s.got = 0;
  s.gain = s.names.map(() => null);
  s.note = s.names.map(() => '');
  s.ready = s.names.map(() => false);
  s.phase = 'choose';
  countdown(s, 15000);
}
function skDraw(s, k) { s.word = s.choices[k]; s.phase = 'draw'; countdown(s, 80000); }
function skReveal(s) {
  s.gain.forEach((g, i) => { s.scores[i] += g ?? 0; });
  s.phase = 'reveal';
  countdown(s, 10000);
}

// ---------- The drawing as it happens ----------
// A delta is { turn, at, d, k0, back }: from stroke `at` on, the strokes are now `d`; with k0, d[0] is only the new
// points of stroke `at`, which had k0 numbers so far. skInk works on anything with { art, back } (the host's game, and
// what each phone has drawn so far) and is false when something is missing: a lost message, so ask for all of it.
function skDelta(m) { // a guest's delta, made safe
  if (!Number.isInteger(m.at) || m.at < 0 || m.at > 600 || !Array.isArray(m.d) || !cmHex(m.back) || (m.k0 != null && !(Number.isInteger(m.k0) && m.k0 >= 4))) return null;
  const d = cmStrokes(m.d);
  return d.length === m.d.length && d.every(st => st[0] !== 'bg') ? { turn: m.turn, at: m.at, d, back: m.back, ...(m.k0 != null ? { k0: m.k0 } : {}) } : null;
}
function skInk(to, m) {
  if (m.at > to.art.length || (m.k0 != null && (to.art[m.at]?.length !== m.k0 || !m.d[0] || typeof m.d[0][2] === 'string'))) return false;
  const next = m.k0 == null ? [...to.art.slice(0, m.at), ...m.d] : [...to.art.slice(0, m.at), [...to.art[m.at], ...m.d[0].slice(2)], ...m.d.slice(1)];
  if (next.reduce((a, st) => a + st.length / 2, 0) > 2 * CM_MAX) return false;
  to.art = next;
  to.back = m.back;
  return true;
}
// What changed between two versions of a drawing (null: nothing).
function skDiff(was, now, wasBack, back) {
  const same = (a, b) => a && b && a.length === b.length && (typeof b[2] !== 'string' || a.join() === b.join()) && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  let at = 0;
  while (at < was.length && at < now.length && same(was[at], now[at])) at++;
  if (at === was.length && at === now.length) return wasBack === back ? null : { at, d: [], back };
  const a = was[at], b = now[at];
  if (a && b && typeof b[2] !== 'string' && b.length > a.length && at === was.length - 1 && a.every((v, k) => v === b[k])) return { at, k0: a.length, d: [[b[0], b[1], ...b.slice(a.length)], ...now.slice(at + 1)], back };
  return { at, d: now.slice(at), back };
}
