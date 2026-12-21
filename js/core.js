// Game Night: the shared basics. Random numbers, tidying what players type (short, one line, a family filter), and
// forgiving answer matching (Who Am I guesses, the Imposter's guess). Pure, no DOM; tools/check.js loads it too.
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
function seeded(seed) { // mulberry32 (tests)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
function shuffle(a, rnd = rand) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pick = (a, rnd = rand) => a[Math.floor(rnd() * a.length)];

// What a player typed: one line, trimmed, at most max characters.
const tidy = (text, max = 80) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// The family filter: swear words (and worse) become stars unless the room has the adults pack on. Slurs always do.
const SWEARS = ['fuck', 'shit', 'bitch', 'bastard', 'asshole', 'arsehole', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'piss', 'wank', 'twat', 'bollocks', 'motherfucker', 'bullshit', 'tits', 'boobs', 'porn', 'sex', 'horny', 'skont', 'kiss me ass', 'kiss meh ass', 'ass', 'arse'];
const SLURS = ['nigger', 'nigga', 'faggot', 'fag', 'retard', 'chink', 'spic', 'kike', 'coolie', 'dougla'];
// Whole words only (and their -s, -ing, -ed, -er, -y, -ty forms), so 'assist' and 'class' stay as they are.
const maskWords = (text, words) => words.reduce((t, w) => t.replace(new RegExp(`\\b${w.replace(/ /g, '\\s+')}(s|es|ing|ed|er|ers|y|ty|head|heads)?\\b`, 'gi'), m => '*'.repeat(m.length)), text);
const clean = (text, adults) => maskWords(adults ? text : maskWords(text, SWEARS), SLURS);

// Forgiving matching: case, spaces, accents, punctuation and "the/a" don't matter, and a small typo is fine.
const norm = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(the|a|an)\b/g, '').replace(/[^a-z0-9]/g, '');
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// answer can list other accepted forms after a |, e.g. 'Usain Bolt|Bolt'.
function sameAnswer(guess, answer) {
  const g = norm(guess);
  if (!g) return false;
  return String(answer).split('|').some(a => { const n = norm(a); return n === g || (n.length >= 5 && editDistance(n, g) <= (n.length >= 9 ? 2 : 1)); });
}
const shown = answer => String(answer).split('|')[0]; // how an answer is written on screen
