// Who Am I?: everyone gets a word (a person, a character, an animal, a thing). You see everyone's word but your own.
// On your turn, ask a yes-or-no question (type it, or just say it out loud), the others answer on their phones, then
// guess your word or pass. The sooner you get it, the more points. The game ends when everyone has it or has had all
// their questions.
GAMES.whoami = {
  id: 'whoami', name: 'Who Am I?', min: 2, max: 10,
  blurb: "Everyone can see your word but you. Ask yes-or-no questions to work it out.",
  lengths: { short: 'Up to 4 questions each', standard: 'Up to 8 questions each' },
  options: [{ id: 'unlimited', label: 'Unlimited questions and guesses', on: false }, { id: 'adults', label: 'Adults pack (18+)', on: false }],
  rules: [
    'Everyone gets a <b>word</b>: a person, a character, an animal or a thing. You can see everyone\'s word on your phone, but <b>not your own</b>.',
    'On your turn, ask a <b>yes-or-no question</b> about your word ("Am I a person?"). Type it, or just say it out loud and tap Ask.',
    'Everyone else answers <b>Yes</b>, <b>No</b> or <b>Sort of</b> on their phones.',
    'Then <b>guess</b> your word, or pass to the next player. Small spelling slips are fine.',
    'Get it first for the most points (as many as there are players still guessing). The game ends when everyone has it, or has used all their questions.',
    'With a big screen, the words only show on phones, so nobody sees their own.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand, pool = shuffle([...WHOAMI, ...(opts.adults ? WHOAMI_ADULTS : [])], rnd);
    const s = { names, n: names.length, words: pool.slice(0, names.length), scores: names.map(() => 0), solved: names.map(() => false), asked: names.map(() => 0), max: opts.unlimited ? Infinity : opts.length === 'short' ? 4 : 8, idle: 0, history: names.map(() => []), adults: !!opts.adults, rnd, turn: Math.floor(rnd() * names.length), auto: null, round: 0 };
    waStartTurn(s);
    return s;
  },
  waiting(s) {
    if (s.phase === 'ask' || s.phase === 'decide') return [s.turn];
    if (s.phase === 'answer') return s.names.map((_, i) => i).filter(i => i !== s.turn && s.answers[i] == null);
    return [];
  },
  apply(s, i, m) {
    if (i !== s.turn && s.phase !== 'answer') return false;
    s.idle = 0;
    if (s.phase === 'ask' && m.t === 'ask') {
      s.q = tidy(m.text, 100);
      s.answers = s.names.map(() => null);
      s.phase = 'answer';
      countdown(s, 40000);
      return true;
    }
    if (s.phase === 'ask' && m.t === 'guessNow') { s.q = null; s.answers = s.names.map(() => null); s.phase = 'decide'; countdown(s, 45000); return true; }
    if (s.phase === 'answer' && m.t === 'answer' && i !== s.turn && ['yes', 'no', 'maybe'].includes(m.a) && s.answers[i] == null) {
      s.answers[i] = m.a;
      if (s.names.every((_, k) => k === s.turn || s.answers[k] != null)) waAnswered(s);
      return true;
    }
    if (s.phase === 'decide' && m.t === 'guess') { waGuess(s, tidy(m.text, 40)); return true; }
    if (s.phase === 'decide' && m.t === 'pass') { waNext(s); return true; }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase !== 'shown' && ++s.idle >= 3 * s.n) return waOver(s); // (nobody is playing any more)
    if (s.phase === 'ask') waNext(s);
    else if (s.phase === 'answer') waAnswered(s);
    else if (s.phase === 'decide') waNext(s);
    else if (s.phase === 'shown') waNext(s);
  },
  view(s, me) {
    const name = i => s.names[i], mine = s.turn === me, tally = a => s.names.filter((_, k) => s.answers?.[k] === a).length;
    // Your own word stays hidden until you've got it; the big screen hides everyone's (they're all looking at it).
    const words = { k: 'list', title: 'Words', items: s.names.map((_, i) => ({ seat: i, text: s.solved[i] || (me >= 0 && i !== me) ? shown(s.words[i]) : i === me ? '???' : '(on your phones)', hl: s.turn === i, tag: s.solved[i] ? 'Got it!' : s.max === Infinity ? `${s.asked[i]} asked` : `${s.asked[i]}/${s.max} asked` })) };
    const q = s.q ? `"${clean(s.q, s.adults)}"` : 'asks out loud';
    let stage, ctrl;
    const answered = head => ({ k: 'tally', head, tone: head && waVerdict(s).tone, items: [['yes', 'Yes', 'yes'], ['no', 'No', 'no'], ['maybe', 'Sort of', 'maybe']].map(([a, label, tone]) => ({ label, tone, n: tally(a), names: s.names.filter((_, k) => s.answers?.[k] === a) })) });
    // What the player on turn has found out so far.
    const soFar = () => (s.history[s.turn].length ? [{ k: 'list', title: s.turn === me ? 'What you know so far' : `${name(s.turn)} knows so far`, items: s.history[s.turn].map(h => ({ text: clean(h.q, s.adults), tag: h.a })) }] : []);
    if (s.phase === 'ask') {
      stage = [{ k: 'prompt', text: mine ? 'Ask about your word' : `${name(s.turn)} is up`, sub: 'A yes-or-no question' }, ...soFar(), words];
      ctrl = mine ? { kind: 'write', t: 'ask', label: 'Your question (or say it out loud and tap Ask)', placeholder: 'Am I a person?', max: 100, button: 'Ask', optional: true, alt: { label: 'Guess now', move: { t: 'guessNow' } } } : { kind: 'wait', text: `${name(s.turn)} is asking...` };
    } else if (s.phase === 'answer') {
      stage = [{ k: 'prompt', text: `${name(s.turn)} ${q}`, sub: 'The answers so far' }, answered(''), words];
      ctrl = me < 0 || mine ? { kind: 'wait', text: 'The others are answering...' } : s.answers[me] != null ? { kind: 'wait', text: 'Answered. Waiting for the others...' }
        : { kind: 'choose', t: 'answer', field: 'a', label: `About "${shown(s.words[s.turn])}"`, options: [{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }, { label: 'Sort of', value: 'maybe' }] };
    } else if (s.phase === 'decide') {
      stage = s.q === null ? [{ k: 'prompt', text: `${name(s.turn)} goes for it`, sub: 'Guessing...' }, ...soFar(), words]
        : [{ k: 'prompt', text: `${name(s.turn)} ${q}` }, answered(waVerdict(s).text), words];
      ctrl = mine ? { kind: 'write', t: 'guess', label: 'Guess your word, or pass', placeholder: 'Who or what am I?', max: 40, button: 'Guess', alt: { label: 'Pass', move: { t: 'pass' } } } : { kind: 'wait', text: `${name(s.turn)} is deciding...` };
    } else if (s.phase === 'shown') {
      stage = [{ k: 'big', text: s.lastRight ? `${name(s.turn)} got it!` : 'Not quite!', sub: s.lastRight ? shown(s.words[s.turn]) : `${name(s.turn)} guessed "${clean(s.lastGuess, s.adults)}"` }, words];
      ctrl = { kind: 'wait', text: '' };
    } else stage = [words];
    return {
      title: `${s.solved.filter(Boolean).length} of ${s.n} worked out`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: s.phase === 'answer' && s.answers[i] ? { yes: 'Yes', no: 'No', maybe: 'Sort of' }[s.answers[i]] : '' })),
      secret: null, stage, ctrl,
    };
  },
  bot(s, i) {
    if (s.phase === 'ask') return s.rnd() < 0.2 ? { t: 'guessNow' } : { t: 'ask', text: pick(['Am I a person?', 'Am I an animal?', 'Am I real?', 'Can I fly?', 'Am I famous?', 'Am I food?'], s.rnd) };
    if (s.phase === 'answer') return { t: 'answer', a: pick(['yes', 'no', 'maybe'], s.rnd) };
    return s.rnd() < 0.35 ? { t: 'guess', text: shown(s.words[i]) } : s.rnd() < 0.5 ? { t: 'guess', text: 'Banana' } : { t: 'pass' };
  },
};

