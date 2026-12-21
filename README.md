# Party Lime

Party games for a lime: everyone plays on their own phone in a room, with an optional big screen (a laptop or TV) that shows the game to the room. Plain HTML/CSS/JS, no engine. The sister suite of Card Lime.
Live at https://craigsubnarine.github.io/html-party-lime/ (on the Arcade).

**Games:** On Yuh Head (like Heads Up, one phone), Imposter (one player doesn't know the word), Who Am I? (everyone has a word they can't see), Picong (write the funniest answer, then vote; like Quiplash), Commess (write, draw, describe, pass it on; like Gartic Phone). Coming next: Mamaguy (bluff the answer), Trivia race. Plan and design calls: `../party-lime-plan.md`.

## How to run

Any static server from this folder, e.g. the `gamedev` preview (http://localhost:8765/html-party-lime/) or the `arcade` preview (http://localhost:8766/html-party-lime/). Rooms need `https` or `localhost` (they use WebCrypto).

- `node tools/check.js`: rules check in Node. Stand-in players play whole games of every room game with 3, 5 and 8 players; checks that no view leaks a secret (the imposter never sees the word, nobody sees their own Who Am I word, the big screen sees neither, Commess pages stay off the big screen until the album), that every game ends on its own when nobody plays, the family filter, the forgiving answer matching, and Commess's books (everyone once per book, words and drawings taking turns), drawing checks and ❤ scoring.
- `node tools/playtest.js`: Playwright. Menus and On Yuh Head on a phone and a desktop, then rooms played by several pages at once (host and guests, `?net=local`), typing, drawing (real pointer strokes on the pad) and voting through the real controls: Imposter, Who Am I, Picong and Commess, plus Picong and Commess with the host as a big screen. Checks secrets on screen, layout and the game over screens. `--real`: rooms over the real Supabase server. Needs `NODE_PATH` set as in `GameDev/CLAUDE.md`.
- Test hooks: `?net=local` (rooms between tabs of one browser), `?bots=1` (a "+ Stand-in player" button in the lobby), `window.limeSpeed` (speeds up every timer).

## How it's built

- `js/core.js`: random helpers, `tidy` (trims typed text), the family filter (`clean`: stars out swearing unless the adults pack is on; slurs always), and forgiving answer matching (`sameAnswer`: case, punctuation, "the", aliases with `|`, one or two typos).
- `js/content.js`: the word categories (family, plus an 18+ pack), the Who Am I people and things, and Picong's prompts. Trini flavour throughout.
- `js/table.js`: the party runner. Each game is a pure rules object (`start`, `waiting`, `apply`, `advance`, `view`, `bot`). Every phase has a fixed countdown (`countdown(s, ms)`) so a game never waits forever on someone who wandered off. Each seat gets its own view; seat `-1` is the big screen, which only gets what everyone may see.
- `js/imposter.js`, `js/whoami.js`, `js/picong.js`, `js/commess.js`: the room games. A view is a `secret` (your word), a `stage` (what everyone sees: prompts, big words, lists, two answers side by side, scores) and `ctrl` (your controls: type, choose, buttons or wait).
- Commess drawings are strokes, not images (`[colour, size, x, y, x, y...]` on a 600×600 page, 10-45 KB), so they fit the room's 256 KB messages; the host checks every one a guest sends (`cmStrokes`). The pad is in `js/view.js`. A game can take moves from players it isn't waiting on (`canAct`: Commess's ❤), and the host only resends a guest's view when it changed.
- `js/headsup.js`: On Yuh Head. Reads the phone's tilt (`devicemotion`), with the direction calibrated when you tap Start and a Flip setting as backup; taps work too.
- `js/net.js`: rooms over the Arcade's Supabase Realtime, the same as Card Lime's (channel prefix `party-`). The host's browser runs the game; each guest has its own encrypted channel, so nobody can read another player's word off the network.
- `js/ui.js`: menus, rooms, the big screen, sound, saves and accounts. `js/view.js`: the one party screen every room game uses, plus call-outs, reactions and confetti. Typed text and names only ever go in with `textContent`.
- `js/arcade.js`: the shared accounts file (same in every game).

## Replay and competition

- **Score:** points within a game; games won across games. On Yuh Head scores words got in one go, with a best per category.
- **Leaderboards:** `imposter`, `whoami`, `picong`, `commess` (games won) and `headsup` (best On Yuh Head score). Players tied for first all win; nobody wins a game where nobody scored.
- **Versus:** every room game, 3-10 players (Who Am I from 2), joined by a 4-letter code or a share link. A fresh word, prompt set or imposter every round.
- **A big screen** for the room: the host's laptop or TV shows the prompts, answers and scores large; everyone plays on their phones.
- **Short or full games** for every game, and an adults pack (18+) as a room setting.

## Status

Step 1 live 2026-12-21 (On Yuh Head, Imposter, Who Am I?, Picong, the big screen). Commess (Craig asked for a Gartic Phone-style game) live 2026-12-21. Next: Craig plays it with friends; step 2 adds Mamaguy and Trivia race.

## Lessons

- Party games need a countdown on every phase. A room of real people always has someone who puts their phone down; a fixed deadline keeps the game moving and makes the timer part of the fun.
- One view format (secret, stage, controls) covers very different party games, and a big screen is just one more seat that sees no secrets.
- Typed answers need two things before anyone else sees them: a family filter on the host (whole words with their endings, so "assist" stays and "shitty" doesn't), and forgiving matching when they're guesses.
