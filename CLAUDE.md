# JRPG Design Codex

## What this project is
A personal game-design research database for a solo developer designing their own JRPG.
The owner's core design pillar: **"a world that rewards exploration, where everything has upgrades."**

The main artifact is `JRPG_Design_Codex.html` — a single-file, fully-offline web app
(open directly in a browser, no server needed) containing the entire research database.
`JRPG_Design_Research_Database.xlsx` is the earlier spreadsheet version, kept as a legacy
backup; the HTML file is the source of truth and is more up to date.

## Where the detail lives
This file loads whole in every session, so it holds only the rules an agent must not guess and stays **under
40,000 characters** (`wc -m CLAUDE.md`). New detail goes in the files below, never here. **Read the matching file
before you start, not after a gate fails.**

| Before you… | Read |
|---|---|
| change anything in `JRPG_Design_Codex.html` beyond a row's text | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), the section for that part |
| run a script that writes, change a script, fix a red gate, or check a change in the browser | [`docs/SCRIPTS.md`](docs/SCRIPTS.md), the section for that script |
| research a game, open GameFAQs, or put sources on an older row | [`docs/research/README.md`](docs/research/README.md) |
| tag a discovery verb or edit a lineage | the intro of [`docs/verbs.md`](docs/verbs.md) or [`docs/lineages.md`](docs/lineages.md) |
| pick between design options, or reopen one | [`docs/DECISIONS.md`](docs/DECISIONS.md), its Backlog first |
| ask what an earlier batch added, corrected or found thin | [`docs/MILESTONES.md`](docs/MILESTONES.md) |

Teachable concepts go in [`docs/learnings.md`](docs/learnings.md). A finished batch gets its entry in
`docs/MILESTONES.md`.

## Current contents
The validator holds the bold counts in this list to the data, and the `digest` and screenshot counts too.

- **306 mechanics** (`BASE_MECHS` array, M001-M306).
- **104 minigames** (`MINIGAMES` array, g001-g105; g081 retired into g006 on 2026-09-15), each with a
  highlighted Rewards field and a design lesson.
- 5 design pillars (`PILLARS` array) with test questions.
- **Games roster** (`BASE_GAMES` array) — **72 researched + 0 queued** (72 total). The
  queue is EMPTY as of 2026-08-29; refill it with BRIEF-style `why` entries before the
  next research session (see the Research playbook).
- **Discovery verbs** (`VERBS`): 15 of them, and **91 of 306 rows are tagged** (110 tags).
- **`LINEAGES`**: **12 lineages** covering 67 mechanics.
- **`refs`**: **271 of 306 mechanics and 98 of 104 minigames carry `refs`**, and every row without them
  predates the GameFAQs pilot (2026-09-05).
- **Research digests**: 63 carry `digest`, out of the 72 roster rows.
- **UI Gallery** (`SHOTS`): 56 of 72 games have a screenshot. Every other game's Wikipedia article holds only
  box art or views with no interface; they are listed in `shots/SOURCES.md`.
- **Platform catalogue** (`CATALOGUE`): **1,027 RPGs** on **13 consoles**, from Wikidata, matched to the roster by `wd`.
- **Reception scores**: 63/72 critic, 67/72 user. An absent score means genuinely no data.

## Game design briefs (the codex's output, not just its input)
- `GAME_PROMPT.md` — v1 build brief for **Waystone**, a Three.js exploration RPG derived
  from the `want:"Yes"` rows early sessions had seeded into the data (cleared 2026-09-15). Kept for reference.
- `GAME_PROMPT_V2.md` — **the current one.** Supersedes v1 on three axes: (1) discovery is
  a 15-verb **taxonomy** with a "no region repeats its neighbour's mix" rule, not a single
  riddle gimmick; (2) combat is two-sided timing with DEFENSE as the skill expression
  (Clair Obscur); (3) abilities are earned via Marks & Masteries (master over 4 encounters
  -> party-wide -> frees the slot).
- IMPORTANT owner clarification (2026-07-20): what they love about Elden Ring's paintings
  is NOT the riddle — it's that Elden Ring rewards exploration in *many different ways* so
  the shape of the next reward is unpredictable. Design for VARIETY of discovery, not for
  one clever mechanic.

