// Imposter: everyone gets the same secret word except one player, the imposter, who only knows the category. Taking
// turns, everyone types a one-word clue (twice round), then everyone votes for who they think the imposter is. Catch
// them and they still win if they can guess the word. Points: voting for the imposter +1; an imposter who gets away
// +3; caught but guesses the word +2. Most points after the rounds wins.
GAMES.imposter = {
  id: 'imposter', name: 'Imposter', min: 3, max: 10,
  blurb: 'Everyone knows the word except one of you. Find the imposter.',
  lengths: { short: '3 rounds', standard: '5 rounds' },
  options: [{ id: 'adults', label: 'Adults pack (18+)', on: false }],
  rules: [
    'Everyone gets the same <b>secret word</b>, except one player: the <b>imposter</b>, who only knows the category.',
    'Take turns typing <b>one-word clues</b>, twice round. Show you know the word, but don\'t make it too easy: the imposter is listening.',
    'Then everyone <b>votes</b> for the imposter. Most votes is caught (a tie: they get away).',
    'A caught imposter can still steal the round by <b>guessing the word</b>.',
    'Points: +1 for voting for the imposter; +3 for an imposter who gets away; +2 for one who\'s caught but guesses the word.',
  ],
  start(names, opts) {
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 3 : 5, round: 0, scores: names.map(() => 0), adults: !!opts.adults, rnd: opts.rnd ?? rand, used: [], last: -1, auto: null };
    imRound(s);
    return s;
  },
  waiting(s) {
    if (s.phase === 'clue') return [s.turn];
    if (s.phase === 'vote') return s.names.map((_, i) => i).filter(i => s.votes[i] == null);
    if (s.phase === 'guess') return [s.imp];
    if (s.phase === 'result') return s.names.map((_, i) => i).filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'clue' && m.t === 'clue' && i === s.turn) {
      const text = tidy(m.text, 24);
      if (!text) return false;
      imClue(s, text);
      return true;
    }
    if (s.phase === 'vote' && m.t === 'vote' && Number.isInteger(m.who) && m.who !== i && m.who >= 0 && m.who < s.n && s.votes[i] == null) {
      s.votes[i] = m.who;
      if (s.votes.every(v => v != null)) imTally(s);
      return true;
    }
    if (s.phase === 'guess' && m.t === 'guess' && i === s.imp) { imGuess(s, tidy(m.text, 40)); return true; }
    if (s.phase === 'result' && m.t === 'ready') {
      s.ready[i] = true;
      if (s.ready.every(Boolean)) imNext(s);
      return true;
    }
    return false;
  },
  advance(s) { // the countdown ran out
    s.auto = null;
    if (s.phase === 'clue') imClue(s, '…');
    else if (s.phase === 'vote') imTally(s);
    else if (s.phase === 'guess') imGuess(s, '');
    else if (s.phase === 'result') imNext(s);
  },
  view(s, me) {
    const name = i => s.names[i], word = shown(s.word), isImp = me === s.imp, reveal = s.phase === 'result';
    const clues = { k: 'list', title: 'Clues', items: s.names.map((_, i) => ({ seat: i, text: s.clues[i].map(c => clean(c, s.adults)).join(' · ') || '…', hl: s.phase === 'clue' && s.turn === i, tag: reveal && i === s.imp ? 'IMPOSTER' : '' })) };
    let stage, ctrl, status;
    if (s.phase === 'clue') {
      stage = [{ k: 'prompt', text: `Category: ${s.cat.name}`, sub: `${s.turn === me ? 'Your turn to give' : `${name(s.turn)} gives`} a clue (round ${s.pass + 1} of 2)` }, clues];
      ctrl = s.turn === me ? { kind: 'write', t: 'clue', label: isImp ? 'Fake it: a clue that fits the category' : `A one-word clue for "${word}"`, placeholder: 'One word', max: 24, button: 'Give clue' } : { kind: 'wait', text: `${name(s.turn)} is thinking of a clue...` };
      status = s.turn === me ? 'Your clue' : '';
    } else if (s.phase === 'vote') {
      stage = [{ k: 'prompt', text: 'Who is the imposter?', sub: 'Vote on your phone' }, clues];
      ctrl = me < 0 ? null : s.votes[me] == null ? { kind: 'choose', t: 'vote', field: 'who', label: 'Vote for the imposter', options: s.names.map((n, k) => ({ label: n, value: k })).filter(o => o.value !== me) } : { kind: 'wait', text: 'Vote in. Waiting for the others...' };
    } else if (s.phase === 'guess') {
      stage = [{ k: 'prompt', text: `${name(s.imp)} was caught!`, sub: 'Can the imposter guess the word?' }, clues];
      ctrl = isImp ? { kind: 'write', t: 'guess', label: `Category: ${s.cat.name}. Guess the word to steal the round`, placeholder: 'The secret word', max: 40, button: 'Guess' } : { kind: 'wait', text: `${name(s.imp)} is guessing...` };
    } else {
      stage = [
        { k: 'big', text: word, sub: `${name(s.imp)} was the imposter. ${s.outcome}` },
        { k: 'tally', items: s.names.map((n, k) => ({ label: n, tone: k === s.imp ? 'no' : 'plain', n: s.votes.filter(v => v === k).length })).filter(x => x.n) },
        { k: 'list', title: 'Votes', items: s.names.map((_, i) => ({ seat: i, text: s.votes[i] == null ? 'No vote' : `voted ${name(s.votes[i])}`, tag: s.gain[i] ? `+${s.gain[i]}` : '' })) },
      ];
      ctrl = me < 0 ? null : s.ready[me] ? { kind: 'wait', text: 'Waiting for the others...' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next round', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Round ${s.round} of ${s.rounds}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'vote' && s.votes[i] != null ? 'Voted' : '' })),
      secret: me < 0 || reveal ? null : isImp ? { label: 'You are the', text: 'IMPOSTER', sub: `The category is ${s.cat.name}. Blend in!`, bad: true } : { label: 'The secret word', text: word, sub: s.cat.name },
      stage, ctrl, status,
    };
  },
  bot(s, i) {
    if (s.phase === 'clue') return { t: 'clue', text: shown(pick(s.cat.words.filter(w => w !== s.word), s.rnd)).split(' ')[0] };
    if (s.phase === 'vote') return { t: 'vote', who: pick(s.names.map((_, k) => k).filter(k => k !== i), s.rnd) };
    if (s.phase === 'guess') return { t: 'guess', text: pick(s.cat.words, s.rnd) };
    return { t: 'ready' };
  },
};

