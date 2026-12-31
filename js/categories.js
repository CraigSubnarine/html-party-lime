// Categories (a letter and six categories, like Scattergories). Everyone fills in the list with words that start with
// the letter. Then the room goes through it: each category shows everyone's answers, and you can knock out the ones you
// don't accept. An answer more than half of the others knock out scores nothing. 100 points for an answer nobody else
// has, 50 if someone else has it too.
const CT_CATEGORIES = ['A boy\'s name', 'A girl\'s name', 'A country', 'A city', 'An animal', 'A fruit or vegetable', 'Something in a kitchen', 'A job', 'A sport or game', 'Something you wear', 'A famous person', 'A film', 'A TV show', 'A song title', 'A singer or band', 'A cartoon character', 'A drink', 'A dessert', 'Something cold', 'Something round', 'Something sticky', 'Something you find at the beach', 'Something in a school', 'Something in a bathroom', 'A way to travel', 'A part of the body', 'A hobby', 'A school subject', 'An excuse for being late', 'Something you\'re afraid of', 'A shop or brand', 'Something in the sky', 'Something you can break', 'Something that makes noise', 'A bird', 'A sea creature', 'An insect or bug', 'A pizza topping', 'A breakfast food', 'A gift', 'Something you plug in', 'Something with wheels', 'Something in a bag', 'A reason to celebrate', 'A bad habit', 'A name for a pet', 'Something you shout', 'Something you lose', 'A fictional villain', 'A superhero or superpower', 'Something made of wood', 'Something made of metal', 'Something green', 'Something red', 'Something you do every day', 'A language', 'A musical instrument', 'A toy', 'Something in space', 'A holiday destination', 'Something you\'d find in a park', 'Something expensive', 'Something tiny', 'A dance or dance move', 'A thing people collect', 'Something in a hospital', 'Something you never lend', 'A snack', 'A flower or tree', 'A type of weather'];
const CT_LETTERS = 'ABCDEFGHLMNOPRSTW'; // (the ones with plenty of words)
const CT_SIZE = 6;

