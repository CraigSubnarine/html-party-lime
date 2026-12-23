// Trivia race: a general knowledge question with four answers, everyone at once. 500 points for a right answer, plus a
// speed bonus: 500 to the first right answer, 400 to the second, and so on.
// Each line: the question, the right answer, then three wrong ones.
const TRIVIA = `What is the biggest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury
How many continents are there?|7|5|6|8
What is the largest ocean?|Pacific|Atlantic|Indian|Arctic
What is the tallest land animal?|Giraffe|Elephant|Camel|Ostrich
What is the largest animal alive?|Blue whale|African elephant|Whale shark|Giraffe
Which is the fastest land animal?|Cheetah|Lion|Horse|Greyhound
How many legs does a spider have?|8|6|10|12
How many sides does a hexagon have?|6|5|7|8
What is the capital of Japan?|Tokyo|Kyoto|Osaka|Seoul
What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo|Salvador
What is the capital of France?|Paris|Lyon|Marseille|Nice
What is the capital of Egypt?|Cairo|Alexandria|Luxor|Giza
Which country is shaped like a boot?|Italy|Greece|Spain|Portugal
In which country are the pyramids of Giza?|Egypt|Mexico|Peru|Sudan
Which country gave the Statue of Liberty to the United States?|France|Britain|Spain|Italy
What is the longest river in South America?|Amazon|Orinoco|Paraná|Magdalena
On which continent is the Sahara Desert?|Africa|Asia|Australia|South America
What is the highest mountain above sea level?|Everest|K2|Kilimanjaro|Denali
What do bees make?|Honey|Silk|Milk|Wax paper
What gas do plants take in from the air?|Carbon dioxide|Oxygen|Helium|Hydrogen
What is frozen water called?|Ice|Steam|Dew|Fog
At what temperature does water boil at sea level, in Celsius?|100|90|120|80
What is the chemical symbol for gold?|Au|Ag|Gd|Go
What is H2O better known as?|Water|Salt|Sugar|Air
Which organ pumps blood around the body?|Heart|Liver|Lungs|Kidney
How many colours are usually named in a rainbow?|7|5|6|9
How many days are in a leap year?|366|365|364|367
Which month has the fewest days?|February|April|June|November
How many minutes are in two hours?|120|100|140|200
What is 12 times 12?|144|124|132|154
Which is the smallest prime number?|2|1|3|5
How many players from one team are on a football (soccer) pitch?|11|9|10|12
In which sport do you score a slam dunk?|Basketball|Volleyball|Tennis|Cricket
How many rings are on the Olympic flag?|5|4|6|7
In tennis, what word means zero points?|Love|Nil|Duck|Blank
How many strings does a standard guitar have?|6|4|5|7
How many keys does a full-size piano have?|88|76|96|66
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Picasso|Van Gogh
Who wrote Romeo and Juliet?|William Shakespeare|Charles Dickens|Jane Austen|Mark Twain
What is the name of the toy cowboy in Toy Story?|Woody|Buzz|Andy|Rex
What kind of fish is Nemo?|Clownfish|Goldfish|Angelfish|Pufferfish
What is the name of the snowman in Frozen?|Olaf|Sven|Kristoff|Hans
Which superhero is also known as Bruce Wayne?|Batman|Superman|Spider-Man|Iron Man
Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
In which year did people first walk on the Moon?|1969|1959|1972|1975
Which ship sank after hitting an iceberg in 1912?|Titanic|Lusitania|Bismarck|Mayflower
What is the hardest natural material?|Diamond|Iron|Granite|Quartz
Which bird cannot fly?|Penguin|Eagle|Swan|Parrot
What is a baby frog called?|Tadpole|Cub|Calf|Fry
Which metal is liquid at room temperature?|Mercury|Lead|Tin|Zinc
What is the main ingredient in guacamole?|Avocado|Peas|Cucumber|Spinach
Sushi comes from which country?|Japan|China|Thailand|Vietnam`.split('\n').map(l => l.split('|'));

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
    const s = { names, n: names.length, rounds: opts.length === 'short' ? 8 : 15, round: 0, scores: names.map(() => 0), rnd, deck: shuffle([...TRIVIA], rnd), auto: null };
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
      stage = [{ k: 'prompt', text: s.q, sub: 'Answer fast!' }, ...(me < 0 ? [{ k: 'list', items: s.options.map(text => ({ text })) }] : [])];
      if (me >= 0) ctrl = s.picks[me] != null ? { kind: 'wait', text: 'Locked in. Waiting for the others...' } : { kind: 'choose', t: 'pick', field: 'i', options: s.options.map((label, value) => ({ label, value })) };
    } else {
      const mine = me >= 0 ? (s.picks[me] === s.right ? { head: 'CORRECT!', tone: 'yes' } : { head: s.picks[me] == null ? 'TOO SLOW!' : 'WRONG!', tone: 'no' }) : { head: s.options[s.right], tone: 'yes' };
      stage = [{ k: 'prompt', text: s.q, sub: `The answer: ${s.options[s.right]}` }, { k: 'tally', ...mine, items: s.options.map((o, k) => ({ label: o, tone: k === s.right ? 'yes' : 'no', n: s.picks.filter(p => p === k).length, names: s.names.filter((_, v) => s.picks[v] === k) })) }];
      if (me >= 0) ctrl = s.ready[me] ? { kind: 'wait', text: 'Waiting for the others...' } : { kind: 'buttons', buttons: [{ label: s.round >= s.rounds ? 'See who won' : 'Next question', move: { t: 'ready' }, primary: true }] };
    }
    return {
      title: `Question ${s.round} of ${s.rounds}`,
      players: s.names.map((_, i) => ({ score: s.scores[i], tag: reveal && s.gain[i] ? `+${s.gain[i]}` : '' })),
      secret: null, stage, ctrl,
    };
  },
  bot(s) {
    if (s.phase === 'ask') return { t: 'pick', i: s.rnd() < 0.5 ? s.right : Math.floor(s.rnd() * 4) };
    return { t: 'ready' };
  },
};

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
  countdown(s, 8000);
}