function imRound(s) {
  s.round++;
  const cats = CATEGORIES.filter(c => c.imp && (s.adults || !c.adults));
  s.cat = pick(cats, s.rnd);
  s.word = pick(s.cat.words.filter(w => !s.used.includes(w)), s.rnd) ?? pick(s.cat.words, s.rnd);
  s.used.push(s.word);
  do s.imp = Math.floor(s.rnd() * s.n); while (s.imp === s.last && s.n > 2); // (not the same imposter twice running)
  s.last = s.imp;
  s.clues = s.names.map(() => []);
  s.votes = s.names.map(() => null);
  s.ready = s.names.map(() => false);
  s.gain = s.names.map(() => 0);
  s.first = (s.round - 1) % s.n;
  s.turn = s.first;
  s.pass = 0;
  s.phase = 'clue';
  countdown(s, 45000);
}
function imClue(s, text) {
  s.clues[s.turn].push(text);
  s.turn = (s.turn + 1) % s.n;
  if (s.turn === s.first) s.pass++;
  if (s.pass >= 2) { s.phase = 'vote'; countdown(s, 60000); } else countdown(s, 45000);
}
function imTally(s) {
  const count = s.names.map((_, k) => s.votes.filter(v => v === k).length), top = Math.max(...count), leaders = count.map((c, k) => (c === top ? k : -1)).filter(k => k >= 0);
  s.votes.forEach((v, i) => { if (v === s.imp) { s.gain[i] += 1; } });
  if (top > 0 && leaders.length === 1 && leaders[0] === s.imp) { fx(s, 'caught', 'Caught!', s.imp, true); s.phase = 'guess'; countdown(s, 30000); return; }
  s.gain[s.imp] += 3;
  s.outcome = 'They got away!';
  fx(s, 'escape', 'The imposter got away!', s.imp, true);
  imResult(s);
}
function imGuess(s, text) {
  s.guess = text;
  const said = clean(text, s.adults); // (what a player typed: the family filter applies)
  if (sameAnswer(text, s.word)) { s.gain[s.imp] += 2; s.outcome = `Caught, but guessed "${said}"!`; fx(s, 'steal', 'Stolen!', s.imp, true); }
  else s.outcome = text ? `Caught, and guessed "${said}". Wrong!` : 'Caught, with no guess.';
  imResult(s);
}
function imResult(s) {
  s.gain.forEach((g, i) => { s.scores[i] += g; });
  s.phase = 'result';
  s.ready = s.names.map(() => false);
  countdown(s, 20000);
}
function imNext(s) {
  s.auto = null;
  if (s.round < s.rounds) return imRound(s);
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
}