GAMES.categories = {
  id: 'categories', name: 'Categories', min: 2, max: 10,
  blurb: 'One letter, six categories, beat the clock. Like Scattergories.',
  lengths: { short: '2 letters', standard: '4 letters' },
  rules: [
    'You get <b>one letter</b> and <b>six categories</b>. Write something for each one that <b>starts with the letter</b>. "The" and "a" don\'t count.',
    'You have 90 seconds. What you\'ve typed is sent when the time runs out.',
    'Then you see everyone\'s answers. Tap the ones you <b>don\'t accept</b>. If more than half of the other players agree, that answer is out.',
    '<b>100 points</b> for an answer nobody else has, <b>50</b> if someone has the same one. Most points wins.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand;
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 2 : 4, round: 0, scores: names.map(() => 0), rnd, auto: null, letters: shuffle([...CT_LETTERS], rnd) };
    const old = new Set(opts.seen ?? []), fresh = shuffle(CT_CATEGORIES.filter(c => !old.has(c)), rnd);
    s.deck = [...shuffle(CT_CATEGORIES.filter(c => old.has(c)), rnd), ...fresh];
    s.used = s.deck.slice(-CT_SIZE * s.rounds);
    ctRound(s);
    return s;
  },
  waiting(s) {
    const all = s.names.map((_, i) => i);
    if (s.phase === 'fill') return all.filter(i => !s.answers[i]);
    if (s.phase === 'judge') return all.filter(i => !s.ready[i]);
    if (s.phase === 'total') return all.filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'fill' && m.t === 'answers' && !s.answers[i] && Array.isArray(m.a)) {
      s.answers[i] = s.cats.map((_, k) => tidy(typeof m.a[k] === 'string' ? m.a[k] : '', 30));
      if (s.answers.every(Boolean)) ctJudge(s, 0);
      return true;
    }
    if (s.phase === 'judge' && !s.ready[i]) {
      if (m.t === 'ready') { s.ready[i] = true; if (s.ready.every(Boolean)) ctNext(s); return true; }
      if (m.t === 'no' && Number.isInteger(m.i) && m.i !== i && ctFits(s, m.i, s.at)) {
        const no = s.no[s.at][m.i], k = no.indexOf(i);
        if (k < 0) no.push(i); else no.splice(k, 1);
        return true;
      }
    }
    if (s.phase === 'total' && m.t === 'ready') { s.ready[i] = true; if (s.ready.every(Boolean)) ctRound(s); return true; }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'fill') { s.answers = s.answers.map(a => a ?? s.cats.map(() => '')); ctJudge(s, 0); }
    else if (s.phase === 'judge') ctNext(s);
    else if (s.phase === 'total') ctRound(s);
  },
  view(s, me) {
    let stage, ctrl = null;
    const says = (i, k) => clean(s.answers[i][k], false);
    if (s.phase === 'fill') {
      const sent = me >= 0 && s.answers[me];
      stage = [{ k: 'letter', text: s.letter, sub: me < 0 ? 'Everything starts with this letter' : '' }, ...(me < 0 ? [{ k: 'list', items: s.cats.map(text => ({ text })) }] : [])];
      if (me >= 0) ctrl = sent ? { kind: 'wait', text: 'Sent!' } : { kind: 'form', t: 'answers', fields: s.cats, letter: s.letter, max: 30, button: 'Send my answers' };
    } else if (s.phase === 'judge') {
      const k = s.at, voting = me >= 0 && !s.ready[me];
      stage = [{ k: 'prompt', text: s.cats[k], sub: `Starting with ${s.letter}` }];
      const items = s.names.map((_, i) => i).filter(i => s.answers[i][k]), row = i => ({ seat: i, text: says(i, k), tag: !ctFits(s, i, k) ? 'Wrong letter' : ctOut(s, i, k) ? 'Out' : s.no[k][i].length ? `${s.no[k][i].length} say no` : ctSame(s, i, k) ? 'Same' : '', out: !ctFits(s, i, k) || ctOut(s, i, k) });
      if (!items.length) stage.push({ k: 'prompt', small: true, text: 'Nobody had one!' });
      else if (!voting) stage.push({ k: 'list', items: items.map(row) });
      if (voting) ctrl = { kind: 'judge', label: items.some(i => i !== me) ? 'Tap an answer you don\'t accept' : '', items: items.map(i => ({ ...row(i), i, can: i !== me && ctFits(s, i, k), no: s.no[k][i].includes(me) })), button: k + 1 < CT_SIZE ? 'Next category' : 'See the points' };
      else if (me >= 0) ctrl = { kind: 'wait', text: '' };
    } else {
      stage = [{ k: 'list', title: `Points for ${s.letter}`, items: s.names.map((_, i) => i).sort((a, b) => s.gain[b] - s.gain[a]).map(i => ({ seat: i, text: `${s.good[i]} of ${CT_SIZE} counted`, tag: `+${s.gain[i]}`, win: s.gain[i] > 0 && s.gain[i] === Math.max(...s.gain) })) }];
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next letter', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Letter ${s.round} of ${s.rounds}${s.phase === 'judge' ? ` · ${s.at + 1} of ${CT_SIZE}` : ''}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'total' && s.gain[i] ? `+${s.gain[i]}` : s.phase === 'fill' && s.answers[i] ? 'Done' : '' })),
      secret: null, stage, ctrl,
      intro: s.phase === 'fill' ? { key: s.round, letter: s.letter, text: s.round === s.rounds ? 'Last letter' : `Letter ${s.round}` } : s.phase === 'judge' ? { key: `j${s.round}`, text: 'Judge time!', sub: 'Do you accept these?' } : null,
    };
  },
  bot(s, i) {
    if (s.phase === 'fill') return { t: 'answers', a: s.cats.map(() => (s.rnd() < 0.75 ? s.letter.toLowerCase() + pick(['ello', 'anana', 'ox', 'umble', 'illy'], s.rnd) : s.rnd() < 0.5 ? '' : '99')) };
    if (s.phase === 'judge' && s.rnd() < 0.2) { const k = s.names.findIndex((_, j) => j !== i && ctFits(s, j, s.at) && !s.no[s.at][j].includes(i)); if (k >= 0) return { t: 'no', i: k }; }
    return { t: 'ready' };
  },
};

const ctBare = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^\W*(the|a|an)\s+/, '').replace(/^\W+/, '');
const ctFits = (s, i, k) => !!s.answers[i]?.[k] && ctBare(s.answers[i][k]).startsWith(s.letter.toLowerCase());
const ctOut = (s, i, k) => s.no[k][i].length * 2 > s.n - 1;
const ctCounts = (s, i, k) => ctFits(s, i, k) && !ctOut(s, i, k);
const ctSame = (s, i, k) => s.names.some((_, j) => j !== i && ctCounts(s, j, k) && norm(s.answers[j][k]) === norm(s.answers[i][k]));
function ctRound(s) {
  s.auto = null;
  if (s.round >= s.rounds) {
    const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
    s.phase = 'done';
    s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
    return;
  }
  s.round++;
  Object.assign(s, { letter: s.letters.pop(), cats: s.deck.splice(-CT_SIZE), answers: s.names.map(() => null), gain: s.names.map(() => 0), good: s.names.map(() => 0), phase: 'fill' });
  s.no = s.cats.map(() => s.names.map(() => [])); // [category][whose answer] -> who doesn't accept it
  countdown(s, 92500); // (the first moments go to the reel picking the letter)
}
function ctJudge(s, k) { s.at = k; s.phase = 'judge'; s.ready = s.names.map(() => false); countdown(s, 25000); }
function ctNext(s) {
  if (s.at + 1 < CT_SIZE) return ctJudge(s, s.at + 1);
  s.names.forEach((_, i) => s.cats.forEach((_, k) => { if (ctCounts(s, i, k)) { s.good[i]++; s.gain[i] += ctSame(s, i, k) ? 50 : 100; } }));
  s.gain.forEach((g, i) => { s.scores[i] += g; });
  s.phase = 'total';
  s.ready = s.names.map(() => false);
  countdown(s, 15000);
}
