// Punchline (plays like Quiplash; its id is still 'picong', the leaderboard's key): every player answers two prompts on their phone, each prompt
// going to two players. Then each prompt comes up with its two answers, nameless, and everyone else votes for the
// funnier one: 100 points a vote (200 in round 2), and a LANDSLIDE! bonus for taking every vote. The final round gives
// everyone the same prompt and everyone votes (300 a vote). Most points wins.
const PC_SAMPLES = ['A goat in a three-piece suit', "Grandma's secret recipe", 'Forty-five minutes of sighing', 'Free pizza for life', 'One single flip-flop', 'A very confused iguana', 'Too much hot sauce', 'Karaoke at 6 a.m.', 'A bus with wings', 'Grandma, but faster'];

GAMES.picong = {
  id: 'picong', name: 'Punchline', min: 3, max: 10,
  blurb: 'Write the funniest answer, then vote. Like Quiplash.',
  lengths: { short: '1 round, then the final', standard: '2 rounds, then the final' },
  options: [{ id: 'adults', label: 'Adults pack (18+)', on: false }],
  rules: [
    'Everyone gets <b>two prompts</b> on their phone. Write the funniest answer you can for each.',
    'Each prompt goes to two players. Then the prompts come up one at a time with both answers, <b>no names</b>, and everyone else <b>votes</b> for the funnier one.',
    '<b>100 points a vote</b> (200 in round 2). Take every vote for a <b>LANDSLIDE!</b> bonus.',
    '<b>The final:</b> everyone answers the same prompt, and everyone votes for their favourite (not their own): 300 points a vote.',
    'Most points wins. Answers aren\'t saved, and the family filter stars out swearing unless the adults pack is on.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand;
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 1 : 2, round: 0, scores: names.map(() => 0), adults: !!opts.adults, rnd, auto: null };
    s.deck = shuffle([...PROMPTS, ...(s.adults ? PROMPTS_ADULTS : [])], rnd);
    pcRound(s);
    return s;
  },
  waiting(s) {
    if (s.phase === 'answer') return s.names.map((_, i) => i).filter(i => pcMine(s, i).some(k => s.ans[k][s.authors[k].indexOf(i)] == null));
    if (s.phase === 'vote') return pcVoters(s).filter(i => s.votes[i] == null);
    if (s.phase === 'scores') return s.names.map((_, i) => i).filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'answer' && m.t === 'answer') {
      const k = m.k, slot = s.authors[k]?.indexOf(i), text = tidy(m.text, 70);
      if (slot == null || slot < 0 || s.ans[k][slot] != null || !text) return false;
      s.ans[k][slot] = text;
      if (!this.waiting(s).length) pcStartVoting(s);
      return true;
    }
    if (s.phase === 'vote' && m.t === 'vote' && pcVoters(s).includes(i) && s.votes[i] == null) {
      const opts = pcOptions(s);
      if (!opts.includes(m.i) || (s.final && s.authors[0][m.i] === i)) return false;
      s.votes[i] = m.i;
      if (!this.waiting(s).length) pcReveal(s);
      return true;
    }
    if (s.phase === 'scores' && m.t === 'ready') {
      s.ready[i] = true;
      if (s.ready.every(Boolean)) pcRound(s);
      return true;
    }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'answer') pcStartVoting(s); // (late answers are left blank)
    else if (s.phase === 'vote') pcReveal(s);
    else if (s.phase === 'reveal') pcNextMatch(s);
    else if (s.phase === 'scores') pcRound(s);
  },
  view(s, me) {
    const name = i => s.names[i], say = t => (t == null ? '(no answer)' : clean(t, s.adults)), k = s.match, players = s.names.map((_, i) => ({ score: s.scores[i], tag: '' }));
    let stage, ctrl;
    if (s.phase === 'answer') {
      const todo = me >= 0 ? pcMine(s, me).find(p => s.ans[p][s.authors[p].indexOf(me)] == null) : undefined;
      const mine = me >= 0 ? pcMine(s, me) : [];
      stage = todo != null ? [{ k: 'prompt', text: s.prompts[todo], sub: mine.length > 1 ? `Answer ${mine.indexOf(todo) + 1} of ${mine.length}` : '' }] : [{ k: 'prompt', text: me >= 0 ? 'Answers in!' : s.final ? s.prompts[s.match] ?? 'The final!' : 'Write your answers', sub: '' }];
      ctrl = todo != null ? { kind: 'write', t: 'answer', k: todo, placeholder: 'Your answer', max: 70, button: 'Send' } : null;
      players.forEach((p, i) => { p.tag = this.waiting(s).includes(i) ? '' : 'Done'; });
    } else if (s.phase === 'vote' || s.phase === 'reveal') {
      const shown = s.phase === 'reveal', items = pcOptions(s).map(j => {
        const by = s.authors[k][j], votes = s.names.map((_, v) => v).filter(v => s.votes[v] === j);
        return { text: say(s.ans[k][j]), seat: shown ? by : null, votes: shown ? votes.map(name) : null, gain: shown ? s.gainOf[j] : null, win: shown && s.winner === j };
      });
      stage = [{ k: 'prompt', text: s.prompts[k], sub: shown ? (s.picong ? 'LANDSLIDE!' : '') : s.final ? 'Pick your favourite' : 'Which is funnier?' }];
      const voter = pcVoters(s).includes(me);
      if (shown || !voter) stage.push({ k: s.final ? 'list' : 'versus', items }); // (a voter has them on the buttons)
      ctrl = shown || me < 0 ? null : !voter ? { kind: 'wait', text: "That's yours! Sit tight while they vote." } : s.votes[me] != null ? { kind: 'wait', text: 'Vote in!' }
        : { kind: 'choose', t: 'vote', field: 'i', options: pcOptions(s).filter(j => !(s.final && s.authors[0][j] === me)).map(j => ({ label: say(s.ans[k][j]), value: j })) };
    } else {
      stage = [{ k: 'scores', title: s.round > s.rounds ? 'Final scores' : `After round ${s.round}`, items: s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]).map(i => ({ seat: i, score: s.scores[i] })) }];
      ctrl = me < 0 ? null : s.ready[me] ? { kind: 'wait', text: 'Waiting for the others...' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'On to the final!' : 'Next round', move: { t: 'ready' }, primary: true }] };
    }
    return { title: s.final ? 'The final' : `Round ${s.round} of ${s.rounds}`, players, secret: null, stage, ctrl,
      intro: s.phase === 'answer' ? { key: `a${s.final ? 'f' : s.round}`, text: s.final ? 'The final!' : `Round ${s.round}`, sub: s.final ? 'Everyone gets the same prompt' : '' } : s.phase === 'vote' ? { key: `v${s.final ? 'f' : s.round}`, text: 'Time to vote!', quick: true } : null };
  },
  bot(s, i) {
    if (s.phase === 'answer') { const k = pcMine(s, i).find(p => s.ans[p][s.authors[p].indexOf(i)] == null); return { t: 'answer', k, text: pick(PC_SAMPLES, s.rnd) }; }
    if (s.phase === 'vote') return { t: 'vote', i: pick(pcOptions(s).filter(j => !(s.final && s.authors[0][j] === i)), s.rnd) };
    return { t: 'ready' };
  },
};

