// Broken Telephone (plays like Gartic Phone; its id is still 'commess', the leaderboard's key). Everyone writes a line for someone else to draw. Then the
// books go round the room: draw the line you're handed, or write what the drawing you're handed shows, until each book
// has a page from everyone (Short: up to 5 pages). Then the album: every book page by page, each page next to the one it
// came from, and everyone taps ❤ on the pages they love: 100 points a ❤ to whoever made it. Most points wins.
// A drawing is strokes, not an image, on a 600 x 600 page (10-45 KB a page, under the room's 256 KB a message):
//   a line drawn by hand  [colour, size, x0, y0, x1, y1, ...]
//   a shape               [colour, size, 'line' | 'rect' | 'oval' | 'tri', filled 0/1, x0, y0, x1, y1]
//   the background        ['bg', '#rrggbb'] (first, only if it isn't white)
// colour is a number in CM_COLORS, a '#rrggbb' from the picker, or -1 for the eraser (whatever the background is).
// The host checks every drawing a guest sends (cmStrokes): known parts only, numbers on the page, capped.
const CM_W = 600;
const CM_COLORS = ['#1b1b1b', '#ffffff', '#9a9a9a', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#8d5a2b'];
const CM_COLOR_NAMES = ['Black', 'White', 'Grey', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Brown'];
const CM_SIZES = [5, 14, 34];
const CM_MAX = 4000; // points in one drawing
const CM_GUESSES = ['A potato with feelings', 'Abstract art', 'My uncle on a Sunday', 'A very sad cloud', 'Spaghetti?', 'A cat, probably', 'A hot dog in space', 'The traffic on the highway'];
const CM_SHAPES = ['line', 'rect', 'oval', 'tri'];
const CM_TIME = { write: 1, draw: 1, describe: 1 }; // the phases where people make a page
const CM_DRAW_SECS = [30, 60, 80, 120, 180, 0], CM_TYPE_SECS = [20, 30, 45, 60, 90, 0]; // 0: no limit
const cmHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

GAMES.commess = {
  id: 'commess', name: 'Broken Telephone', min: 3, max: 10,
  blurb: 'Write, draw, guess, repeat. Like Gartic Phone.',
  lengths: { short: 'Books of up to 5 pages', standard: 'Every book goes round the whole room' },
  ownTimer: true, // (its two settings below take the place of the Timer row)
  options: [
    { id: 'drawSecs', label: 'Time to draw', on: 80, choices: CM_DRAW_SECS.map(v => [v, v ? `${v} seconds` : 'No limit']) },
    { id: 'typeSecs', label: 'Time to type', on: 45, choices: CM_TYPE_SECS.map(v => [v, v ? `${v} seconds` : 'No limit']) },
    { id: 'adults', label: 'Adults pack (18+)', on: false },
  ],
  rules: [
    'Everyone <b>writes a line</b> for someone else to draw: a thing, a person, something happening. Send it blank and you get one of ours.',
    'Drawing tools: pen, <b>eraser</b>, line, box, oval and triangle (turn on <b>Fill</b> for solid shapes), any <b>colour</b>, and a <b>background</b> colour. The host sets how long you get.',
    'The books go round. You get the last page of somebody\'s book: words? <b>Draw them.</b> A drawing? <b>Write what it shows.</b> Nobody sees the earlier pages.',
    'Short game: books of up to 5 pages. Full game: every book goes round the whole room.',
    '<b>The album:</b> every book is shown page by page, so you see how far the line drifted. Tap <b>❤ Love it</b> on the pages you love: 100 points a ❤ to whoever made the page.',
    'Most points wins. When the time runs out, what you\'ve drawn or typed so far is sent. Pages aren\'t saved, and the family filter stars out swearing unless the adults pack is on.',
  ],
  start(names, opts) {
    const rnd = opts.rnd ?? rand, n = names.length;
    const s = { names, n, pages: opts.length === 'short' ? Math.min(n, 5) : n, scores: names.map(() => 0), adults: !!opts.adults, rnd, auto: null, k: -1 };
    s.secs = { draw: CM_DRAW_SECS.includes(opts.drawSecs) ? opts.drawSecs : 80, type: CM_TYPE_SECS.includes(opts.typeSecs) ? opts.typeSecs : 45 };
    // Book b's page k is made by order[(b + shift[k]) % n]: everyone once per book, and a different neighbour each page.
    s.order = shuffle(names.map((_, i) => i), rnd);
    s.shift = [0, ...shuffle(Array.from({ length: n - 1 }, (_, j) => j + 1), rnd)];
    const starts = shuffle([...COMMESS_STARTS, ...(s.adults ? COMMESS_STARTS_ADULTS : [])], rnd);
    s.suggest = names.map((_, i) => starts[i % starts.length]);
    s.books = names.map(() => Array(s.pages).fill(null));
    s.likes = names.map(() => Array.from({ length: s.pages }, () => []));
    cmNext(s);
    return s;
  },
  waiting(s) {
    if (!CM_TIME[s.phase]) return [];
    return s.names.map((_, i) => i).filter(i => s.books[cmBook(s, i)][s.k] == null);
  },
  canAct: (s, i) => s.phase === 'album' && cmCanLike(s, i), // (a ❤ is optional, so nobody is waited for)
  apply(s, i, m) {
    if (s.phase === 'album') {
      if (m.t !== 'like' || !cmCanLike(s, i)) return false;
      s.likes[s.book][s.page].push(i);
      return true;
    }
    if (!CM_TIME[s.phase]) return false;
    const b = cmBook(s, i);
    if (s.books[b][s.k] != null) return false;
    if (s.phase === 'draw') {
      const d = m.t === 'draw' && cmStrokes(m.d);
      if (!d) return false;
      s.books[b][s.k] = { by: i, d };
    } else {
      const t = m.t === 'text' ? tidy(m.text, 80) : null;
      if (t == null || (!t && s.phase === 'describe')) return false;
      s.books[b][s.k] = { by: i, text: t || s.suggest[i] };
    }
    if (!this.waiting(s).length) cmNext(s);
    return true;
  },
  advance(s) {
    s.auto = null;
    if (s.phase === 'album') return cmTurnPage(s);
    if (s.phase === 'loved') { s.book++; return cmShowBook(s); }
    // Time's up: whoever hasn't sent a page gets a blank one (or one of our lines on page 1).
    for (const i of this.waiting(s)) s.books[cmBook(s, i)][s.k] = s.phase === 'draw' ? { by: i, d: [] } : { by: i, text: s.phase === 'write' ? s.suggest[i] : null };
    cmNext(s);
  },
  view(s, me) {
    const name = i => s.names[i], players = s.names.map((_, i) => ({ score: s.scores[i], tag: '' }));
    let stage, ctrl = null, title = 'The album';
    if (CM_TIME[s.phase]) {
      const w = this.waiting(s);
      players.forEach((p, i) => { p.tag = w.includes(i) ? '' : 'Done'; });
      title = `Page ${s.k + 1} of ${s.pages}`;
      const last = me >= 0 && s.k > 0 ? s.books[cmBook(s, me)][s.k - 1] : null;
      if (me < 0) stage = [{ k: 'prompt', text: { write: "Everyone's writing a first line", draw: "Everyone's drawing", describe: "Everyone's working out a drawing" }[s.phase], sub: '' }];
      else if (!w.includes(me)) stage = [{ k: 'prompt', text: 'Sent!', sub: '' }];
      else if (s.phase === 'write') {
        stage = [{ k: 'prompt', text: 'Write something to draw', sub: 'Someone else will draw it' }];
        ctrl = { kind: 'write', t: 'text', placeholder: `e.g. ${s.suggest[me]}`, max: 80, button: 'Send', optional: true, auto: true };
      } else if (s.phase === 'draw') {
        stage = [last.text == null ? { k: 'prompt', text: 'Draw anything you like!', sub: "They didn't write anything" } : { k: 'page', cap: 'Draw this', text: clean(last.text, s.adults), small: true }];
        ctrl = { kind: 'draw', t: 'draw', auto: true };
      } else {
        stage = [{ k: 'page', cap: last.d.length ? 'What is this?' : "They didn't draw anything! Write whatever you like.", d: last.d }];
        ctrl = { kind: 'write', t: 'text', placeholder: 'Write what the drawing shows', max: 80, button: 'Send', auto: true };
      }
    } else if (s.phase === 'album') {
      const book = s.books[s.book], p = book[s.page];
      stage = [{ k: 'prompt', text: `${name(book[0].by)}'s book`, sub: `Page ${s.page + 1} of ${s.pages}` }];
      if (s.page > 0) stage.push(cmPage(s, book[s.page - 1], s.page - 1, true));
      stage.push(cmPage(s, p, s.page, false));
      ctrl = me < 0 ? null : p.by === me ? { kind: 'wait', still: true, text: 'This page is yours!' }
        : s.likes[s.book][s.page].includes(me) ? { kind: 'wait', still: true, text: '❤ Loved it!' } : { kind: 'buttons', buttons: [{ label: '❤ Love it', move: { t: 'like' }, primary: true }] };
    } else if (s.phase === 'loved') {
      const book = s.books[s.book], counts = s.likes[s.book].map(l => l.length), top = Math.max(...counts);
      stage = [{ k: 'prompt', text: `${name(book[0].by)}'s book`, sub: top ? 'The most loved pages' : 'No ❤ for this one' },
        { k: 'list', items: book.map((p, k) => ({ seat: p.by, text: p.d ? (p.d.length ? 'drew it' : "didn't draw") : p.text == null ? '(nothing written)' : `"${clean(p.text, s.adults)}"`, tag: counts[k] ? `❤ ${counts[k]}` : '', win: top > 0 && counts[k] === top })) }];
    } else {
      stage = [{ k: 'scores', title: 'Final scores', items: s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]).map(i => ({ seat: i, score: s.scores[i] })) }];
    }
    const go = { write: ['Write!', 'Something for a friend to draw'], draw: ['Draw!', ''], describe: ['What is it?', 'Say what you see'] }[s.phase];
    const intro = go ? { key: s.k, text: go[0], sub: go[1] } : s.phase === 'album' ? { key: `b${s.book}`, text: `${name(s.books[s.book][0].by)}'s book`, sub: "Let's see what happened" } : null;
    return { title, players, secret: null, stage, ctrl, intro };
  },
  bot(s) {
    if (s.phase === 'draw') return { t: 'draw', d: cmScribble(s.rnd) };
    return { t: 'text', text: s.phase === 'write' ? '' : pick(CM_GUESSES, s.rnd) };
  },
};

