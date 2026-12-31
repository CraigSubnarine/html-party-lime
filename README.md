# Game Night

Party games for a room full of friends: everyone plays on their own phone in a room, with an optional big screen (a laptop or TV) that shows the game to the room. Plain HTML/CSS/JS, no engine. The sister suite of Card Lime. It was called Party Lime until 2026-12-21; the folder, repo and web address kept that name so links and leaderboards still work.
Live at https://craigsubnarine.github.io/html-party-lime/ (on the Arcade).

**Games:** On Your Head (like Heads Up, one phone), Imposter (one player doesn't know the word), Who Am I? (everyone has a word they can't see), Punchline (write the funniest answer, then vote; like Quiplash), Broken Telephone (write, draw, describe, pass it on; like Gartic Phone), Secret Signals (two teams find their words from one-word clues; 4-10 players). Bluff (make up fake answers, find the real one), Trivia race (quick-fire general knowledge, over 500 questions, recent ones held back), Quick Sketch (one draws live, the rest race to guess; like Pictionary), Word Grid (drag out words from 16 letters; like Boggle), Categories (one letter, six categories, then the room judges the answers; like Scattergories), Charades (two teams, act it out from the words on your phone). Broken Telephone has pen, eraser, shapes (with fill), any colour and a background colour, and its own settings for seconds to draw and to type. The other room games have a Timer setting (half, normal, double or none; with none the host can skip from the menu); Who Am I? and Secret Signals can be played with unlimited guesses. Everything is in plain English with general content (Craig, 2026-12-21); the one local touch is an opt-in Trinidad & Tobago category in On Your Head. Plan and design calls: `../party-lime-plan.md`.

## How to run