## Owner's key preferences (learned over the project)
- Loves: FF7 Rebirth's materia/weapon-upgrade layering; Elden Ring's paintings
  (world-knowledge riddles); card games where you HUNT cards through shops and NPCs
  (Witcher 3 Gwent, Queen's Blood) — but only when the collection converts into deck
  power (Tetra Master's flaw: collection with no payoff).
- Specifically loves the LoD -> Sea of Stars -> Clair Obscur timing-combat lineage.
- Wants every minigame to reward the player "properly" — concrete, progression-relevant
  rewards, not trinkets.
- Prefers wiki-style sources (Fandom, Game8, etc.) for game research.
- Mechanics early sessions judged to fit those loves (FF9's Chocobo Hot & Cold, Chained Echoes'
  Reward Board, Legend of Mana's Land Make, DQ7 shard hunting, XC3 exploration EXP, Sea of Stars'
  relics/Mirth, TotK shrines, Johnny's Treasure Trove, Gwent, the FF7R materia/weapon/chocobo-gear
  systems) were written into the data as `want:"Yes"`, 132 Yes and 47 Maybe in all. On 2026-09-15 the
  owner said those decisions were never theirs, so the data now ships none: a Yes, Maybe or No is only
  ever the owner's own click, saved in their browser. Never read a decision as their taste unless they
  made it.

## Rules for the data
Data lives in JS const arrays near the top of the page's `<script>`: `CATS`, `BASE_MECHS`, `BASE_GAMES`,
`MINIGAMES`, `PILLARS`. Edit them in place.

**Ids**
- IDs are sequential: mechanics M001-M306, minigames g001-g105, skipping a retired id. Continue the
  sequences when adding entries; never reuse an ID (user edits are keyed to them).
- **NEVER RENUMBER.** If a later pass improves an existing game's entry, REPLACE that
  row's content in place and APPEND any extra rows at the end of the array — the
  array need not be grouped by game (the app filters by name, not position).
- A row leaves the file only through **`RETIRED`**, which maps its id to the row that absorbed it; the
  `CHANGES` entry that retires it lists it in `retired`. Renaming or removing an id any other way breaks the
  owner's saved ratings, notes and favourites.

**Rows**
- Mechanic: `{id:"M001", game, name, cat, how, loop, rating, want, notes}`. `cat` is a key of `CATS`. `how` is
  2-3 sentences; `loop` is "do X -> get Y -> feels good because Z"; `notes` is adaptation advice for THIS
  owner's pillar.
- **Every base row ships `want:""` and `rating:0`.** A decision and a rating are the owner's, saved in their
  browser, and the validator refuses one in the data.
- Minigame: `{id:"g001", g:game, n:name, p:how-it-plays, r:rewards, l:lesson}`, plus
  `rt:[{at:"<threshold/condition>",get:"<exact item/amount>"},...]` wherever payouts are defined. `r` stays the
  one-line summary; `rt` holds the actual items and thresholds. g027-g035 are the exemplar.
- `refs:[{u:"https://…",t:"<page and source>"}]` holds a row's sources; the host must match the page's `REF_HOSTS`.
- Base rows never hardcode a video id (they rot); `ytLink()` builds a search link.

**Every change to a row's or a game's content is logged in `CHANGES`**, newest entry first, one entry per local
calendar day (never the UTC one).
- **Edit an existing row's text with `scripts/edit_rows.mjs`**, which logs it. An edit it cannot make (`refs`, a new
  `rt` row) is by hand: **add the id to the `updated` list of TODAY's entry**, starting a new entry if the newest is
  older. An unlogged edit fails CI (`scripts/check_changes.mjs`). The owner's read marker is a date, so an edit filed
  under the newest published entry after its day has passed can stay hidden from them, and no gate catches that.
- A row today's entry ALREADY names in `updated` cannot be edited again until the next local day and a new entry,
  unless today's entry is not on `main` yet (`edit_rows.mjs --unpublished`).
- Never log a change to `verbs` alone: a tag is analysis of the row, and logging a tagging pass moves every row it
  touched onto one date for good. No gate catches this either.
- `splice_rows.mjs` logs `added` for you. After a same-day merge, re-read that entry's `title` and `note`: the
  merge keeps the first title. A change to a game rather than a row, its `why` brief included, goes in the
  entry's `games` list by title.
- If the edit removed a span that `docs/verbs.md` or `docs/lineages.md` quotes, re-quote the row there too (the
  validator names the line).

**Fields and lists with one writer.** Never write these by hand:

| What | Only writer |
|---|---|
| `verbs` on a mechanic | `scripts/verb_tags.mjs`, from the quotes in `docs/verbs.md` |
| `gf`, `cover`, `wp`, `wd`, `infobox`, `wpcats`, `digest` on a game row | `scripts/game_rows.mjs`, and the fetchers and splicers that call it |
| `CATALOGUE` | `scripts/fetch_catalogue.mjs` |

**Lists held equal to something outside the arrays**
- A verb tag needs a verbatim quote from its own row, and every row in the three discovery categories needs a
  `docs/verbs.md` entry: its tags, or `none` with the reason.
- `LINEAGES` is edited by hand: nodes in RELEASE ORDER, `best` required, an optional `counter` always last, every
  node quoted in `docs/lineages.md`.
- `SHOTS` rows equal the files in `shots/`, and `cover` fields the files in `covers/`, in both directions. LOOK at
  every image before you commit it: file names lie.
- Every `digest` names a file in `docs/research/`, and every file there is claimed.
- `FACET_VOCAB` is CLOSED for platform and genre: a game on a new console, or with a new genre label, needs its
  entry in the same change. An entry merges spellings of one thing, never two things (Square is not Square Enix).

## Rules for the page
Single file: CSS + HTML + vanilla JS. No build step, no dependencies, no server. `shots/` and `covers/` are the
only files beside it, and a bare copy degrades cleanly without them.

- User state persists in `localStorage` under `jrpg_codex_v1`, merged over the base arrays at runtime. **Add a new
  store key to `normalizeStore()`, not just to the `store` literal**, or a restored backup breaks. A new key on an
  override or a custom entry goes in its cleaner (`cleanOverrides`, `cleanCustomMechs`, `cleanCustomGames`) too, or it is
  lost on the next load.
- **Anything decided in a `confirm()` or `prompt()` must `await afterDialog()` before it changes the store.** Two open tabs
  merge their work, and another tab can save while a dialog is up.
- Logic the gates test lives in the DATA REGION (from `const CATS` to the STATE banner), so the validator and the
  test files run the page's own copy.
- Imported backups flow through the same renderers as the base data, so every value is checked: `refOk()` for a
  source link, `gfUrl()` for a GameFAQs path, `cleanYt()` for a pinned video. Custom games carry
  none of the script-owned fields, so every renderer must degrade without them.
- The address hash is the only state of a game page (`#game=`) and of the Games list's query (`#games=`).
  `route()` is its one reader, and the tabs never touch it.
- One implementation each: `gotoCard(id)` for every jump to a card, `facetSources(g)` for where a facet comes from,
  `queueGame()` for a custom game row, `renderAll()` for the list of views, `textMatches()` for a search's free words.

## Scripts
Each is described in `docs/SCRIPTS.md`. A `.mjs` writer is a dry run until you pass `--write`.
`fetch_ui_shots.py --get` writes its image and ledger line at once. `fetch_scores.py` writes only the JSON its
`--out` names, and the scores are copied into the game rows by hand.

- **Gates**: `validate_codex.mjs`, `check_changes.mjs`, `digest_lint.mjs`.
- **Rows**: `splice_rows.mjs` (a digest's new rows into the arrays, appending only), `edit_rows.mjs` (rewrites spans of
  existing rows), `game_rows.mjs`, `splice_game.mjs` (a game's GameFAQs details), `verb_tags.mjs`.
- **Fetchers**: `wiki_fetch.py` (wiki pages), `fetch_infobox.mjs`, `fetch_covers.mjs`, `fetch_ui_shots.py`,
  `fetch_catalogue.mjs`, `fetch_scores.py`.
- **GameFAQs**: `gf_bootstrap.mjs` prints the line that arms `gf_probe.js` in a page.
- `shared.mjs` is what every script shares. **`validate_codex.mjs` must import nothing local.** An option takes its value
  as a second word (`--only "X"`, never `--only="X"`).
- The other Python files built the page (`patch_*.py`) and the legacy spreadsheet (`build_db.py`): reference only.

## Deployment & CI — main is a PRODUCTION TRIGGER
Live at **https://ali0600.github.io/jrpg-design-codex/** (public repo `Ali0600/jrpg-design-codex`).
`.github/workflows/validate.yml` runs on every push and PR; the Pages deploy job is
gated on `needs: validate`, so nothing unvalidated ever ships. Actions are SHA-pinned.

- **A push to `main` deploys the site.** Codex/app/workflow changes therefore go
  branch -> PR -> merge on green. Docs-only edits may still land directly on main.
- **The repo is public**, digests and these docs included: no guide text, nothing personal. The owner's exports
  (`jrpg-codex-backup*.json`, `jrpg-design-brief*.md`) are gitignored; never commit one.

After any edit, run the gates, each read unpiped:

```bash
node scripts/validate_codex.mjs --selftest
```

```bash
node scripts/digest_lint.mjs
```

```bash
node scripts/check_changes.mjs --base origin/main
```

- Then the offline suite: copy the long `node --test` line from `.github/workflows/validate.yml`, which is its only list.
  A new test file goes on that line.
- After a change to the page's code, also run `node --test scripts/app.test.mjs`, which drives it in a real Chrome.
- `--selftest` mutates the data in memory and requires all **129** sabotages to fire. A new check needs its
  sabotage, which must establish its own precondition; one that mutates the data must land inside the data region.
  Never weaken a check to get green.
- **When counts change, update this file and `README.md` and re-copy `AGENTS.md` in the SAME commit**, or CI goes red.
- To eyeball a render, use the live site or the local preview (`codex-static`, port 8891), never `file://`. The
  preview can serve a CACHED copy: confirm the tab has the new code before believing an absence, and take the DOM
  as the proof, not the picture. How: "Looking at a change in the browser" in `docs/SCRIPTS.md`.

## Research playbook (the system for `research <game>`)
The Games tab is a pipeline: its research-pipeline sort orders cards Researching -> To Research -> Researched, each
shows its mechanics/minigames coverage counts, and queued cards carry a `why` written as
a research BRIEF (the question this game should answer). To put sources on an EXISTING row, follow
"Sourcing an older row" in `docs/research/README.md`. When the owner asks to research
a game (or to work the queue):

1. Set/confirm the game's BASE_GAMES entry, status "Researching" (add the row if new,
   with a BRIEF-style `why`).
2. Research from wiki-style sources (Fandom, Game8, Jegged, Caves of Narshe — the
   owner's preference). **NEVER write reward specifics, item names, or thresholds from
   memory — fetch and cross-check at least two sources.** A claim only one source backs stays out of the row
   and goes in the digest's `## Unverified or contradicted`.
   - Fandom and other MediaWiki wikis refuse scripts over HTML but answer through their API: use
     `python3 scripts/wiki_fetch.py finalfantasy.fandom.com "Page Title"`, never search snippets. Which wikis
     answer, and what to use when one is thin, is in `docs/research/README.md`.
   - Facts land in `docs/research/<slug>.md` AS THEY ARE FOUND, every one with its source pointer. That digest
     is the committed staging file the rows are written from.
   - **2b. GameFAQs** is the richest source for item lists, secrets and minigame payouts, and Cloudflare-challenged
     to every script. Read it only in the **Browser pane** with `scripts/gf_probe.js`, following the runbook in
     `docs/research/README.md` (about 12 pages per game). The whole guide listing goes in the digest's `## Triage`
     table first, and **the Full Game Guide `pick()` names is always read** (owner, 2026-09-14).
   - **Never on GameFAQs**: `get_page_text` or `read_page`, `curl`, reusing its cookie, storing guide text.
     **Stop on `page().kind === "challenge"`**; never loop.
   - A new roster row also needs its GameFAQs home page (`__gf.game()` saved as JSON, then `splice_game.mjs`), then
     its cover and `wp` (`fetch_covers.mjs`), then its infobox (`fetch_infobox.mjs`), in that order, and its
     Metacritic scores (`fetch_scores.py`).
3. Append mechanics rows (continue M-sequence) — every row needs the reward loop and
   owner-pillar adaptation notes. `node scripts/splice_rows.mjs docs/research/<slug>.md` does it from the digest;
   do not write another splicer.
4. Append minigame rows (continue g-sequence) — **rewards must be concrete**: name the
   actual items, amounts, and thresholds in an `rt` table wherever the minigame has
   defined payouts. "Prizes and gil" is not research. "No defined payouts" is a valid result; never pad.
5. Set status "Researched", update the counts in this file's "Current contents"
   section, run the gates, and verify in the browser. Give every new row in a
   discovery category, and every row the digest tagged, its `docs/verbs.md` entry, then run
   `node scripts/verb_tags.mjs --write` — the validator names any row still missing one.

Over about three games, follow "Batches" in `docs/research/README.md`. **Launch one canary agent before any research
fan-out**: account usage limits have killed whole fan-outs mid-flight.

### Gotcha: AGENTS.md is a MIRROR of this file
`AGENTS.md` duplicates CLAUDE.md for tools that look for that name. It once went silently stale (frozen at 224
mechanics while CLAUDE.md said 243). **After editing CLAUDE.md, copy it over AGENTS.md** (`cp CLAUDE.md AGENTS.md`);
the validator requires the two to be byte-identical.

## Known backlog / ideas discussed but not built
Re-derived from the data 2026-09-07. **A backlog line is a claim that something is
MISSING — the one claim no test can hold true — so check it against the code before
citing it.** Four lines were cut on that date because the thing they asked for was
already built or deliberately retired.

Next, in order:
1. **Correct M149, M158, M266 and g057**, from 2026-12-25 on (they were already edited on the 24th). A second source
   contradicts them as worded, and their lines in `docs/ONE-SOURCE-CLAIMS.md` say what to write.
2. **The sources pass, batch 7** (the modern hits), then batch 8. The recipe, with the command that lists
   what is owed, is "Sourcing an older row" in `docs/research/README.md`; the batch order is in
   `docs/DECISIONS.md`.
3. **Settle the rest of `docs/ONE-SOURCE-CLAIMS.md`**: 58 statements in 25 games, as of 2026-12-24, that a live row makes on a
   single recorded source. That file says how to settle one; delete its line when it is done.

Standing, not yet scheduled:
- Refill the research queue — EMPTY since 2026-08-29. The Games tab now ranks 158
  GameFAQs-suggested titles with a Queue-it button, but nothing is rostered, and the
  leaders include remakes and siblings of games already researched (Persona 5 vs
  Persona 5 Royal), so this needs curation, not a mechanical top-5. Since 2026-09-21 the
  platform catalogue panel on the Games tab lists every RPG on 13 consoles, hides the ones already in
  the codex and gives each of the rest a Queue-it button, so the queue can be filled
  from it console by console.
- Two open research threads: a third way to cue timing; a sibling for KH2's
  "transformations that pay permanent traversal".
- Two discovery verbs stay thin because no row's text supports more: *The fleeing rare* and *The wanderer*. They
  are RESEARCH targets, not tagging targets.
- Offered, not decided (2026-09-16): widen `REF_HOSTS` to gamerant.com, thegamer.com and
  steamcommunity.com, so the second sources batch 1 cited in digests (Chained Echoes, Sea of Stars)
  can render as links; Chained Echoes' M075–M077 show one link today.
- Deferred in `docs/DECISIONS.md`: dual scores (original + best remaster);
  user-defined My Game buckets; private repo + Cloudflare Pages.

Figures with no gate behind them (candidates for a DOC_SABOTAGE): the Metacritic coverage (63/72 critic, 67/72
user) and the 158 GameFAQs-suggested titles in this file, and every number in `docs/ARCHITECTURE.md`,
`docs/SCRIPTS.md` and `docs/MILESTONES.md`.
Across this file and README.md the validator gates the mechanics, minigames, games, reward-table, verb-tag,
lineage and sabotage counts, every copy of the whole-array id ranges, the gallery, `refs` and `digest` coverage,
the catalogue's size and how much of it is in the codex, and README's offline-suite case count.
