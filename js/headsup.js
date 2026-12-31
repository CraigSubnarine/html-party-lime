// On Your Head (plays like Heads Up): one phone, held on your forehead with the screen facing your friends. They shout
// clues for the word on it; flick the phone down when you get it, up to pass, before the time runs out. No motion
// (a laptop, or no permission)? Tap the right half for "got it" and the left half to pass.
// Tilt: the phone's gravity reading along the screen's normal (z). Phones disagree on its sign (iPhones have reported
// it upside down), so the sign is read when you tap Start (you're looking at the screen, so it faces up), and
// Settings has "Flip tilt directions" as a backup.
GAMES.headsup = {
  id: 'headsup', name: 'On Your Head', local: true, min: 1, max: 1,
  blurb: 'Phone on your forehead, friends shout clues. Like Heads Up.',
  lengths: { short: '60 seconds', standard: '90 seconds' },
  lengthLabels: ['60 seconds', '90 seconds'],
  options: [{ id: 'adults', label: 'Adults pack (18+)', on: false }],
  rules: [
    'Pick a category, then hold the phone on your <b>forehead</b>, screen facing your friends.',
    'They shout clues (or act it out) for the word on the screen. Don\'t say the word!',
    'Got it? <b>Flick the phone down</b>. Stuck? <b>Flick it up</b> to pass. Then bring it back level.',
    'No motion on this device? Tap the <b>right half</b> of the screen for got it, the <b>left half</b> to pass.',
    'Score as many as you can before the time runs out. If the flick goes the wrong way, flip it in Settings.',
  ],
};

const heads = { cat: store.get('party-headscat', 'animals'), words: [], at: 0, score: 0, log: [], end: 0, timer: null, sign: 1, armed: true, motion: false, playing: false };
function headsCats() {
  const adults = gameOpts('headsup').adults, cats = CATEGORIES.filter(c => adults || !c.adults);
  if (!cats.some(c => c.id === heads.cat)) heads.cat = cats[0].id;
  $('catPick').replaceChildren(...cats.map(c => { // (the phone's own picker: it scrolls, so there's room for any number)
    const best = save[`hb_${c.id}`], o = text('option', '', `${c.name}${c.adults ? ' (18+)' : ''}${best ? ` · best ${best}` : ''}`);
    o.value = c.id;
    return o;
  }));
  $('catPick').value = heads.cat;
}
$('catPick').addEventListener('change', e => { heads.cat = e.target.value; store.set('party-headscat', heads.cat); });