const cmBook = (s, i) => (((s.order.indexOf(i) - s.shift[s.k]) % s.n) + s.n) % s.n;
const cmCanLike = (s, i) => i >= 0 && s.books[s.book][s.page].by !== i && !s.likes[s.book][s.page].includes(i);
const cmPageTime = s => (s.books[s.book][s.page].d ? 8000 : 5000);
function cmPage(s, p, k, small) {
  const who = s.names[p.by];
  if (p.d) return { k: 'page', cap: p.d.length ? `${who} drew` : `${who} didn't draw anything`, d: p.d, small };
  return { k: 'page', cap: `${who} ${k === 0 ? 'started with' : 'wrote'}`, text: p.text == null ? '(nothing written)' : clean(p.text, s.adults), small };
}
// The next page for everyone, or the album once the books are full.
function cmNext(s) {
  s.k++;
  if (s.k >= s.pages) { s.book = 0; return cmShowBook(s); }
  s.phase = s.k === 0 ? 'write' : s.k % 2 ? 'draw' : 'describe';
  const secs = s.phase === 'draw' ? s.secs.draw : s.secs.type;
  s.untimed = !secs; // (no limit: the countdown is never run, the host can skip)
  countdown(s, (secs || 60) * 1000);
}
function cmShowBook(s) {
  if (s.book >= s.n) return cmOver(s);
  s.page = 0;
  s.phase = 'album';
  s.untimed = false;
  countdown(s, cmPageTime(s));
}
// The album turns a page by itself; after a book's last page, its ❤s become points.
function cmTurnPage(s) {
  if (++s.page < s.pages) return countdown(s, cmPageTime(s));
  const counts = s.likes[s.book].map(l => l.length), top = Math.max(...counts);
  s.books[s.book].forEach((p, k) => { s.scores[p.by] += 100 * counts[k]; });
  if (top > 0 && counts.filter(c => c === top).length === 1) { const by = s.books[s.book][counts.indexOf(top)].by; fx(s, 'loved', `❤ ${s.names[by]}!`, by, true); }
  s.phase = 'loved';
  countdown(s, 5000);
}
function cmOver(s) {
  s.auto = null;
  const places = s.names.map((_, i) => i).sort((a, b) => s.scores[b] - s.scores[a]);
  s.phase = 'done';
  s.over = { places, head: ['Points'], rows: places.map(i => ({ seat: i, cells: [s.scores[i]] })), note: '100 points for every ❤' };
}
// A drawing from a guest, made safe: known parts, colours and sizes, whole numbers on the page, at most CM_MAX points.
function cmStrokes(d) {
  if (!Array.isArray(d)) return null;
  const out = [], at = v => Math.max(0, Math.min(CM_W, Math.round(+v) || 0));
  const colour = c => c === -1 || cmHex(c) || (Number.isInteger(c) && !!CM_COLORS[c]);
  let pts = 0, bg = null;
  for (const st of d.slice(0, 600)) {
    if (!Array.isArray(st)) continue;
    if (st[0] === 'bg') { if (cmHex(st[1])) bg = ['bg', st[1]]; continue; }
    if (!colour(st[0]) || !Number.isInteger(st[1]) || !CM_SIZES[st[1]]) continue;
    const shape = typeof st[2] === 'string';
    if (shape ? st.length !== 8 || !CM_SHAPES.includes(st[2]) : st.length < 4 || st.length % 2 || st.length > 2 + 2 * CM_MAX) continue;
    pts += shape ? 2 : (st.length - 2) / 2;
    if (pts > CM_MAX) break;
    out.push(shape ? [st[0], st[1], st[2], st[3] ? 1 : 0, ...st.slice(4).map(at)] : [st[0], st[1], ...st.slice(2).map(at)]);
  }
  return bg ? [bg, ...out] : out;
}
// A stand-in player's drawing: a circle, a line and a dot.
function cmScribble(rnd) {
  const r = () => Math.round(rnd() * CM_W), cx = 150 + r() / 2, cy = 150 + r() / 2, rad = 50 + r() / 8, circle = [pick([0, 3, 6, 7, 8], rnd), 1];
  for (let a = 0; a <= 24; a++) circle.push(Math.round(cx + rad * Math.cos((a / 24) * 2 * Math.PI)), Math.round(cy + rad * Math.sin((a / 24) * 2 * Math.PI)));
  return [circle, [0, 0, r(), r(), r(), r(), r(), r()], [pick([3, 4, 5, 9], rnd), 2, r(), r()]];
}
