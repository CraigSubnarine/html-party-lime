// Charades: two teams, played out loud in one room. On your turn your phone shows something to act out with no talking,
// and your team shouts guesses. Tap Got it (a point for the team) or Pass (three a turn) for the next one, until the
// 60 seconds run out. Everyone sees what kind of thing it is and how many words, never the answer. Everyone acts once
// (Short) or twice; on an uneven team some act again, so both teams get the same number of turns.
const CH_WORDS = [
  ['Something you do', 'brushing your teeth|changing a tyre|walking a dog|taking a selfie|flying a kite|washing the dishes|riding a horse|milking a cow|blowing up a balloon|threading a needle|making a pizza|wrapping a present|hanging out the washing|changing a nappy|putting on make-up|shaving|sneezing|climbing a ladder|catching a bus|rowing a boat|directing traffic|eating spaghetti|chopping onions|swatting a mosquito|looking for your keys|parking a car|building a sandcastle|blowing out candles|falling asleep on a bus|getting a haircut|peeling a banana|painting a wall|digging a hole|mowing the lawn|conducting an orchestra|opening a stuck jar|walking on hot sand|stepping on a toy|crossing a rope bridge|sharing an umbrella|trying on tight jeans|assembling furniture|singing in the shower|ironing a shirt|missing the bus|proposing marriage|vacuuming the stairs|untangling cables|sneaking in late|taking out the rubbish'],
  ['Animal', 'elephant|kangaroo|penguin|snake|gorilla|giraffe|crab|flamingo|frog|chicken|shark|octopus|bat|sloth|peacock|rabbit|turtle|lion|horse|cat|spider|seal|woodpecker|crocodile|bee|scorpion|camel|squirrel|owl|worm|bull|polar bear|butterfly|goldfish|hamster'],
  ['Job', 'dentist|firefighter|pilot|barber|waiter|teacher|magician|police officer|boxer|surgeon|astronaut|chef|photographer|plumber|tailor|lifeguard|referee|window cleaner|postman|farmer|ballet dancer|cashier|bus driver|news reader|security guard|weather presenter|tour guide|zookeeper|gardener|detective|clown|lumberjack|DJ|auctioneer|judge'],
  ['Sport or game', 'tennis|bowling|golf|swimming|archery|weightlifting|surfing|ice skating|karate|basketball|football|cricket|darts|fishing|table tennis|skipping rope|tug of war|chess|hide and seek|boxing|pole vault|gymnastics|baseball|skiing|sumo wrestling|snooker|volleyball|hopscotch|musical chairs|arm wrestling|limbo|scuba diving|fencing|skateboarding|bobsleigh'],
  ['Film or TV show', 'Titanic|Jaws|The Lion King|Frozen|Spider-Man|Batman|Harry Potter|Star Wars|Jurassic Park|Finding Nemo|Toy Story|King Kong|The Karate Kid|Ghostbusters|Home Alone|Rocky|Mission Impossible|Pirates of the Caribbean|The Jungle Book|Snow White|Cinderella|Superman|Shrek|The Little Mermaid|Black Panther|Men in Black|Beauty and the Beast|The Wizard of Oz|Mary Poppins|Transformers|Sleeping Beauty|Night at the Museum|The Lord of the Rings|Dancing with the Stars|Peter Pan'],
  ['Thing', 'washing machine|toaster|helicopter|umbrella|guitar|vending machine|alarm clock|escalator|trampoline|hula hoop|chewing gum|traffic light|roller coaster|toothbrush|drum kit|bow and arrow|fire extinguisher|hammock|yo-yo|scarecrow|candle|kettle|teapot|robot|statue|parachute|wheelbarrow|telescope|jack-in-the-box|popcorn|bagpipes|revolving door|remote control|wedding ring|bubble wrap'],
  ['Person or character', 'zombie|pirate|vampire|mummy|cowboy|ninja|superhero|mermaid|witch|Santa Claus|the tooth fairy|Frankenstein|a baby|a king|a robot butler|a spy|a mime|Tarzan|Robin Hood|Dracula|a werewolf|a caveman|a ghost|a bride|an opera singer|a rock star|a supermodel|a knight in armour|Sherlock Holmes|a sleepwalker'],
].flatMap(([kind, words]) => words.split('|').map(word => ({ kind, word })));
const CH_TIME = 60000, CH_PASSES = 3;

