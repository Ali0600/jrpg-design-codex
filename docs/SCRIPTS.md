# Scripts and gates

What each script does, what it refuses and why, one section per script. Read a script's section before you run it with
`--write` or change it, and update it in the same commit. The page these scripts read and write is described in
[`ARCHITECTURE.md`](ARCHITECTURE.md); the research flow that uses them is
[`research/README.md`](research/README.md).

| Script | Job |
|---|---|
| [`validate_codex.mjs`](#the-validator-validate_codexmjs) | the structural gate; `--selftest` proves each check can fail |
| [`check_changes.mjs`](#the-changelog-gate-check_changesmjs) | the changelog gate: every rewritten row must be logged |
| [`app.test.mjs`, `browser.mjs`](#the-browser-tests-apptestmjs-browsermjs) | the page itself, driven in a real Chrome |
| [`digest_lint.mjs`](#the-gamefaqs-probe-and-the-digest-lint-gf_probejs-digest_lintmjs) | the gate on `docs/research/*.md` |
| [`gf_probe.js`](#the-gamefaqs-probe-and-the-digest-lint-gf_probejs-digest_lintmjs), [`gf_bootstrap.mjs`](#arming-the-probe-gf_bootstrapmjs) | read a GameFAQs page from inside the browser |
| [`splice_rows.mjs`](#writing-a-digests-rows-splice_rowsmjs) | writes a digest's rows into the arrays |
| [`edit_rows.mjs`](#rewriting-existing-rows-edit_rowsmjs) | rewrites spans of existing rows and logs them |
| [`game_rows.mjs`](#script-owned-fields-game_rowsmjs) | the only writer of a game row's script-owned fields |
| [`splice_game.mjs`](#a-games-gamefaqs-details-splice_gamemjs) | a saved `__gf.game()` result into the row's `gf` |
| [`verb_tags.mjs`](#discovery-verbs-verb_tagsmjs) | the only writer of `verbs` |
| [`fetch_covers.mjs`](#covers-fetch_coversmjs) | box art, `cover` and `wp` |
| [`fetch_infobox.mjs`](#wikipedia-infoboxes-fetch_infoboxmjs) | `infobox`, `wd` and `wpcats` |
| [`fetch_catalogue.mjs`](#the-platform-catalogue-fetch_cataloguemjs) | the only writer of `CATALOGUE` |
| [`fetch_scores.py`](#metacritic-scores-fetch_scorespy) | Metacritic critic and user scores |
| `fetch_ui_shots.py` | gallery screenshots: "UI Gallery" in [`ARCHITECTURE.md`](ARCHITECTURE.md#ui-gallery-shots-and-shot_types) |
| [`shared.mjs`](#what-every-script-shares-sharedmjs) | refusing, strict options, whole-or-nothing writes, patient fetches |
| [*In the browser*](#looking-at-a-change-in-the-browser) | how to check a page edit without being fooled by a cached copy |
| `wiki_fetch.py` | MediaWiki pages: "Which sources answer" in [`research/README.md`](research/README.md#which-sources-answer-and-how) |

`scripts/` contains the Python patch scripts that built the file historically —
reference only; with direct file access, edit the arrays in place instead.

## What every script shares: `shared.mjs`

Since 2026-12-24 the scripts that write the page take these from `scripts/shared.mjs` (`check_changes.mjs` takes the strict
options too; `digest_lint.mjs` and `gf_bootstrap.mjs` do not):

- **Strict options** (`checkOptions`): an option the script does not know is refused, and a value is a second word
  (`--only "X"`, never `--only="X"`). Ignored, that spelling once made a forced cover run cover all 72 games.
- **Whole-or-nothing writes** (`writeUnchanged`, `updateFile`): a script that plans and writes in one go refuses if the
  page changed since it read it. A harvest, which runs for minutes, applies its result to the page as it is when it
  finishes, so an edit saved meanwhile is kept.
- **Patient fetches** (`patientFetch`): a time limit on each attempt, and a retry on a 429, a 5xx, a stall or a dropped
  connection. It resolves to `{res, body}`. The body is read inside it, by the optional `read` function (text by
  default), under a longer limit of its own, because a connection can also drop halfway through.

`validate_codex.mjs` is the exception: **it must import nothing local**, because the other scripts import it and its
constants must be ready before any of them runs (see the comment above `sabotageCount()`).

## The validator: `validate_codex.mjs`

`node scripts/validate_codex.mjs` checks:

- script parses, and holds no closing tag or comment opener that would end it early in a browser
- every field on a mechanic or minigame row is one the page reads
- M/g IDs sequential and unique
- every `cat` in CATS
- the `status` enum
- no decision or rating in the data (every mechanic ships `want:""` and `rating:0`)
- every mechanic `game` has a BASE_GAMES row
- minigame `g` refs likewise EXCEPT the 8 unrostered FF titles allowlisted in the script (the FF minigame survey
  is broader than the mechanics roster — a new orphan outside that list is treated as a typo), their digests
  claimed through `UNROSTERED_DIGESTS`
- score ranges (the fetch_scores guard re-asserted at rest)
- `rt` rows non-empty
- queued games have a `why` brief
- SHOTS rows carry a known game, a type in SHOT_TYPES, a caption and a well-formed `src`, with **two-way set
  equality against the shots/ folder** (a row without a file is a broken image; a file without a row is an
  orphan nobody audits), failing closed if the folder cannot be listed
- optional `refs` on rows (https, host in the page's own `REF_HOSTS`, non-empty label)
- **the script-owned game fields** (`gf` against its key whitelist, path shapes, rating ranges, the 120-char
  prose cap and the two-year release window unless `note`; `gf.u` unique across rows; `digest` two-way equal to
  `docs/research/`; `cover` two-way equal to `covers/` and never without `wp`; `infobox` against its key
  whitelist and the same cap, with `plat` and `at` required and never without `wp`; `wd` a unique Wikidata id
  and `wpcats` a list of bare category names under the cap, both never without `wp`; `CATEGORY_FACETS` kinds in
  FACET_KINDS, no category under two labels, every category carried by some game, and every label on two or more
  games)
- **the catalogue** (`CATALOGUE_PLATFORMS` entries and rows against their key lists, unique well-formed ids, a
  console name the vocabulary spells otherwise, `y` in range, `plat` listed consoles in list order, `genre`
  non-empty, the 120-char cap, title-then-id order, and a row's `wp` equal to its roster game's)
- **the changelog** (ISO dates strictly decreasing, each a real day and none in the future, every range parseable by the page's own `expandIds`, no id
  added twice, the union of every `added` list EQUAL to the full M/g id set — membership, so both a missing row
  and a phantom one are caught — every `games[]` title on the roster, and no entry that names nothing)
- **the restore contract** (every slot the `store` literal declares, nested paths included, is defaulted by
  `normalizeStore` and vice versa — both sides read out of the page and compared whole, so a field added without
  a default is a build failure instead of an undefined slot in a restored backup)
- **the discovery-verb ledger** (every quote a real span of its row's named field, every header naming its row
  exactly, the page's tags and `docs/verbs.md`'s equal as sets in BOTH directions, no verb twice on a row, and
  an entry for every row in `DISCOVERY_CATS` — a policy list checked against CATS so a rename cannot empty it)
- **the lineages** (nodes in release order, a counter-example last, no node twice, at least three nodes besides
  the counter, `best` a real non-counter node, and every node quoted in `docs/lineages.md` with the ledger's
  lines equal to the chains in both directions)
- **the facet vocabulary** (every platform and genre a game carries folds to a `FACET_VOCAB` entry, read through
  the page's own `facetSources` and `facetLookup`; no spelling filed under two names; every entry and spelling
  used by some game; every table one `FACET_TABLE` reads, and the two closed tables present)
- **the counts quoted in CLAUDE.md AND README.md match the data** (among them every copy of the whole-array id
  ranges, the gallery, `refs` and `digest` coverage, and README's offline-suite case count, counted from the
  files on the workflow's `node --test` line, how many catalogue games are in the codex and every copy of the
  catalogue's size)
- every `scripts/*.test.mjs` is on a `node --test` line in the workflow, and every file such a line names exists
- `CLAUDE.md`, `AGENTS.md` and `README.md` exist
- **AGENTS.md byte-identical to CLAUDE.md**

The counts and the mirror check make the doc drift that bit us before into a build failure — README sat at 243/87 for
two batches before its check existed — so when counts change, update CLAUDE.md and
README.md and re-copy AGENTS.md in the SAME commit or CI goes red.

`--selftest` mutates the data in memory and requires every sabotage to fire; `CLAUDE.md` and
`README.md` state how many there are.
Two fixture rules learned the hard way. (1) A sabotage must land INSIDE the data
region — an early `/us:\d+/` fixture matched `border-radius:4px` in the CSS, changed
the bytes, threw nothing, and tested nothing; `replaceFirst` now refuses a match
outside the region. (2) A fixture for a CONDITIONAL rule must ESTABLISH the
condition, not hope the data still satisfies it: the "queued game needs a brief"
sabotage first broke because the first `why:"BRIEF:` in the file belongs to an
already-RESEARCHED game, then broke again when clearing the queue left no queued row
at all — a routine data change silently disarming the check. It now rewrites a row to
BOTH `status:"To Research"` and an empty `why` in one mutation.

Optional `LINEAGES` / `VERBS` / `SHOTS` / `SHOT_TYPES` structures are validated only
if present, so the validator does not need editing when they land.

## The offline suite

The `.mjs` scripts and `gf_probe.js` are tested offline by the `node --test` line in
`.github/workflows/validate.yml` (synthetic fixtures under `scripts/fixtures/gf/`, a
100-line DOM stand-in, no jsdom). Copy that line; do not keep a list here — this
sentence once named three of its six files, so half the suite went unrun. It runs in CI
too. Both suites have been mutation-swept: every check was deleted in turn and had to
take a test down with it. A new test file goes on that line. `fetch_scores.py` and `fetch_ui_shots.py` have their own `--selftest` steps in CI;
`wiki_fetch.py` has no test.

## The browser tests: `app.test.mjs`, `browser.mjs`

```bash
node --test scripts/app.test.mjs
```

What the offline suite cannot reach: saving, importing, two tabs, the board, the keyboard. `browser.mjs` drives the page in
a real headless Chrome over the DevTools protocol, with nothing to install, and gives each test its own browser
context. A session's `downloads(n)` waits for the files a page downloaded and reads them. It finds Chrome through `$CHROME_BIN`, then the usual places. Without one the suite skips on your machine
and fails in CI, where it is a step of its own.

## The changelog gate: `check_changes.mjs`

`scripts/check_changes.mjs` is the differential gate: it evaluates the codex at the PR's
base revision and in the working copy, compares each M/g row as a PARSED object with
sorted keys, and requires every row whose content changed to appear in an entry's `updated`
list where the base's copy of that entry (matched by date) did not already name it, so a row
logged once can be logged again in a later entry. Until 2026-09-14 it compared the union of
every list instead, which trapped the 85 rows logged at least once. `ANALYSIS_KEYS` names the keys that are analysis OF a row
rather than content of it — `verbs` today — and skips them, so a tagging pass is not a
rewrite; `OWNER_KEYS` (`want`, `rating`) is skipped the same way. Parse, never text-diff — appending a row rewrites the
previous last row by one comma, so a textual diff would demand an `updated` entry for
M243, M261, M265 … on every splice and the gate would be trained away in two PRs.

Since 2026-12-24 it also refuses an id newly named in an entry older than the newest published one, because an owner who
marked that date seen would never be shown it. It fails on a revision it cannot find instead of skipping. On a push, CI
compares with what `main` was before the push, so every commit in it is checked; after a force push that commit is gone,
and only the last one is compared.

## The GameFAQs probe and the digest lint: `gf_probe.js`, `digest_lint.mjs`

`scripts/gf_probe.js` is the GameFAQs in-page probe (see the runbook in
`docs/research/README.md`); `scripts/digest_lint.mjs` enforces the pointer
grammar on `docs/research/*.md` (`gf:` for a GameFAQs guide, `wiki:` for a MediaWiki page,
`web:` for any other site, never GameFAQs; a guide's section is written without square brackets,
`§Second Playthrough (PM12)`, because a pointer ends at its first `]`) and the bookkeeping between a digest's Sources table, Coverage
lines and Triage record, each rule applied from the digest's own start date
(`scripts/digest_lint.test.mjs`). From 2026-09-15 that includes a `flags` column in the Triage
table and a `read` decision on the Full Game Guide the probe's own `core.pick` chooses from it,
which the linter imports rather than restating. A digest from before the Triage record that adds
a flags column is held to the same pick. It runs in CI since 2026-09-14; before that the docs said it did
and no step ran it. `__gf.visited()` reports what a session actually READ
of a guide — the probe indexes every line, but only what returns through a tool result
reaches the agent, so each digest carries a Coverage line naming the biggest sections
nobody opened. `__gf.game()` reads a game's HOME page (`page().kind === "game"`): the
Game Detail labels as printed, the user rating / difficulty / length averages with vote
counts, the "Games You May Like" titles with site-relative paths, and `platforms` — the
same game's pages on OTHER platforms, so the original-release page can be reached from
whichever one the search listed first (Sea of Stars is filed under `switch-2`, Persona 5
Royal under `xbox-series-x`) — never the Description pod or the related-game blurbs,
which are marketing prose. `search(pattern)` filters titles BEFORE the size cap (the cap
once dropped the one row that mattered) and skips message-board links. A platform segment
may carry hyphens; every path shape (probe, splicer, validator, app) allows them.

## Arming the probe: `gf_bootstrap.mjs`

`scripts/gf_bootstrap.mjs` prints the ~500-character line that arms the probe in a page:
it FETCHES `gf_probe.js` from the public repo (a GameFAQs page is allowed to fetch
raw.githubusercontent.com — measured 2026-09-06), caches it in the origin's localStorage
as the offline fallback, clears `window.__gf` and evaluates it. Re-arm on every page; a
navigation wipes the probe, and re-pasting 22KB a dozen times per game was the flow's
largest cost. `--ref <branch>` arms from a branch while iterating on the probe (always
spelled `refs/heads/<name>` — a slashed branch 404s the short raw URL); `--paste` prints
the probe inline for a page that blocks the fetch. Two traps it now handles: the cache is
never preferred over the network (a stale cached probe makes a fix look like a no-op),
and a short body such as a 404 page is refused rather than evaluated. It reports where the
probe came from (`from`, `len`) because raw.githubusercontent.com's CDN serves a file for
up to five minutes after a push WHATEVER the query string (a `?t=` buster was measured
useless) and `cache:"no-store"` cannot reach that cache: after pushing a probe change,
compare `len` with the file you pushed, and wait or use `--paste` when it is the old one.

**A formatted guide is paginated.** `div.ffaq` guides (the norm for post-2010 games) split
across `?page=N`, zero-based; `meta().pages` and `visited().pages` say how many, and every
other number describes the page you are on. Before the Witcher 3 pass the probe could not
read these guides at all — it reported `kind:"unknown"` — so a 19-page guide would have
been silently read as nothing.

## Writing a digest's rows: `splice_rows.mjs`

`scripts/splice_rows.mjs` writes a digest's `## Codex rows` block into the arrays:
placeholder ids (`M+1` = the first `###` under `## Mechanics candidates`) bind each row
to its candidate, ids are assigned from the current max, every `cat`/`game`/`want`/`rt`/
`refs` host is checked against the page's own vocabularies, and the assigned ids are
written back into the digest's `row:` lines. Dry run by default; `--write` applies.
It appends only — sharpening an EXISTING row is `edit_rows.mjs`'s job, because ids are the join
key for the owner's saved ratings. It refuses a field it would not write, and never offers a retired id again. It imports `extractScript` / `extractData` /
`readRefHosts` from `validate_codex.mjs` rather than re-deriving them (that file's
`main()` is guarded so importing it does not run a validation). It also LOGS the splice
in `CHANGES` — a new entry dated today (the LOCAL calendar day from `scripts/dates.mjs`,
never `toISOString()`, which is the UTC day and once filed a 01:09 CEST splice under the day
before; `--today YYYY-MM-DD` pins it, as it does for `splice_game` and `fetch_infobox`), or merged into today's entry if one exists
(two entries sharing a date would break the strictly-decreasing order) — and refuses
outright if `const CHANGES = [` is missing. **After a same-day merge, re-read that entry's
`title` and `note`**: the merge keeps the FIRST title, so a second game spliced the same
day lands under a heading that no longer describes it (wave 2's rows merged into an entry
titled "GameFAQs rollout, wave 1"). Retitle it by hand. It also stamps
`digest:"<slug>"` on every game row the splice touched. **A second splice from a digest already
spliced once** (the PS1 expansion did it ten times, 2026-09-21): the first run replaced its ```` ```js ```` block
with a comment map, and the splicer reads the FIRST ```` ```js ```` fence under `## Codex rows` and refuses one
holding no rows. Change that old fence to ```` ```text ````, keeping it as history, and add a fresh ```` ```js ```` fence
below it; its rows are comma-separated (they are read as one array), and `M+n` counts position among
ALL the `###` blocks in the section, the already-spliced ones included, so read the dry run's
`M+n → Mnnn <name>` lines before `--write` — nothing stops a placeholder naming an old candidate.

## Rewriting existing rows: `edit_rows.mjs`

```bash
node scripts/edit_rows.mjs edits.json --title "What changed" --note "…" --write
```

`edits.json` is a list of `{id, field, find, replace}`. `field` is a text field of the row (`name`, `cat`, `how`, `loop`,
`notes`; `n`, `p`, `r`, `l`) or an existing cell of its reward table, such as `rt[3].get`. `find` must occur exactly once
in that field, so an edit prepared against an older wording is refused rather than misplaced. It evaluates the page
before and after and refuses if anything but the named fields differs. It is a dry run without `--write`.

It logs the ids in today's `CHANGES` entry, writing a new one (which needs `--title`) when there is none. A row that
entry already names is refused: the edit waits for the next day, unless the entry has not reached `main` yet, which
`--unpublished` says. **It does not edit `refs` or add a reward-table row**: those stay hand edits, logged under the
same rule. Run the validator afterwards; it names any quote in `docs/verbs.md` or `docs/lineages.md` the edit removed.

## Script-owned fields: `game_rows.mjs`

`scripts/game_rows.mjs` is the ONLY writer of the script-owned game-row fields:
`--game "<title>" --set wp="…" --set digest=… --unset cover [--write]`. Rows are paired
POSITIONALLY with the evaluated roster (two rows use `title:FF`/`title:ER`, so a textual
title search misses them), a chunk count that differs from the roster is a refusal, an
owned key found on a line with any other key is a refusal, and the rewritten row must
still evaluate or nothing is written. `gf` keys are re-ordered to the canonical list.

## A game's GameFAQs details: `splice_game.mjs`

`scripts/splice_game.mjs --game "<title>" <game.json> [--write]` turns a saved
`__gf.game()` result into the row's `gf`. It is the strict side of the harvest: an unseen
Game Detail label is a refusal that PRINTS the label (extend `LABELS` deliberately — an
`Expansions` row is known and ignored), the page title must match the row
(`--allow-title-mismatch` for "The Witcher 3" vs the page's full title), the release year
must sit within two years of the row's (`--allow-year-mismatch "<reason>"` writes
`gf.note`; GameFAQs shows the platform page's NA date, so a JP-first year is absorbed
and a port or remake page is caught), `len` stores the hours from the word ("Over 80
Hours" → 80, not the site's 1–5 bucket), "Also Known As" splits on its bullets (and
lists are deduped), and any string over 120 chars is refused as prose. `--today` pins the
harvest date; `--note "<text>"` writes `gf.note` for a page that needs a word of
explanation without a year mismatch.

## Discovery verbs: `verb_tags.mjs`

`docs/verbs.md` is the discovery-verb evidence ledger and `scripts/verb_tags.mjs [--write]`
its only writer. An entry is a `### M123 — <exact row name>` header, then one line per tag
(a dash, the verb, the field, and the quote in backticks, joined by ` · `) or a single
`- none · <reason>`. A quote is a verbatim span of at least 25 characters, and it must show
the verb's SHAPE rather than share a word with it; the ledger's intro holds the tagging
rules (a `notes` quote must describe the game, not advise the owner). The parser
(`parseLedger`, `ledgerProblems`, and `readLedger`, which returns both kinds of problem)
lives in `validate_codex.mjs`, because that file may import nothing local and the gate and
the writer must read one grammar. `docs/lineages.md` uses the same grammar with a
lineage's name in the tag slot, and has no writer: chains are edited by hand in
`LINEAGES`, and the validator names every node or line that falls out of step. The writer
rewrites only a row's FIRST line (`{id:…,cat:"…",`), always puts `verbs` straight after the
id, pairs rows positionally like `game_rows.mjs`, and REFUSES to strip tags from a row the
ledger does not name — a freshly spliced digest row keeps its tags until its entry exists.
Dry run by default; a second `--write` is a no-op.

## Covers: `fetch_covers.mjs`

`scripts/fetch_covers.mjs [--write] [--only "<title>"…] [--file "<File>"] [--force]`
fetches each roster game's box art from Wikipedia's `pageimages` (the article's lead
image; `pilicense=any` because box art is non-free, `pithumbsize=240` so no local
resize), refuses a missing or disambiguation page and any byte that is not a JPEG, PNG or
WebP from Wikimedia's image hosts (`upload.` and, since 2026, `thumb.wikimedia.org`) under 2 MiB, writes `covers/<slug>.<ext>`, sets `cover`
and the RESOLVED `wp`, appends the provenance line to `covers/SOURCES.md`, and builds a
contact sheet (one second between files, and a 429 or 5xx from the image host is retried
with backoff — the first full run died at file 31 on a 429). **Look at every cover on
that sheet before committing** — file names lie in BOTH directions: the first run's
`WildArms.png` was the series logo, while `BDFF_Logo.jpg` turned out to be the 3DS box
and `Deluxe_package.jpg` the GBA box; and a bare title can land on the series article
(Xenoblade). A wrong one is fixed by setting `wp` (the game article, usually
`<title> (video game)`) or passing `--file`, and a game Wikipedia cannot serve goes in
the ledger's no-yield list. `--selftest` runs the pure guards in CI.

## Wikipedia infoboxes: `fetch_infobox.mjs`

`scripts/fetch_infobox.mjs [--write] [--only "<title>"…] [--note "<text>"] [--today <date>]`
harvests each row's `infobox` from the rendered HTML of its `wp` article (`action=parse`,
section 0): the rendered table is one shape where the wikitext has half a dozen. A data cell
becomes its list items, with footnotes and styles dropped, a region prefix ("JP:", "JP/NA:")
stripped only when every code is in `REGIONS`, and every BOLD run dropped, because in an
infobox data cell bold is a re-release header ("The Ivalice Chronicles", "Original") that a
naive reading files as a platform. Platform and genre cells also split on commas outside
parentheses. It prints every refusal before writing anything: an unseen label (extend
`LABELS`), an unknown region code, a platform or genre the page's `FACET_VOCAB` does not list
(checked through the page's own `facetLookup`, so it refuses exactly what the validator
would), a string over 120 characters, a missing infobox or platform list, and an article the
API resolves to a title other than `wp`. A failed fetch is recorded against its row and the
run carries on. A re-run whose only difference is the date writes nothing. `--note` (with
exactly one `--only`) explains an article broader than the row and survives later harvests:
Persona 5 Royal's article is Persona 5's, PS3 included. `--write` logs the harvest in
`CHANGES` as a `games` entry, widening a same-day one. A second call per row (`action=query`,
`prop=categories|pageprops`, hidden categories excluded) records `wd` and `wpcats`. It refuses
a truncated category list (`continue` in the answer), a missing Wikidata item, zero categories,
a category over 120 characters and a redirected title. It stores every category and never reads
`CATEGORY_FACETS`, so re-curating is a page edit, never a re-harvest.

## The platform catalogue: `fetch_catalogue.mjs`

`scripts/fetch_catalogue.mjs [--write] [--only "<console>"…] [--today <date>]` harvests
`CATALOGUE` from Wikidata's own API (`www.wikidata.org`) and never its query service. It verifies
every console id against its label (`en`, or `mul` — a label the same in every language now lives
there alone, six of the thirteen), walks the genre subtree by `haswbstatement:P279=` through the
search index (42 items), searches each console (`haswbstatement:P31=Q7889 P400=<console>
P136=<any of the 42>`, 50 hits a page in creation order, because relevance order shifts between
pages when every hit scores the same and Nintendo DS came back 186 over 187), reads each game once
with `wbgetentities` (deprecated statements skipped; the earliest P577 year; P400 ∩ the consoles;
P136 ∩ the subtree; P178; P123; the enwiki sitelink) and names the studios and genres in a second
batch pass — about 80 calls and 50 MB a full run. A 429 or 5xx is retried with `Retry-After` else
backoff; an API error, a non-JSON body, a search whose pages do not add up to its hit count, a year
out of range or a string over 120 characters refuses, and nothing is written on any refusal. The
known-positive guard looks the roster up in the answer and refuses when nothing folds onto any
console (a broken fold once made it pass on "0 of 0") or nothing expected is found; the games it
misses are printed. It carries no `maxlag`: on Wikidata that parameter also defers to the query
service's lag (measured 91 s while every database replica sat at 0.5 s), which is the dependency
the script exists to avoid — the query service timed out on the largest console four times running
on 2026-09-21 and took 89 s over a three-item query while the search index answered in 0.3 s. A
re-run whose only difference is the date writes nothing. `scripts/fetch_catalogue.test.mjs` drives
it offline with `scripts/fixtures/wikidata.mjs`.

## Metacritic scores: `fetch_scores.py`

`scripts/fetch_scores.py` refreshes the Metacritic critic + user scores. It reads a
roster JSON (`[{title,year,dev},...]` exported from BASE_GAMES) and writes scores.json.
Design notes worth keeping: it resolves the DIRECT slug first (Metacritic's canonical
slug is normally the ORIGINAL release; their finder API does fuzzy matching and will
happily return a remaster — "Final Fantasy X" returns the 2014 HD Remaster, "Legend of
Mana" returns "Legend of Keepers"). It reads both scores from the page's own
`critic-score-summary` / `user-score-summary` composer components (clean JSON — do NOT
scrape the page HTML, whose score fields are flattened-array INDEX POINTERS that a
naive regex reports as scores like 2769). It treats `score:0` with `sentiment:null` as
Metacritic's "not enough ratings to publish" sentinel, not a real zero. Run
`python3 scripts/fetch_scores.py --selftest` to prove the range guards still reject
out-of-range values before trusting a refresh.

## Looking at a change in the browser

To eyeball a render, use the live site: `file://` in the Browser pane loads as a static
`data:` snapshot where `scrollIntoView` does nothing, so screenshots show the hero
whatever you scroll. Reach a card with `find` + `scroll_to`, and take the DOM (anchors,
hrefs, computed visibility) as the proof, not the picture.
The local preview (`codex-static`, port 8891) can hand the tab a CACHED copy of the page after
an edit, and a check run against it reads the old code as a missing feature (it did, 2026-09-14):
confirm the tab has the new code (`typeof <newFunction>`) or load it with a `?v=` query before
believing an absence.