async function headsStart() {
  // Phones ask for permission to read the tilt; it has to be asked during the tap.
  try { if (typeof DeviceMotionEvent?.requestPermission === 'function') await DeviceMotionEvent.requestPermission(); } catch {}
  const cat = CATEGORIES.find(c => c.id === heads.cat) ?? CATEGORIES[0];
  const z = heads.lastZ ?? 0; // (the screen faces up as you tap Start; otherwise the first clear reading in the countdown)
  Object.assign(heads, { words: shuffle([...cat.words]), at: 0, score: 0, log: [], playing: false, armed: true, catName: cat.name, sign: Math.abs(z) > 3 ? Math.sign(z) : 1, signSet: Math.abs(z) > 3 });
  app.mode = 'heads';
  $('party').hidden = true;
  $('heads').hidden = false;
  $('heads').className = '';
  $('hWord').textContent = '';
  $('hTime').textContent = '';
  $('hScore').textContent = '';
  $('hHint').textContent = 'Phone on your forehead, screen facing out. Flick down: got it. Flick up: pass.';
  showScreen(null);
  try { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape'); } catch {} // (best effort: Android only)
  let n = 3;
  $('hCount').hidden = false;
  const count = () => {
    if (app.mode !== 'heads') return;
    if (n > 0) { $('hCount').textContent = String(n--); sfx.tick(); heads.timer = setTimeout(count, 900 * testSpeed); return; }
    $('hCount').hidden = true;
    heads.playing = true;
    heads.level = null;
    heads.factor = gameOpts('headsup').timer;
    heads.end = heads.factor ? Date.now() + (app.length === 'short' ? 60000 : 90000) * heads.factor * testSpeed : Infinity; // (no timer: till you tap Stop)
    $('hHint').textContent = heads.motion ? 'Flick down: got it · Flick up: pass' : 'Tap right: got it · Tap left: pass';
    headsShow();
    headsTick();
  };
  count();
}
function headsShow() {
  if (heads.at >= heads.words.length) { heads.words.push(...shuffle([...heads.words])); } // (ran out: go round again)
  $('heads').className = '';
  $('hWord').textContent = heads.words[heads.at];
  $('hScore').textContent = `${heads.score} ✓`;
}
// The feedback form (js/arcade.js) is open: the clock and the tilting wait for it.
const reporting = () => !!document.getElementById('arcade-suggest')?.open;
function headsTick() {
  if (!heads.playing) return;
  if (reporting()) { heads.end += 200; heads.timer = setTimeout(headsTick, 200); return; }
  const left = Math.max(0, heads.end - Date.now());
  $('hTime').textContent = left === Infinity ? '' : `${Math.ceil(left / 1000)}`;
  if (left <= 0) return headsDone();
  if (left < 5000 && Math.ceil(left / 1000) !== heads.lastS) { heads.lastS = Math.ceil(left / 1000); sfx.tick(); }
  heads.timer = setTimeout(headsTick, 200);
}
// A word answered: got it (right) or passed. A short flash, then the next word.
function headsMark(right) {
  if (!heads.playing || heads.busy || reporting()) return;
  heads.busy = true;
  heads.log.push({ word: heads.words[heads.at], right });
  if (right) heads.score++;
  $('heads').className = right ? 'right' : 'pass';
  $('hWord').textContent = right ? 'GOT IT!' : 'PASS';
  if (!calm()) $('hWord').animate([{ transform: `translateY(${right ? -60 : 60}px) scale(.6)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
  if (right) sfx.right(); else sfx.pass();
  navigator.vibrate?.(right ? 40 : [20, 40, 20]);
  setTimeout(() => { heads.busy = false; heads.at++; if (heads.playing) headsShow(); }, 700 * testSpeed);
}
function headsDone() {
  heads.playing = false;
  clearTimeout(heads.timer);
  $('heads').className = 'done';
  $('hWord').textContent = heads.factor ? "TIME'S UP!" : 'FINISHED!';
  sfx.win();
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
  setTimeout(headsResults, 1300 * testSpeed);
}
function headsResults() {
  if (app.mode !== 'heads') return;
  const best = Math.max(save[`hb_${heads.cat}`] || 0, heads.score), newBest = heads.score > (save[`hb_${heads.cat}`] || 0) && heads.score > 0;
  // Bests count only with the normal time or less, so the leaderboard stays fair.
  const counts = heads.factor > 0 && heads.factor <= 1;
  if (counts) { save[`hb_${heads.cat}`] = best; save.heads = Math.max(save.heads || 0, heads.score); }
  store.set('party-save', save);
  $('overTitle').textContent = `${heads.score} GOT!`;
  const t = $('overTable');
  t.replaceChildren(...heads.log.map(l => { const tr = document.createElement('tr'); tr.append(text('td', '', l.word), text('td', '', l.right ? '✓' : 'pass')); if (l.right) tr.className = 'me'; return tr; }));
  $('overNote').textContent = counts ? `${heads.catName}${newBest ? ' · New best!' : ` · Best ${best}`}` : `${heads.catName} · Extra time: doesn't count for your best`;
  $('overWins').textContent = '';
  $('overRank').textContent = '';
  $('againBtn').hidden = false;
  $('otherCatBtn').hidden = false;
  $('overWait').hidden = true;
  $('overMenu').textContent = 'Main menu';
  if (newBest && counts) confetti();
  showScreen('over');
  if (account.user && save.heads > (save.posted_headsup || 0)) { save.posted_headsup = save.heads; store.set('party-save', save); account.post(save.heads, 'headsup'); }
}
function headsStop() {
  heads.playing = false;
  clearTimeout(heads.timer);
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
}

// The flick. Level is however you're holding it (it follows slow drift, so nobody has to be perfectly upright). A quick
// turn of about 25 degrees from there counts, then the phone has to come back near level before the next one does.
// up: the gravity reading with + for the screen facing the ceiling. Returns true (got it), false (pass) or null.
function headsFlick(up) {
  if (heads.level == null) Object.assign(heads, { now: up, level: Math.max(-3.5, Math.min(3.5, up)), armed: true });
  heads.now += (up - heads.now) * 0.5; // (smooths out a jolt)
  const d = heads.now - heads.level;
  if (!heads.armed) { heads.armed = Math.abs(d) < 2; return null; }
  if (Math.abs(d) > 4) { heads.armed = false; return d < 0; }
  heads.level = Math.max(-3.5, Math.min(3.5, heads.level + d * 0.01));
  return null;
}
addEventListener('devicemotion', e => {
  const g = e.accelerationIncludingGravity;
  if (g?.z == null) return;
  heads.motion = true;
  heads.lastZ = g.z;
  if (!heads.signSet && !heads.playing && app.mode === 'heads') { if (Math.abs(g.z) > 3) { heads.sign = Math.sign(g.z); heads.signSet = true; } } // (the screen faces up as you tap Start)
  if (!heads.playing) return;
  const right = headsFlick(g.z * heads.sign * (settings.flipTilt ? -1 : 1));
  if (right != null) headsMark(right);
});
// (a hand on the edge of the screen mustn't count while flicking works)
$('hRight').addEventListener('click', () => { if (!heads.motion) headsMark(true); });
$('hPass').addEventListener('click', () => { if (!heads.motion) headsMark(false); });
$('hStop').addEventListener('click', () => { if (heads.playing) headsDone(); else { headsStop(); toMenu(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && heads.playing) headsDone(); });
