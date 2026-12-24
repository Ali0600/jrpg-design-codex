# Architecture of JRPG_Design_Codex.html

How the page is built, one section per part: what it holds, how it works and why it is built that way. Read the
section for the part you are about to change, and update it in the same commit.

[`CLAUDE.md`](../CLAUDE.md) holds the short rules and every count the validator checks. A number in this file was
true on its date and has no gate. What each script does is in [`SCRIPTS.md`](SCRIPTS.md).

Single file: CSS + HTML + vanilla JS. No build step, no dependencies, no server.

## Data arrays and row shapes

- Data lives in JS const arrays near the top of the `<script>`:
  `CATS` (category -> color), `BASE_MECHS`, `BASE_GAMES`, `MINIGAMES`, `PILLARS`.
- Mechanic row shape: `{id:"M001", game, name, cat, how, loop, rating, want, notes}`
  - `cat` must be a key of CATS. Every base row ships `want:""` and `rating:0`, and the validator
    refuses anything else: a decision ("Yes" | "Maybe" | "No") and a rating are the owner's, saved in
    their browser.
- Minigame row shape: `{id:"g001", g:game, n:name, p:how-it-plays, r:rewards, l:lesson}`.
- Minigame rows support an optional `rt` field — a concrete reward table:
  `rt:[{at:"<threshold/condition>",get:"<exact item/amount>"},...]` rendered as a table
  inside the card's Rewards box and included in search. `r` stays the one-line summary;
  `rt` holds the actual items and thresholds.

The id rules (sequential, never reused, never renumbered) are in `CLAUDE.md`.

## Reception scores

**Reception scores** on each game row (added 2026-07-28): `mc` (Metascore 0-100),
`mcN` (critic review count), `us` (Metacritic user score 0-10), `usN` (user rating
count), `mcPlat` (platform the score is FOR), `mcUrl`, `mcNote` (caveat). All fields
are OPTIONAL — absent means genuinely no data, and the UI prints "no Metascore" /
"no user score" rather than a zero.
The Games tab renders these as colour-banded chips and offers sorting by Metascore,
user score, year, and **users-vs-critics gap** (the cult-classic finder: Legend of
Dragoon +13, Radiata Stories +9, Suikoden II +8).

## User state

User state (ratings, want decisions, notes, custom entries, saved minigame ideas)
persists in `localStorage` under key `jrpg_codex_v1`, merged over the base arrays at
runtime via `store.overrides`. Export/Import backup buttons serialize this to JSON.
**Reset decisions** (Mechanics toolbar, since 2026-09-15) clears every saved want and rating after a
confirm that names the counts, through `resetDecisions(saved)` in the data region
(`scripts/mygame.test.mjs`). Notes, pinned videos, the board, pillar ticks and favourites stay, and the
button offers **Undo reset** until the next decision change (in another tab too), an import or a reload. The undo
(`restoreDecisions`) puts back decisions and ratings only, so anything else saved since stays.
IMPORTANT: base-array edits are safe; renaming/removing IDs breaks user overrides.

**What comes back is cleaned first** (since 2026-12-24). A backup can be old, cut short, edited by hand or somebody
else's, so `normalizeStore()` runs every slot through a cleaner in the data region: `cleanOverrides`,
`cleanCustomMechs`, `cleanCustomGames` and `cleanBag`. A bad entry is dropped or put right on its own, so it never
costs the rest and never reaches a template. **They keep only the keys the app writes: a new key on an override or a
custom entry must be added there, or it is lost on the next load.**

**Saved work is never overwritten unread.** Data this browser holds but the page cannot read is copied to
`jrpg_codex_v1_unreadable` before anything may be saved over it, and if that copy fails nothing is saved at all.
`#saveBanner`, shown on every tab, says when saving fails or an unreadable copy is waiting, and offers it for download.
An import names what it is about to replace and asks, and is drawn before it is saved: a backup the page cannot show
changes nothing.