GAMES.charades = {
  id: 'charades', name: 'Charades', min: 4, max: 10,
  blurb: 'Two teams. Act it out with no talking while your team shouts.',
  lengths: { short: 'Everyone acts once', standard: 'Everyone acts twice' },
  rules: [
    'Play it <b>together in one room</b>. Two teams, <b>Red</b> and <b>Blue</b>, take turns.',
    'When you\'re up, your phone shows something to <b>act out</b>. No talking, no sounds and no pointing at things in the room!',
    'Your team shouts guesses. When they have it, tap <b>Got it</b> for a point and the next one comes. Stuck? You can <b>pass three times</b>.',
    'Each turn is <b>60 seconds</b>. The other team watches for cheating.',
    'The team with the most points wins.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand, old = new Set(opts.seen ?? []), n = names.length;
    const teams = [0, 1].map(t => shuffle(names.map((_, i) => i).filter(i => sgTeam(i) === t), rnd));
    const s = { names, n, teams, turns: 2 * teams[0].length * (opts.length === 'short' ? 1 : 2), round: 0, first: Math.floor(rnd() * 2), points: [0, 0], rnd, auto: null, used: [] };
    s.deck = [...shuffle(CH_WORDS.filter(w => old.has(w.word)), rnd), ...shuffle(CH_WORDS.filter(w => !old.has(w.word)), rnd)];
    s.used = s.deck.slice(-6 * s.turns).map(w => w.word); // (about what a game gets through; remembered by the host's phone)
    chTurn(s);
    return s;
  },
  waiting(s) {
    if (s.phase === 'ready' || s.phase === 'act') return [s.actor];
    if (s.phase === 'recap') return s.names.map((_, i) => i).filter(i => !s.ready[i]);
    return [];
  },
  apply(s, i, m) {
    if (s.phase === 'ready' && m.t === 'go' && i === s.actor) { s.phase = 'act'; chDraw(s); countdown(s, CH_TIME); return true; }
    if (s.phase === 'act' && i === s.actor) {
      if (m.t === 'stop') { chRecap(s); return true; }
      if ((m.t !== 'got' && m.t !== 'pass') || m.k !== s.log.length || (m.t === 'pass' && !s.passes)) return false; // (k: the one on the screen, so an old tap can't count for the next)
      s.log.push({ ...s.card, right: m.t === 'got' });
      if (m.t === 'got') { s.points[s.team]++; fx(s, 'say', 'Got it!', null, false, { tone: 'yes' }); } else s.passes--;
      chDraw(s);
      return true;
    }
    if (s.phase === 'recap' && m.t === 'ready') { s.ready[i] = true; if (s.ready.every(Boolean)) chTurn(s); return true; }
    return false;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'act') chRecap(s);
    else chTurn(s); // (not ready in time: their turn is skipped)
  },
  view(s, me) {
    const actor = s.names[s.actor], team = SG_TEAMS[s.team], mine = me === s.actor, ours = me >= 0 && sgTeam(me) === s.team;
    const got = s.log.filter(x => x.right).length;
    let stage, ctrl = null;
    if (s.phase === 'ready') {
      stage = [{ k: 'prompt', text: mine ? "You're acting!" : `${actor} is up`, sub: mine ? 'No talking, no sounds, no pointing at things' : ours ? 'Your team: get ready to shout!' : `${team} is guessing` }];
      if (mine) ctrl = { kind: 'buttons', buttons: [{ label: "I'm ready", move: { t: 'go' }, primary: true }] };
    } else if (s.phase === 'act') {
      const words = s.card.word.split(/[ -]/).length, hint = `${s.card.kind} · ${words} word${words > 1 ? 's' : ''}`;
      if (mine) {
        stage = [{ k: 'big', text: s.card.word }, { k: 'prompt', small: true, text: hint, sub: `${got} so far` }];
        const k = s.log.length;
        ctrl = { kind: 'buttons', guard: true, buttons: [{ label: 'Got it!', move: { t: 'got', k }, primary: true, big: true }, ...(s.passes ? [{ label: `Pass (${s.passes} left)`, move: { t: 'pass', k } }] : []), { label: 'End my turn', move: { t: 'stop' }, quiet: true }] };
      } else stage = [{ k: 'prompt', text: me < 0 ? `${team}, shout it out!` : ours ? 'Shout it out!' : 'Watch for cheating!', sub: `${actor} is acting · ${hint}` }, chList(s, `${got} so far`)];
    } else if (s.phase === 'recap') {
      stage = [{ k: 'prompt', text: `${got} for ${team}`, sub: `Acted by ${actor}` }, ...(s.log.length || s.card ? [chList(s, 'This turn')] : [])];
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: '' } : { kind: 'buttons', buttons: [{ label: s.round >= s.turns ? 'See who won' : 'Next turn', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Red ${s.points[0]} - Blue ${s.points[1]} · ${s.round} of ${s.turns}`,
      players: s.names.map((_, i) => ({ score: s.points[sgTeam(i)], tag: i === s.actor && s.phase !== 'recap' ? `${SG_TEAMS[sgTeam(i)]} acting` : SG_TEAMS[sgTeam(i)] })),
      secret: null, stage: stage ?? [], ctrl,
      intro: s.phase === 'ready' ? { key: s.round, text: `${team}'s turn`, sub: mine ? 'You act!' : `${actor} acts`, tone: `c${s.team}` } : null,
    };
  },
  bot(s) {
    if (s.phase === 'ready') return { t: 'go' };
    if (s.phase === 'act') return s.log.length > 5 ? { t: 'stop' } : { t: s.passes && s.rnd() < 0.3 ? 'pass' : 'got', k: s.log.length };
    return { t: 'ready' };
  },
};

const chList = (s, title) => ({ k: 'list', title, items: [...s.log, ...(s.phase === 'recap' && s.card ? [{ ...s.card, late: true }] : [])].slice(-12).reverse().map(x => ({ text: x.word, tag: x.right ? 'Got it' : x.late ? 'Out of time' : 'Passed', win: !!x.right })) });
function chDraw(s) {
  if (!s.deck.length) s.deck = shuffle([...CH_WORDS], s.rnd); // (a very long game: go round again)
  s.card = s.deck.pop();
}
function chTurn(s) {
  s.auto = null;
  if (s.round >= s.turns) {
    const pts = i => s.points[sgTeam(i)], places = s.names.map((_, i) => i).sort((a, b) => pts(b) - pts(a));
    s.phase = 'done';
    s.over = { places, head: ['Team', 'Points'], rows: places.map(i => ({ seat: i, cells: [SG_TEAMS[sgTeam(i)], pts(i)] })), teams: true };
    return;
  }
  s.team = (s.first + s.round) % 2;
  s.actor = s.teams[s.team][Math.floor(s.round / 2) % s.teams[s.team].length];
  s.round++;
  s.log = [];
  s.card = null;
  s.passes = CH_PASSES;
  s.ready = s.names.map(() => false);
  s.phase = 'ready';
  countdown(s, 30000);
}
function chRecap(s) {
  s.phase = 'recap';
  countdown(s, 15000);
}