Any static server from this folder, e.g. the `gamedev` preview (http://localhost:8765/html-party-lime/) or the `arcade` preview (http://localhost:8766/html-party-lime/). Rooms need `https` or `localhost` (they use WebCrypto).

- `node tools/check.js`: rules check in Node. Stand-in players play whole games of every room game with 3, 5, 8 and 10 players; checks that no view leaks a secret (the imposter never sees the word, nobody sees their own Who Am I word, the big screen sees neither, Broken Telephone pages stay off the big screen until the album), that every game ends on its own when nobody plays, the family filter, the forgiving answer matching, that the content stays plain English (a list of local words it must not contain), and Broken Telephone's books (everyone once per book, words and drawings taking turns), drawing checks and ❤ scoring.
- `node tools/playtest.js [part]`: Playwright. Parts (run several at once): solo, imposter, whoami, picong, commess, sketch, wordgrid, categories, charades. Menus and On Your Head on a phone and a desktop, then rooms played by several pages at once (host and guests, `?net=local`), typing, drawing (real pointer strokes on the pad) and voting through the real controls: Imposter, Who Am I, Punchline and Broken Telephone, plus Punchline and Broken Telephone with the host as a big screen. Checks secrets on screen, layout and the game over screens. The four newest games are played in full on a phone, a small phone and a big screen. One part at a time (they can run side by side): `node tools/playtest.js sketch`, `wordgrid`, `categories`, `charades` or `old`. `--real`: rooms over the real Supabase server. Needs `NODE_PATH` set as in `GameDev/CLAUDE.md`.
- Test hooks: `?net=local` (rooms between tabs of one browser), `?bots=1` (a "+ Stand-in player" button in the lobby), `window.limeSpeed` (speeds up every timer).

## How it's built

- `js/core.js`: random helpers, `tidy` (trims typed text), the family filter (`clean`: stars out swearing unless the adults pack is on; slurs always), and forgiving answer matching (`sameAnswer`: case, punctuation, "the", aliases with `|`, one or two typos).
- `js/content.js`: the word categories (family, plus an 18+ pack), the Who Am I people and things, Punchline's prompts and Broken Telephone's first lines. Plain English, general content.
- `js/table.js`: the party runner. Each game is a pure rules object (`start`, `waiting`, `apply`, `advance`, `view`, `bot`). Every phase has a fixed countdown (`countdown(s, ms)`) so a game never waits forever on someone who wandered off. Each seat gets its own view; seat `-1` is the big screen, which only gets what everyone may see.
- `js/imposter.js`, `js/whoami.js`, `js/picong.js` (Punchline), `js/commess.js` (Broken Telephone): the room games. The files and ids kept the old names: the ids are the leaderboard and save keys. A view is a `secret` (your word), a `stage` (what everyone sees: prompts, big words, lists, two answers side by side, scores) and `ctrl` (your controls: type, choose, buttons or wait).
- Broken Telephone's drawings are strokes, not images (`[colour, size, x, y, x, y...]` on a 600×600 page, 10-45 KB), so they fit the room's 256 KB messages; the host checks every one a guest sends (`cmStrokes`). The pad is in `js/view.js`. A game can take moves from players it isn't waiting on (`canAct`: Broken Telephone's ❤), and the host only resends a guest's view when it changed.
- `js/sketch.js` (Quick Sketch): the drawing isn't in the views while it's being drawn. The pad sends what changed three times a second (`skDiff`), the host checks it (`skDelta`, `skInk`) and passes it to the whole room as an `ink` message (js/net.js; not encrypted, everyone sees the drawing anyway). A phone that missed a bit asks for all of it (`inkAll`).
- `js/wordgrid.js` (Word Grid): the board, the word finder and the scoring. Only the host loads `words/en.txt` (126,000 words, 330 KB over the network), when the game starts; a `+` marks everyday words. Sources and notices: `words/COPYRIGHT.txt`.
- `js/categories.js` (Categories): the form, the room's vote on each answer (more than half of the others knocks it out) and the points.
- `js/charades.js` (Charades): two teams (named and seated as in js/signals.js), the words, the turns and the points.
- `js/headsup.js`: On Your Head. A flick of the phone (`devicemotion`, `headsFlick`): about 25 degrees from however you're holding it counts once, then it has to come back level. The direction is calibrated when you tap Start, with a Flip setting as backup. Taps work only where there's no motion sensor (or permission).
- **What's on screen:** each fact once, and only what this player needs now. Players aren't listed during play: your score is in the bar (tap it for everyone's), and while several people are answering, those with nothing to do see faces that tick off (`drawCrew`). A game's view can return `intro`, a title card played once per new `key`; `letter` makes it the spinning reel in Categories. Reduced motion skips them.
- `js/net.js`: rooms over the Arcade's Supabase Realtime, the same as Card Lime's (channel prefix `party-`). The host's browser runs the game; each guest has its own encrypted channel, so nobody can read another player's word off the network.
- `js/ui.js`: menus, rooms, the big screen, sound, saves and accounts. `js/view.js`: the one party screen every room game uses, plus call-outs, reactions and confetti. Typed text and names only ever go in with `textContent`.
- `js/arcade.js`: the shared accounts file (same in every game).

## Replay and competition

- **Score:** points within a game; games won across games. On Your Head scores words got in one go, with a best per category.
- **Leaderboards:** `imposter`, `whoami`, `picong` (Punchline), `commess` (Broken Telephone): `signals`, `bluff`, `trivia`, `sketch`, `wordgrid`, `categories`, `charades`: games won; `headsup` (best On Your Head score). Players tied for first all win; nobody wins a game where nobody scored.
- **Versus:** every room game, 3-10 players (Who Am I from 2), joined by a 4-letter code or a share link. A fresh word, prompt set or imposter every round.
- **A big screen** for the room: the host's laptop or TV shows the prompts, answers and scores large; everyone plays on their phones.
- **Short or full games** for every game, and an adults pack (18+) as a room setting.

## Status

Step 1 live 2026-12-21 (On Your Head, Imposter, Who Am I?, Punchline, the big screen). Broken Telephone (Craig asked for a Gartic Phone-style game) live 2026-12-21. Same day: renamed Game Night, plain English throughout (Craig's call). Next: Craig plays it with friends; step 2 adds Bluff and Trivia race.

## Lessons

- Party games need a countdown on every phase. A room of real people always has someone who puts their phone down; a fixed deadline keeps the game moving and makes the timer part of the fun.
- One view format (secret, stage, controls) covers very different party games, and a big screen is just one more seat that sees no secrets.
- Typed answers need two things before anyone else sees them: a family filter on the host (whole words with their endings, so "assist" stays and "shitty" doesn't), and forgiving matching when they're guesses.
