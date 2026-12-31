// Secret Signals: two teams and a board of 25 words. Each team's signaller sees which words are theirs and gives a
// one-word clue and a number; their team mates tap words (once to suggest, again to open). First team to find all its
// words wins the board. Opening the trap loses it at once.
const SG_WORDS = ('Anchor Angel Apple Arm Band Bank Bark Bat Battery Beach Bear Bed Bell Belt Berry Board Bolt Bomb Book Boot Bottle Bow Box Bridge Brush Bug Button ' +
  'Cable Cake Camp Cap Card Castle Cat Cell Chain Chair Chalk Charge Check Chest Chip Circle Cliff Cloak Club Coach Code Cold Comet Compass Cone Copper Court Cover Crane Crash Cross Crown ' +
  'Dance Date Deck Degree Desert Diamond Dice Doctor Dog Door Dragon Dress Drill Drop Drum Duck Dust Eagle Earth Egg Engine Eye Face Fair Fall Fan Farm Feather Fence Field Figure File Film Fire Fish Flag Flat Flute Fly Foot Forest Fork Frame ' +
  'Game Gas Gate Ghost Giant Glass Glove Gold Grace Grass Green Guard Gum Hammer Hand Hat Head Heart Helmet Hole Honey Hood Hook Horn Horse Hose Hotel Ice Iron Island Ivory Jack Jam Jet Judge Jungle ' +
  'Key Kid King Kite Knight Knot Lab Lace Ladder Lamp Lap Laser Lead Leaf Lemon Letter Light Line Link Lion Lock Log Luck Mail Maple March Mark Mask Match Mercury Microscope Mine Mint Mirror Model Mole Moon Mount Mouse Mouth Mug ' +
  'Nail Needle Nest Net Night Note Novel Nurse Nut Ocean Oil Olive Opera Orange Organ Palm Pan Paper Park Part Pass Paste Pearl Pen Piano Pie Pilot Pin Pipe Pirate Pitch Plane Plant Plate Play Plot Point Pole Pool Port Post Pound Press Prince Pump Pupil Pyramid ' +
  'Queen Rabbit Race Rail Rain Ranch Ray Ring River Road Robot Rock Roll Roof Root Rose Round Row Rule Ruler Sack Saddle Sail Salt Sand Scale School Screen Seal Shadow Shark Sheet Shell Ship Shoe Shop Shot Sink Slip Snow Soap Sock Soldier Sound Space Spell Spider Spike Spot Spring Spy Square Staff Stage Stamp Star Station Stick Stock Stone Storm Straw Stream Strike String Suit Sun Swing Switch ' +
  'Table Tablet Tail Tank Tap Teacher Temple Theatre Thumb Ticket Tie Tiger Time Toast Tooth Torch Tower Track Train Trap Tree Triangle Trip Trunk Tube Turkey Umbrella Vacuum Van Vet Violin Volcano Wall Watch Water Wave Web Well Whale Whip Whistle Wind Window Wing Wire Witch Wolf Worm Yard').split(' ');
const SG_TEAMS = ['Red', 'Blue'];
const SG_MAX = 9; // the biggest number a clue can have
const sgTeam = i => i % 2; // seats take turns: Red, Blue, Red...