function waStartTurn(s) {
  s.q = null;
  s.answers = s.names.map(() => null);
  s.phase = 'ask';
  s.round++;
  countdown(s, 60000);
}
// The room's answer in a word: whichever got the most.
function waVerdict(s) {
  const n = a => s.answers.filter(x => x === a).length, all = [['yes', 'YES!'], ['no', 'NO!'], ['maybe', 'SORT OF']], top = Math.max(...all.map(([a]) => n(a)));
  const lead = all.filter(([a]) => n(a) === top);
  return !top ? { text: 'NO ANSWER', tone: 'maybe' } : lead.length > 1 ? { text: 'SPLIT!', tone: 'maybe' } : { text: lead[0][1], tone: lead[0][0] };
}
function waAnswered(s) {
  const v = waVerdict(s);
  s.history[s.turn].push({ q: s.q || 'Asked out loud', a: v.text.replace('!', '') });
  fx(s, 'say', v.text, null, true, { tone: v.tone });
  s.phase = 'decide';
  countdown(s, 45000);
}
function waGuess(s, text) {
  s.lastGuess = text;
  s.lastRight = sameAnswer(text, s.words[s.turn]);
  if (s.lastRight) {
    s.scores[s.turn] += s.solved.filter(x => !x).length; // first to get it scores the most
    s.solved[s.turn] = true;
    fx(s, 'right', 'Got it!', s.turn, true);
  } else fx(s, 'wrong', 'Nope!', s.turn);
  s.phase = 'shown';
  countdown(s, 3500);
}
// The next player still guessing (who has questions left); the end when there's nobody.
function waNext(s) {
  s.asked[s.turn]++;
  const left = s.names.map((_, i) => i).filter(i => !s.solved[i] && s.asked[i] < s.max);
  if (!left.length) return waOver(s);
  for (let k = 1; k <= s.n; k++) { const j = (s.turn + k) % s.n; if (left.includes(j)) { s.turn = j; break; } }
  waStartTurn(s);
}
function waOver(s) {
  s.auto = null;
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Word', 'Points'], rows: places.map(i => ({ seat: i, cells: [shown(s.words[i]), s.scores[i]] })) };
}