// A round: n prompts, each to two players (prompt k to players k and k+1), so everyone answers two. The final: one
// prompt for everyone.
function pcRound(s) {
  s.round++;
  s.final = s.round > s.rounds;
  if (s.round > s.rounds + 1) return pcOver(s);
  const count = s.final ? 1 : s.n;
  s.prompts = s.deck.splice(0, count);
  s.authors = s.final ? [s.names.map((_, i) => i)] : s.prompts.map((_, k) => [k, (k + 1) % s.n]);
  s.ans = s.authors.map(a => a.map(() => null));
  s.phase = 'answer';
  countdown(s, s.final ? 75000 : 100000);
}
const pcMine = (s, i) => s.authors.map((a, k) => (a.includes(i) ? k : -1)).filter(k => k >= 0);
const pcVoters = s => (s.phase !== 'vote' && s.phase !== 'reveal' ? [] : s.final ? s.names.map((_, i) => i) : s.names.map((_, i) => i).filter(i => !s.authors[s.match].includes(i)));
const pcOptions = s => s.authors[s.match].map((_, j) => j).filter(j => s.ans[s.match][j] != null);
function pcStartVoting(s) { s.match = -1; pcNextMatch(s); }
// The next prompt to vote on. A prompt with only one answer goes to that answer; with none, it's skipped.
function pcNextMatch(s) {
  s.auto = null;
  while (++s.match < s.prompts.length) {
    const have = s.ans[s.match].filter(a => a != null).length;
    if (have >= 2) break;
    if (have === 1) { const j = s.ans[s.match].findIndex(a => a != null); s.scores[s.authors[s.match][j]] += 100 * s.round; }
  }
  if (s.match >= s.prompts.length) {
    if (s.final) return pcOver(s);
    s.phase = 'scores';
    s.ready = s.names.map(() => false);
    countdown(s, 15000);
    return;
  }
  s.votes = s.names.map(() => null);
  s.phase = 'vote';
  countdown(s, s.final ? 40000 : 25000);
}
function pcReveal(s) {
  const per = s.final ? 300 : 100 * s.round, counts = s.authors[s.match].map((_, j) => s.votes.filter(v => v === j).length), voters = pcVoters(s).length;
  s.gainOf = counts.map(c => c * per);
  const top = Math.max(...counts);
  s.winner = counts.filter(c => c === top).length === 1 ? counts.indexOf(top) : null;
  s.picong = !s.final && voters > 1 && top === voters;
  if (s.picong) { s.gainOf[s.winner] += per; fx(s, 'picong', 'LANDSLIDE!', s.authors[s.match][s.winner], true); }
  s.gainOf.forEach((g, j) => { s.scores[s.authors[s.match][j]] += g; });
  s.phase = 'reveal';
  countdown(s, s.final ? 9000 : 6500);
}
function pcOver(s) {
  s.auto = null;
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })) };
}