GAMES.signals = {
  id: 'signals', name: 'Secret Signals', min: 4, max: 10,
  blurb: 'Two teams, one-word clues. Find your words and dodge the trap.',
  lengths: { short: 'One board', standard: 'Best of 3 boards' },
  options: [{ id: 'unlimited', label: 'Unlimited guesses each turn', on: false }],
  rules: [
    'Two teams, <b>Red</b> and <b>Blue</b>. Each has one <b>signaller</b>, who can see which of the 25 words belong to whom. Everyone else on the team guesses.',
    'On your turn the signaller gives <b>one word</b> as a clue, and a <b>number</b>: how many of your words it points to. The clue can\'t be a word on the board.',
    'The team taps a word <b>once to suggest it, twice to open it</b>. Your colour: keep going, up to one more than the number. Anything else ends your turn.',
    'The one <b>trap</b> word loses the board at once.',
    'First team to open all its words wins the board. The signallers change each board.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand;
    const s = { names, n: names.length, boards: opts.length === 'short' ? 1 : 3, round: 0, wins: [0, 0], scores: names.map(() => 0), rnd, unlimited: !!opts.unlimited, tries: 0, used: [], first: Math.floor(rnd() * 2), idle: 0, auto: null };
    sgBoard(s);
    return s;
  },
  waiting(s) {
    if (s.phase === 'clue' || s.phase === 'count') return [sgSignaller(s, s.turn)];
    if (s.phase === 'guess') return sgGuessers(s, s.turn);
    if (s.phase === 'end') return s.names.map((_, i) => i).filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'clue' && m.t === 'clue' && i === sgSignaller(s, s.turn)) {
      const word = tidy(m.text, 24);
      if (!word) return false;
      if (!sgClueOk(s, word)) { s.bad = word; s.tries++; return true; } // (said back to them, so they can try another)
      s.clue = { word, n: 0 };
      s.idle = 0;
      s.phase = 'count'; // (same countdown: typing and picking the number share it)
      return true;
    }
    if (s.phase === 'count' && m.t === 'count' && i === sgSignaller(s, s.turn) && Number.isInteger(m.n) && m.n >= 1 && m.n <= SG_MAX) {
      s.clue.n = m.n;
      sgStartGuessing(s);
      return true;
    }
    if (s.phase === 'guess' && sgGuessers(s, s.turn).includes(i)) {
      if (m.t === 'stop' && s.opened > 0) { sgPass(s); return true; }
      if (m.t !== 'tap' || !Number.isInteger(m.i) || !s.words[m.i] || s.open[m.i]) return false;
      s.idle = 0;
      if (s.pick !== m.i) { s.pick = m.i; return true; }
      sgOpen(s, m.i);
      return true;
    }
    if (s.phase === 'end' && m.t === 'ready') {
      s.ready[i] = true;
      if (s.ready.every(Boolean)) sgNext(s);
      return true;
    }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'end') return sgNext(s);
    if (++s.idle >= 6) return sgOver(s); // (nobody is playing any more)
    if (s.phase === 'count') sgStartGuessing(s, 1);
    else sgPass(s);
  },
  view(s, me) {
    const team = me < 0 ? null : sgTeam(me), signaller = me >= 0 && me === sgSignaller(s, team), ended = s.phase === 'end';
    const mine = s.phase === 'guess' && team === s.turn && !signaller;
    const left = t => s.key.filter((k, i) => k === t && !s.open[i]).length;
    const cells = s.words.map((word, i) => ({ word, colour: s.open[i] || signaller || ended ? String(s.key[i]) : null, open: s.open[i], pick: s.phase === 'guess' && s.pick === i }));
    const turn = SG_TEAMS[s.turn], giver = s.names[sgSignaller(s, s.turn)];
    let head, sub, ctrl = null;
    if (s.phase === 'clue' || s.phase === 'count') {
      head = `${turn}'s turn`;
      sub = `${giver} is thinking of a clue`;
      if (me === sgSignaller(s, s.turn)) ctrl = s.phase === 'clue'
        ? { kind: 'write', t: 'clue', label: s.bad ? `"${s.bad}" won't work (${s.tries}). One word, not on the board` : 'One word that links some of your words (not a word on the board)', placeholder: 'Your clue', max: 24, button: 'Next' }
        : { kind: 'choose', t: 'count', field: 'n', label: `"${s.clue.word}": how many words?`, options: Array.from({ length: SG_MAX }, (_, k) => ({ label: String(k + 1), value: k + 1 })) };
    } else if (s.phase === 'guess') {
      head = `${s.clue.word}: ${s.clue.n}`;
      sub = s.unlimited ? `${turn} is guessing` : `${turn} is guessing (${s.clue.n + 1 - s.opened} left)`;
      if (mine) ctrl = s.opened > 0 ? { kind: 'buttons', buttons: [{ label: 'Stop guessing', move: { t: 'stop' } }] } : { kind: 'wait', still: true, text: 'Tap a word, then tap it again to open it' };
    } else {
      head = `${SG_TEAMS[s.winner]} wins the board!`;
      sub = s.why;
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: sgDone(s) ? 'See who won' : 'Next board', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Red ${left(0)} left · Blue ${left(1)} left${s.boards > 1 ? ` · boards ${s.wins[0]}-${s.wins[1]}` : ''}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: `${SG_TEAMS[sgTeam(i)]}${i === sgSignaller(s, sgTeam(i)) ? ' signaller' : ''}` })),
      secret: me < 0 ? null : { label: `You're on team ${SG_TEAMS[team]}`, text: signaller ? 'SIGNALLER' : 'GUESSER' },
      stage: [{ k: 'prompt', text: head, sub }, { k: 'grid', cells, tap: mine }],
      ctrl,
      intro: s.phase === 'clue' && !s.bad ? { key: s.tick, text: `${turn}'s turn`, sub: `${giver} gives the clue`, tone: `c${s.turn}`, quick: true } : null,
    };
  },
  bot(s, i) {
    if (s.phase === 'end') return { t: 'ready' };
    if (s.phase === 'clue') return { t: 'clue', text: pick(['Thing', 'Place', 'Animal', 'Stuff', 'Outdoors'].filter(w => sgClueOk(s, w)), s.rnd) };
    if (s.phase === 'count') return { t: 'count', n: 2 };
    if (s.pick != null && !s.open[s.pick]) return { t: 'tap', i: s.pick };
    if (s.opened && s.rnd() < 0.3) return { t: 'stop' };
    return { t: 'tap', i: pick(s.words.map((_, k) => k).filter(k => !s.open[k]), s.rnd) };
  },
};