**Two open tabs merge their work** (`mergeSaved` in the data region). It is a three-way merge against what this tab last
read or wrote: what only one side changed comes from that side, and where both changed the same value, this tab wins.
`persist()` merges before it writes, and `syncFromStorage()` takes another tab's save in as it happens. **Anything decided
in a `confirm()` or `prompt()` must `await afterDialog()` before it changes the store**: the page stands still while a
dialog is up, so another tab may have saved meanwhile. The import does not wait: it replaces this tab's work whole, and
`persist()` then merges in anything another tab saved while its dialog was up.

**Open note boxes** live in `noteDrafts`, in memory only: `{text, from}` by mechanic id, the text as typed and the note it
started from. A re-render rebuilds every card and the open box comes back with its text. A box saves on `blur`, except
when a redraw is what removed it (`clearingCards`).

**`renderAll()` is the one list of views.** The first load, an import, another tab's save, adding a mechanic, and removing a
mechanic or a game all go through it, so a new view is added there. `queueGame()` redraws a shorter list of its own, so
a view that shows custom games goes there too. These paths are tested in a real Chrome
(`scripts/app.test.mjs`).

## Tabs

Tabs: Games / Mechanics / Minigames / **My Game** / UI Gallery / Design Pillars / How to Use.
The page opens on **Games** (since 2026-09-14, at the owner's request), with the What's new strip at
the top of its list and *Sort: last updated* as the list's default. `gameChangeDates(changes, mechs,
minigames)` in the data region gives each game the newest `CHANGES` entry naming it (`games`) or one
of its rows, and `sortByLastChange` breaks a tie on that date by the newest ROW change, then the
title: the cover and infobox harvest entries name every game, so the date alone ties most of the
roster (`scripts/facets.test.mjs`; the fork is in `docs/DECISIONS.md`).

## Grouped tabs

**Grouped tabs** (added 2026-09-15, at the owner's request): the Mechanics and Minigames tabs list
games, each a collapsible `<details class="game-group">` over its cards, headed by the cover, the
title linked to its page, a row count, a *N Yes* (mechanics) or *★ N saved* (minigames) badge and
a pill for fresh rows. `groupRows(list, titleOf, mode, dateOf)` in the data region, after
`sortByLastChange`, orders the games: `new`, the default, by the newest change on any of their rows
(a stable sort, so games tied on one date keep first-row order); `default` by first row, which is
research order; `name` A–Z. Rows keep id order under their game (A–Z under `name`), because a
reversed id order inside one game reads as random. `rowDate` beside `sortRows` is the one
definition of a row's date both tabs pass in. A search or any filter opens every game that still
matches; otherwise a game is closed unless opened by hand (`openGames` / `openMgGames`, in memory
and never in `store`, so the restore contract is untouched). The hand toggle is recorded on the
summary's `click`, not `toggle`, because a group the render creates open fires `toggle` too.
`gameGroupEl` builds the header for both tabs and each card is still the one card renderer,
appended inside it, so `gotoCard`'s `.card[data-id]` selector finds exactly one
(`scripts/facets.test.mjs`; the fork is in `docs/DECISIONS.md`).

## The My Game tab

**My Game tab** — the codex's output surface. Every effective `want:"Yes"` mechanic
(plus `Maybe` behind a toggle) is placed into one of six system buckets defined by
the `BUCKETS` const (discovery / combat / progress / venues / world / parked), each
with a free-text design note. Persists as `store.myGame = {assign:{mechId->bucket},
notes:{bucket->text}, pillars:{mechId->[n,…]}}`. **`normalizeStore()` backfills every store slot on load AND
on import** — backups predate newer keys, and without it a restored v1 backup makes
the board throw on `store.myGame.assign`. Add new store keys THERE, not just to the
literal, or import breaks.

**Pillar coverage** (added 2026-09-14, Direction A's last PR): every shortlisted row carries
chips I–V and *none*, and `store.myGame.pillars` maps a mechanic id to the pillars it serves.
An entry, even `[]` ("none"), means JUDGED; no entry means not yet, and un-ticking the last
pillar deletes the entry rather than recording "none". The strip and each Design Pillars card
count through `pillarCoverage(mechs, judged)` in the data region (`scripts/mygame.test.mjs`)
over `myPool()`, the pool the bucket tallies use, and always show the not-yet-judged count so
a partial answer never reads as complete. `renderMyGame()` calls `renderPillars()`, so every
path that can change the shortlist refreshes both. Owner-judged by design, never derived from
`cat` (the fork is in `docs/DECISIONS.md`).

**Board credits** (added 2026-09-14): each row names its game's director, designer, writer
and composer (`BOARD_CREDITS`, at most three per kind) as facet links, and the collapsed
"Whose work you keep picking" panel lists the names on two or more distinct shortlisted games,
counted by `creditTally(mechs, gameOf)` in the data region. A name counts once per GAME, so
one game with many shortlisted rows is not a pattern. The panel body is built only while open.

**Export design brief** (added 2026-12-24): `#btnBrief` downloads the board as
`jrpg-design-brief-<date>.md` (gitignored: it holds the owner's notes). The text is
`designBrief({mechs, minigames, myGame, date})` in the data region, beside `BUCKETS` and
`bucketOf(assign, id)`, the one placement rule the board reads too. It takes the whole `myPool()`,
never the search or system chip, adds the saved minigame ideas, and returns `""` for an empty board,
which the button answers with what to do in `#briefNote`. Text of more than one line is quoted, so a
note cannot pass for a section (`scripts/mygame.test.mjs`; the click and the file, `scripts/app.test.mjs`).

## Discovery verbs: `VERBS`

**`VERBS`** — the 15 discovery verbs from GAME_PROMPT_V2 §3, keyed by display name
(like CATS). Mechanics carry an optional `verbs:[...]`; `CLAUDE.md` counts
the tagged rows. **Every tag is justified in `docs/verbs.md`**, where it quotes a verbatim span
of the row's own `how`/`loop`/`notes`, and every row in the three discovery categories has
an entry there — its tags, or `none` with the reason. `scripts/verb_tags.mjs` is the only
writer of `verbs`, and the validator holds the page and the ledger equal, so a tag cannot
be added, kept or dropped anywhere else. Filter chips live in a collapsed `<details>` on
the Mechanics tab. Two verbs stay thin because no row's text supports more: *The fleeing
rare* carries 1 mechanic and *The wanderer* 2 (it lost
M068 on 2026-09-16, when the sources pass found only one source for Koltin travelling). *Vista sketch*
reached 3 with M296 on 2026-09-21. The thin ones are RESEARCH targets, not tagging
targets — the owner chose (2026-09-13) to ship without an at-least-three gate rather than
stretch a quote; the gate waits in `docs/DECISIONS.md`'s backlog.

## Lineages: `LINEAGES`

**`LINEAGES`** — chains of mechanics that share one design shape, `{name, ids, best,
counter?, note}`. Rendered under the Design Pillars
tab with each node's release year; clicking a node jumps to that mechanic. `ids` run in
RELEASE ORDER (ties allowed) — the page says so, and the older copy's "each game answers
the one before it" was an influence claim no row can support. `best` is REQUIRED and
names the green "worth stealing" node; emphasis is never positional, because a chain
ending on a counter-example once rendered the failure green. An optional
`counter:"<id>"` is always the last node and renders RED after a ✕. **Every node is
quoted in `docs/lineages.md`** — the verb ledger's grammar, with the chain's name where a
verb would go — and the validator holds each chain's nodes and the ledger's lines equal.

## UI Gallery: `SHOTS` and `SHOT_TYPES`

**`SHOTS` / `SHOT_TYPES`** — the UI Gallery (its own tab + thumbnail strips on game
cards + a shared lightbox). Each row: `{game, src, type, cap, from}`; files live in
`shots/<game-slug>/` NEXT to the HTML (the one exception to single-file — a bare copy
degrades cleanly, every img removes itself on error). Captions are REQUIRED and must
describe what the UI shows. The validator enforces SET EQUALITY between SHOTS rows
and the folder (both directions), and the deploy workflow copies `shots/` into the
site — if you add an image, the row, file, and (auto) deploy all travel together.

Add images via `scripts/fetch_ui_shots.py` (`--list` a wiki page, then `--get` a
File: title) — it detects format by MAGIC BYTES (Fandom's CDN serves WebP under .png
names), keeps ≤512px sources as PNG (pixel art smears under JPEG), resizes the rest
to ≤960px JPEG, and appends provenance to `shots/SOURCES.md`. CURATE VISUALLY: view
every candidate before keeping it — wiki pages are mostly character art, and one
"battle screenshot" turned out to be a scanned strategy-guide page.

**Since 2026-09-14 the source is English Wikipedia** (`--list en.wikipedia.org "<article>"`).
Fandom's image CDN refuses every script download with a Cloudflare 403, so the script's
`SHOT_HOST_RE` adds `en.wikipedia.org` to `wiki_fetch.py`'s allowlist for this script only.
Wikipedia's game articles carry small fair-use gameplay screenshots, about 300×250, which stay
PNG. It waits out a 429 by its Retry-After (capped at a minute, each wait printed). The pass
finished on 2026-09-14; `CLAUDE.md` counts the games with a screenshot. Every other game's Wikipedia
article holds only box art or views with no interface; they are listed in `shots/SOURCES.md`.
`--selftest` proves the host, byte, ledger and wait guards in CI; the fork is in `docs/DECISIONS.md`.

## Minigame videos

Minigame videos: base rows never hardcode a video id (they rot). The owner can pin
a specific URL per minigame, stored in `store.overrides[gID].yt` and validated by
`cleanYt()` — https + a real YouTube host + an actual video id, so a stray paste
can't put a `javascript:` URL behind a link they'll click later. The same check runs on every load and
import, inside `cleanOverrides`.

Minigame cards link to YouTube via `ytLink()` (search-query URLs, never hardcoded
video IDs — they don't rot).

## The changelog: `CHANGES`

**`CHANGES`** — the changelog, and the ONLY record of what is new: the app is a single
offline file with no build step, so it cannot ask git, and a per-row `added` date could
not express "this row was rewritten" without hand-stamping every edit. Newest first,
dates strictly decreasing, `added` naming every id in the file (the validator fails the
build otherwise, so a row cannot reach the arrays unmarked). `expandIds()` lives beside
it in the data region and turns `"M266-M275"` into ids — the validator calls the PAGE's
copy, so the ranges the UI renders are the ranges it checks.

**Edited an existing row in place? Add its id to the `updated` list of today's entry**, starting one if the
newest is older — `scripts/check_changes.mjs` fails CI on an unlogged edit. A row the newest entry ALREADY names in
`updated` cannot be edited again under that entry: the owner's read marker is a date, so a
same-day re-edit would stay hidden from an owner who marked today seen. That edit waits for
the next local day and a new entry. The same gate refuses an id filed under an entry older than the newest
published one. It does not refuse one filed under that newest entry when its day has passed, so start today's. If the edit removed a span that `docs/verbs.md` or
`docs/lineages.md` quotes, re-quote the row there too (the validator names the line; M224's
Bravely Default rewrite hit this). `splice_rows.mjs` logs `added` for you, and `edit_rows.mjs` logs `updated`.

One exception is `verbs`, carved out in that script's `ANALYSIS_KEYS`: a tag derived
from a row's own text is analysis OF the row, not content of it, and logging a whole
tagging pass would collapse every row it touched onto one date, permanently. Change any
other field in the same edit and the row is caught exactly as before. The other is a mechanic's
`want` and `rating` (`OWNER_KEYS`): the owner's decision, which the data may only clear, since the
validator holds both empty (2026-09-15).

Everything else derives from this one list: `changeInfo(id)` maps each id to the NEWEST
entry naming it, `store.seen` (an ISO date, backfilled by `normalizeStore`) is the
owner's read marker, and from those come the NEW/UPDATED pills, the "What's new" strip,
the newest-first sort, the "new or updated only" filters and the Games-tab tally.
Before anything is marked seen the baseline is `CHANGES[1].date`, so a first visit
highlights the latest batch instead of pilling all 370 rows. An entry may also carry
`games:["<title>",…]` for game-LEVEL changes (details harvested, a cover added) — ids
cannot name a game row — and every entry must name at least one row or game: an empty
entry at the top would silently move that first-visit baseline past the real batch.

## Retired ids: `RETIRED`

**`RETIRED`** (added 2026-09-15) — the only way a row leaves the file. `{g081:"g006"}` in the
data region maps an id to the row that absorbed it: FF6's Dragon's Neck Coliseum had two cards,
and g081's lesson went into g006. A retired id is never reused. `migrateRetired(s, RETIRED)`,
called by `normalizeStore` on every load and import, moves a favourite, a board placement or a
pillar judgement to the successor unless it has its own, fills the successor's override gaps (a
pinned video, a rating, notes) and deletes the retired key; it is a frozen migration that reads
only the map (`scripts/mygame.test.mjs`). The entry that retires an id lists it in `retired`.
The validator skips a retired id in the sequence and refuses a retired id that still has a row,
a successor with no row and a retired id no entry lists; `scripts/check_changes.mjs` refuses a
deleted row `RETIRED` does not name, and a retirement no NEW entry lists.

## Platform catalogue: `CATALOGUE`

**`CATALOGUE`** (added 2026-09-21; the owner: "a list of all the RPGs on PS1, PS2, PS3, PSP,
GameCube, the big old retro consoles, so I can quickly see which haven't been ingested yet") —
the platform catalogue, counted in `CLAUDE.md` (PlayStation, PlayStation 2,
PlayStation 3, PSP, GameCube, SNES, Nintendo 64, Sega Saturn, Dreamcast, Game Boy Advance,
Nintendo DS, Xbox, Wii), every game Wikidata files as a video game on one of them with a genre
under *role-playing video game* and an English Wikipedia article (178 without one are left out,
at the owner's choice). One row per game, `{wd, t, y, plat[], genre[], dev[], pub[], wp}`, in
title-then-id order, one per line, matched to the roster by `wd` — never by title (Wikidata calls
Dark Cloud 2 "Dark Chronicle"). `CATALOGUE_PLATFORMS` lists each console's `name` (the codex's
spelling, held to `FACET_VOCAB.platform`'s canonical where the vocabulary has it; Nintendo 64 and
Xbox have no roster game and are catalogue-only names), its Wikidata `wd` and the `label` it was
resolved from; `CATALOGUE_META` the genre root and the harvest date. Written only by
`scripts/fetch_catalogue.mjs` ([`SCRIPTS.md`](SCRIPTS.md)). The validator holds the key lists, the id shapes, `y` in
1980–2035, every `plat` a listed console in list order, `genre` non-empty, every string under 120
characters, the order, and that a row matching a roster game names the roster's `wp`. 53 of the
54 roster games on these consoles are in it; Alundra is not, because Wikidata files it as an
action-adventure game.

**The panel** (`#catalogue`, a collapsed `verb-box` on the Games tab under "Suggested by
GameFAQs"): its summary line is set on every `renderGames`, its body only while open (the
Browse pattern). Console chips (`All consoles`, then each console with *not yet / all*), genre
chips counted over the chosen console, a filter box over title, studio and publisher, a
"show the games already in the codex" switch (off), a count line — and, for a console
`FACET_VOCAB.platform` knows, a link to the roster's own games on it — then a table: title
(→ Wikipedia through `wpUrl`), year, developer, genre, and *✓ in the codex* (a `#game=` link to
the game's page), *queued*, or **Queue it**. The pure part lives in the data region after
`creditTally`, so the validator and `scripts/catalogue.test.mjs` run the page's copy:
`catalogueMatch(catalogue, games)` (a roster row by `wd`, a custom game — which has none — by
normalised title, with `queued` read from its status), `catalogueCounts(rows, platforms)`,
`catalogueFilter(rows, state)` and `catalogueGenres(rows, plat)`. `catalogueState` ({plat,
genre, q, showAll}) is in memory like `openBrowseGroups`, never in `store`. Typing redraws
only the list, so the box keeps its caret. **Queue it** goes through `queueGame({title, year,
dev, why, status})`, the one writer of a custom game row: the add-a-game form and the GameFAQs panel's
`queueCandidate` call it too, and it refuses a title already on the roster; the catalogue's brief names the console, year and studio.

## The game page

**The game page** (added 2026-09-07) — `#gamePage`, a sibling of `#gamesList` inside the
Games view, rendered by `renderGamePage(title)`: cover, GameFAQs details and ratings,
the brief, every mechanic and minigame as compact `.gp-row` buttons (never full
`.card[data-id]` cards — `gotoCard`'s selector would find two and the accordion state
would split), screenshots, the union of the rows' `refs`, the lineages it sits in,
**Related in the codex** (`relatedGames(g, all)` in the data region: the facets two games
share, weighted by `RELATED_WEIGHTS` — series 3; developer, director and composer 2; other
credits, publisher, engine, theme and feature 1 — listed at a score of 2 or more and only when
they share a series, a studio or a credited person (`RELATED_KIN`; a publisher, engine, theme
or feature adds weight but never qualifies alone), at most six, each with its shared values as
facet links; the item is a `div` so those links never nest), the
"Games You May Like" list (matched to codex games by GameFAQs path first, then exact
normalised title, never fuzzily; the rest get a Queue-it button) and the reverse edges.

**The hash is the page's ONLY state and the tabs never touch it**: every game link is a
plain `<a href="#game=<encoded title>">`, one reader `route()` runs on `hashchange` and at
init (and after Mark-all-seen and import), `gotoGame(title)` sets the hash (or calls
`route()` when it is already set, via a document-level click delegate so a link to the
open page from another tab still fronts the Games tab), and `closeGame()` replaces the
hash with the list's own `#games=` query (see Facets). A re-render calls
`route({front:false})`, so Mark-all-seen or an import never pulls the owner off another tab.

`renderGames()` re-renders the hidden list underneath freely. A GameFAQs path becomes an href only through `gfUrl()`, which
re-checks the path shape (imported backups flow through the renderer, like `refOk`).
`coverHTML()` degrades to the game's initials when there is no cover or the file is
missing (`onerror`). Game-level freshness comes from `CHANGES[].games` through
`gameChangeMap` / `freshGameBadge(title)`; the strip renders those titles as chips.

The Games tab also gained `#gq` (the search, see Facets) and a GameFAQs-rating sort; the
candidates panel `#gfCandidates` ranks suggested games by how many codex games point at them.

## Facets

**Facets** (added 2026-09-13; the owner: "I want everything clickable") — every platform,
genre, developer, publisher, series and year on a game card or page is a plain
`<a href="#games=<query>">` listing the games that share it. From a page it starts a new
query; from a card it NARROWS the current one. The list's query lives in the hash as
`#games=…`: `route()` writes it into `#gq`, typing REPLACES the entry
(`history.replaceState`, no history per keystroke), and Back from a filtered list returns to
the page it came from. The grammar is `key:value` or `key:"two words"` plus free text, which every search box
matches the same way: all its words in any order, a quoted phrase kept together, accents and curly quotes folded
away (`searchTerms` and `textMatches` in the data region; the catalogue's box compares through `facetNorm` as well)
(`parseGameQuery`, which is `parseQuery(q, FACET_KEYS)`; keys and their aliases in
`FACET_KEYS`). Facets AND together, each shows as a removable chip in `#gqActive`, and the
collapsed `#gameBrowse` lists every value with its count. The logic sits in the DATA REGION after `expandIds` (`facetNorm`, `facetLookup`,
`canonFacet`, `facetSources`, `facetsOf`, `parseGameQuery`, `withFacet`/`withoutFacet`,
`matchesFacets`), so the validator and `scripts/facets.test.mjs` run the page's own code.

**`facetSources(g)` is the ONE list of where a facet comes from** — `gf.plat`, `also`,
`genre`, `dev`, `pub` and `fr`; every key of the Wikipedia `infobox` (below), including the
credit kinds `director`, `producer`, `designer`, `writer`, `artist`, `composer`, `programmer`
and `engine`; the categories in `wpcats` that `CATEGORY_FACETS` names (below); the row's `year`
and `status`; and the row's own `dev` (split on " / ") only when
there is no `gf.dev`, because `"Enix (tri-Ace)"` would file Star Ocean 2 under its publisher.
Add a source there and both the filter and the gate see it. Each source says where it came
from (`from`: "gf", "wp" or "row"): a card's one-line summary reads only the non-"wp" ones,
and the page lists everything. `facetsOf` keeps one value per normalised spelling and Browse
counts the same way, so a chip's number is always the number of games its link lists. Browse
is built only while it is open, and its credit groups show names on two or more games. Each group
shows its `BROWSE_CAP` (10) most common values plus any value the list is filtered on, and a
`+N more` chip unfolds that one group in place (`browseSlice` in the data region; `openBrowseGroups`
in memory, never in `store`; the fork is in `docs/DECISIONS.md`).

**`FACET_VOCAB`** folds spellings to one canonical name per table (`platform`, `genre`,
`company` for developer and publisher, `series`): GameFAQs' "Role-Playing" is **RPG**,
"Japanese-Style" **JRPG**, "Super Nintendo" **SNES**, and SquareSoft, Squaresoft and Square are
all **Square**. Case, spacing and punctuation are normalised away and need no entry, and a
trailing parenthetical ("Chunsoft (SFC)") is a release qualifier, dropped before the lookup.
An entry merges SPELLINGS of one thing, never two things: Square is not Square Enix.
Platform and genre are CLOSED: a string the table does not list fails the build and names
the game, so **a newly harvested game on a new console, or with a new genre label, needs its
`FACET_VOCAB` entry in the same change**. Company and series are open, and every entry in
every table must be used by some game.

**`CATEGORY_FACETS`** (added 2026-09-13, from the owner's audit of unused research data) turns
chosen Wikipedia categories into facets: `{kind: {label: [category, …]}}` over each row's raw
`wpcats`, matched through `facetNorm`. It adds the kinds `theme`, `feature` and `award`, and may
also widen a vocabulary kind. A label under `genre` must be a `FACET_VOCAB.genre` canonical, so
"Turn-based role-playing video games" lists under the GameFAQs genre Turn-Based instead of
starting a near-identical second filter. Categories that restate an existing facet (platforms,
years, companies, composers, engines, series) are deliberately left unmapped, as are media
adaptations. Several categories share a label only when every game in each is that thing: a
theme crossed with a genre ("Science fantasy role-playing video games") folds into the theme,
while two different things (an award and its Game of the Year) never share one.

The validator holds every category in the table to one some game carries (read from the raw
`wpcats`, never through the page's code) and every label to at least two games (read through
the page's `facetsOf`, the consumer's view). A new label is curated from the stored categories,
not guessed.

### The row searches

**The row searches** (added 2026-09-14): the Mechanics and Minigames search boxes take the same
grammar through `parseQuery(q, MECH_QUERY_KEYS)` / `parseQuery(q, MG_QUERY_KEYS)`. Every
`FACET_KEYS` key answers through the row's game, and a row whose game is off the roster fails
it; the row's own keys (`cat`, `verb`, `want`, `game`, `id` on mechanics; `table`, `game`, `id`
on minigames) are answered by `matchesRowQuery` in the data region: `cat` and `verb` by
normalised prefix, `game` exactly when the value names a roster title (else by whole words from
the start of the title, so `game:persona` finds both), `id` exactly, `want` as
yes/maybe/no/undecided and `table` as yes/no. Active filters show as chips in `#qActive` and
`#mgqActive` through `renderQueryChips`, which the Games tab shares. Those two tabs keep no
address state; the hash stays the Games tab's contract.

## Jumping to a card: `gotoCard`

**`gotoCard(id)`** is the single jump implementation — clears that tab's filters, opens
the row's game group and the card, switches tab, scrolls it to centre and outlines it. The changelog chips AND
the lineage chain both call it; two jump paths drifted apart the moment a filter was
added. It scrolls with `behavior:"instant"` deliberately: the sheet sets
`scroll-behavior:smooth`, and a 35,000px animated scroll reads as a broken page.

## Row sources: `refs`

**`refs`** — optional provenance on mechanic AND minigame rows:
`refs:[{u:"https://…",t:"Power-Up/Item FAQ by SIMSteven"}]`, rendered as a Sources
line. `u` must be https on a host matching `REF_HOSTS` (defined beside `refOk()` in
the page); the validator READS that regex out of the file, so there is one allowlist
and the gate cannot drift from the renderer. A URL outside it renders as plain text,
never an href — imported backups flow through the same renderer.
`CLAUDE.md` counts the rows that carry `refs`, and the validator holds that figure to the data. Every row
without them predates the GameFAQs pilot (2026-09-05).

## Script-owned game-row fields

**Script-owned game-row fields** (added 2026-09-07; every one of the 72 rows carries `gf`,
`cover` and `wp` as of that day, all 72 carry `wd`, `infobox` and `wpcats` since 2026-09-13; `CLAUDE.md` counts the rows with a `digest`)
— `gf`, `cover`, `wp`, `wd`, `infobox`, `wpcats` and `digest` on a `BASE_GAMES` row, each on ITS OWN LINE, LAST in the row, in that fixed order, and
written only by `scripts/game_rows.mjs`, never by hand. That invariant is what lets the
writer replace a line and copy every other line of the row byte for byte. `gf` is the
GameFAQs game-page harvest: `{u, plat, genre[], dev, pub, rel, fr[], aka[], also[],
rating{v,n,w}, diff{v,n,w}, len{v,n,w}, like[{t,u}], note?, at}` — `u` and every
`like[].u` are site-relative paths (`/ps/198265-parasite-eve`), `len.v` is hours, `at`
is the harvest date, `note` exists only when the page's release year sits more than two
years from the row's, and NO string may exceed 120 chars: that cap is the
machine-checkable form of "GameFAQs prose is never stored". `digest` is the
`docs/research/<slug>.md` basename; the validator holds both directions equal (every
claimed slug has a file, every digest file is claimed), so a research splice stamps it
and a zero-row digest is stamped by hand. A minigame-only title has no row to carry
`digest`, so its digest is claimed by the validator's `UNROSTERED_DIGESTS` map instead
(title → slug): the title must be one of the 8 allowlisted unrostered titles and still own
a minigame row, and the slug must name a file. `cover` is `covers/<slug>.<ext>` — the second
exception to single-file, next to `shots/` — and REQUIRES `wp`, the resolved Wikipedia
article the image came from (also the page's Wikipedia link). The validator holds
`covers/` and the rows' `cover` fields equal in both directions and the deploy copies
the folder. `infobox` is the infobox of the `wp` article, harvested by
`scripts/fetch_infobox.mjs`: `{plat[], genre[], dev[], pub[], series[], dir[], prod[], des[],
prog[], art[], wri[], comp[], engine[], note?, at}`, each string as the article writes it (a
qualifier such as "(SFC)" is kept, and the page's fold drops it) under the same 120-char cap,
with `plat` and `at` required and never without `wp`. `wd` is the article's Wikidata item
and `wpcats` every visible category of it, stored raw (the "Category:" prefix dropped, sorted,
deduped), both from the same run and both never without `wp`. Custom games never carry any of these, so every renderer must degrade
without them.