// Each team's signaller, moving on one player each board.
const sgSignaller = (s, team) => { const seats = s.names.map((_, i) => i).filter(i => sgTeam(i) === team); return seats[(s.round - 1) % seats.length]; };
const sgGuessers = (s, team) => s.names.map((_, i) => i).filter(i => sgTeam(i) === team && i !== sgSignaller(s, team));
// One word, and not one on the board (or part of one, either way round).
function sgClueOk(s, text) {
  const c = norm(text);
  if (!c || /\s/.test(text)) return false;
  return !s.words.some((w, i) => { const b = norm(w); return !s.open[i] && (b === c || (c.length >= 3 && b.length >= 3 && (b.includes(c) || c.includes(b)))); });
}
function sgBoard(s) {
  s.round++;
  let pool = SG_WORDS.filter(w => !s.used.includes(w));
  if (pool.length < 25) { s.used = []; pool = [...SG_WORDS]; }
  s.words = shuffle(pool, s.rnd).slice(0, 25);
  s.used.push(...s.words);
  s.turn = (s.first + s.round - 1) % 2;
  // 9 for the team that starts, 8 for the other, 7 for nobody ('n') and the trap ('x').
  s.key = shuffle([...Array(9).fill(s.turn), ...Array(8).fill(1 - s.turn), ...Array(7).fill('n'), 'x'], s.rnd);
  s.open = s.words.map(() => false);
  s.ready = s.names.map(() => false);
  sgTurn(s);
}
function sgTurn(s) {
  s.phase = 'clue';
  s.clue = null;
  s.bad = null;
  s.pick = null;
  s.opened = 0;
  countdown(s, 120000);
}
function sgStartGuessing(s, n) {
  if (n) s.clue.n = n;
  s.phase = 'guess';
  countdown(s, 90000);
}
function sgPass(s) { s.turn = 1 - s.turn; sgTurn(s); }
function sgOpen(s, i) {
  s.open[i] = true;
  s.pick = null;
  s.opened++;
  const k = s.key[i];
  if (k === 'x') { fx(s, 'trap', 'The trap!', null, true); return sgWin(s, 1 - s.turn, `${SG_TEAMS[s.turn]} opened the trap.`); }
  for (const t of [s.turn, 1 - s.turn]) if (s.key.every((c, j) => c !== t || s.open[j])) return sgWin(s, t, `${SG_TEAMS[t]} found all their words.`);
  if (k !== s.turn) { fx(s, 'say', k === 'n' ? 'No one\'s word!' : `${SG_TEAMS[k]}'s word!`, null, true, { tone: 'no' }); return sgPass(s); }
  fx(s, 'say', 'Correct!', null, true, { tone: 'yes' });
  if (!s.unlimited && s.opened > s.clue.n) return sgPass(s);
  countdown(s, 90000);
}
function sgWin(s, team, why) {
  s.winner = team;
  s.why = why;
  s.wins[team]++;
  s.names.forEach((_, i) => { if (sgTeam(i) === team) s.scores[i]++; });
  fx(s, 'say', `${SG_TEAMS[team]} wins!`, null, true);
  s.phase = 'end';
  s.ready = s.names.map(() => false);
  countdown(s, 30000);
}
const sgDone = s => s.wins.some(w => w > s.boards / 2);
function sgNext(s) {
  s.auto = null;
  if (!sgDone(s) && s.idle < 6) return sgBoard(s);
  sgOver(s);
}
function sgOver(s) {
  s.auto = null;
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Team', 'Boards'], rows: places.map(i => ({ seat: i, cells: [SG_TEAMS[sgTeam(i)], s.scores[i]] })), teams: true };
}
