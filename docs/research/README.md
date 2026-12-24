# Research digests

One file per game: everything useful that a research pass found, in our own words, with a
pointer on every fact to the guide or wiki page it came from. The codex keeps two or three
rows per game; the digest keeps the rest, and it is the staging file the rows are written
from — committed, so it survives a lost session.

**The rule.** Facts only. Item names, amounts and thresholds may be quoted; a guide's prose
may not — GameFAQs guides are their authors' copyright and this repo is public. Every fact
bullet and every reward-table row carries a pointer, and a candidate becomes a codex row
only once two distinct sources agree. `node scripts/digest_lint.mjs` enforces the grammar
and the bookkeeping below, and runs in CI.

```
[gf:38095 §Power-Ups, SIMSteven v1.0]     a GameFAQs guide: id, section, author, version
[wiki:threadsoffate.fandom.com/Power-Ups]  a MediaWiki page: host, title
[web:www.cavesofnarshe.com/ff6/colosseum.php]  any other page: host and path (never GameFAQs, which is always gf:)
```

Start a digest by copying [`_template.md`](_template.md) to `<game-slug>.md`.

## Which sources answer, and how

The steps from `research <game>` to finished rows are the Research playbook in [`CLAUDE.md`](../../CLAUDE.md).
This is what the passes so far learned about the sources they read.

Fandom & other MediaWiki wikis 403 their HTML to bots (even with a browser UA),
but their api.php endpoint is open — so DON'T settle for search snippets. Use the
helper: `python3 scripts/wiki_fetch.py finalfantasy.fandom.com "Page Title"`
(add `--plain` for readable prose; default is raw wikitext with reward tables intact).
It's the sanctioned front-door (the MediaWiki API), not a scraper bypass, and it
fails closed on missing pages. Non-MediaWiki sites (Jegged, Game8, RPG Site, FFExodus,
Caves of Narshe) fetch fine directly. Only a site with neither open API nor fetchable
HTML (e.g. Neoseeker) drops to snippets — corroborate those with a readable source.
A 402/403 is a bot-block, not a missing page.

Source notes as of 2026-08-12: **strategywiki.org now 403s its api.php too**, so it is
no longer a usable second source. **wikibound.info** (EarthBound/Mother) was added to
the allowlist — it blocks HTML but serves api.php openly, the same wrong-door pattern
as Fandom. Wiki page titles are frequently NOT what you would guess: Lost Odyssey's
pages are `Skills` / `Immortal` / `Rings`, and Mother 3's combo system lives at
`Sound Battle` on WikiBound and nowhere on Fandom. Probe a few titles before concluding
a wiki lacks coverage.

Source notes as of 2026-09-06 (wave 2): **a game's own Fandom wiki is often LORE-only** —
`xenogears.fandom.com` has no Gear, Deathblow, Fuel or Hyper Mode page at all, the
Xeno-series wiki's Gear page is origin-and-history with no stats, and
`suikoden.fandom.com`'s Trading page covers I, II and Tierkreis but has no Suikoden V
section. When the wiki cannot carry a MECHANICAL cross-check, take the second source from
a second GameFAQs AUTHOR instead; a strong In-Depth list usually supplies one, and
Xenogears had two independent Deathblow guides. Also: the GameFAQs search page
occasionally renders its EMPTY form and ignores `?game=`, returning zero rows — re-navigate
the same URL once before concluding the game is not there.

Source notes as of 2026-12-24, from settling one-source claims: GameFAQs showed its verification page in the Browser
pane, and Game8 answered scripts with one too, so neither was read that day. **Some fan wikis copy each other or
Wikipedia, so compare the wording before counting two sources**: goldensunwiki.net copies the Golden Sun Fandom wiki, and
the SaGa and Radiata Stories Fandom pages share Wikipedia's sentences. Hosts that answered plain requests include
jegged.com, cavesofnarshe.com, shrines.rpgclassics.com, powerpyx.com, rpgsite.net, lparchive.org and nintendocastle.com.

## Batches: anything over about three games

Proven across five batches (PS1, Clair Obscur, PS2, popular-classics, modern-hits):
1. **Stage** each game's verified result in `docs/research/<slug>.md` FIRST — the
   committed digest (copy `docs/research/_template.md`), written the moment that game's
   facts land, a pointer on every one. This replaced the scratchpad JSON that a lost
   staging dir once cost a re-do; `node scripts/digest_lint.mjs` keeps it honest.
2–3. **Compile + splice** with `node scripts/splice_rows.mjs docs/research/<slug>.md`
   (dry run) then `--write`. It does what the old throwaway scripts did — sequential ids
   from the current max, `cat` checked against CATS, `->` converted to `→`, anchors
   asserted found-and-unique, both array endings (`}` and `},`) handled — and refuses
   rather than guessing. The hand-rolled version is gone; do not write another.
4. **Validate**: parse via `new Function(<script>)`, then assert exact counts, ID
   sequentiality + zero dupes, every `cat` in CATS, and zero orphan `game`/`g` refs.
5. **Score + docs**: `fetch_scores.py` for new rows, then update the counts in `CLAUDE.md`.

### Research subagents die on account usage limits

Twice in one session an entire fan-out (12 agents) was killed mid-flight by an
account-level weekly limit, and later agents returned hours late. **Launch one canary
agent first**; if it errors on limits, fall back immediately to researching directly
(wiki_fetch.py + targeted greps, staging each game before starting the next). The
direct path is slower per game but produced the same verified standard. Also: a late
agent may still deliver — if its data is better than the hand-done version, upgrade
the entry in place (see the ID rule in `CLAUDE.md`) rather than discarding the better research.

## The GameFAQs flow

GameFAQs answers every scripted client with a Cloudflare challenge — `curl` gets a 403
"Just a moment…" even with a browser User-Agent, and there is no API. So the codex reads it
the way a person does: in the in-app **Browser pane**, one page at a time, with
[`scripts/gf_probe.js`](../../scripts/gf_probe.js) evaluated inside the page as its eyes.
The probe returns small, capped JSON (6KB by default, 12KB ceiling) because the only channel
from the page back to the agent is the tool result, and a 380KB guide must never come back
whole.

Not done, ever: reusing the browser's Cloudflare cookie from a script, spoofing a browser
fingerprint, `get_page_text` / `read_page` on a GameFAQs page (the consent dialog alone is
~14KB of text), or storing guide text anywhere in the repo.

### Runbook

1. **Confirm the game.** `preview_start` with
   `https://gamefaqs.gamespot.com/search?game=<title>`, arm the probe, then `__gf.search()`.
   **Arming**: `node scripts/gf_bootstrap.mjs` prints a ~500-character line — paste that as
   the `javascript_tool` text. It fetches the probe from the public repo over the network
   (measured allowed from a GameFAQs page, 2026-09-06), caches it, clears any old copy and
   runs it, answering `{armed:"gf probe v2 loaded", page:{…}}`. **Re-arm on every page**;
   a navigation wipes it. Add `--ref <branch>` while iterating on the probe itself, and
   remember a branch name with a slash only resolves through the `refs/heads/` form the
   script already writes. raw.githubusercontent.com keeps serving the previous push for up
   to five minutes whatever the query string: compare the arm result's `len` with the file
   you pushed before trusting a fresh fix, and wait or use `--paste` when it is the old one. If the page blocks the fetch, `--paste` prints the probe inline
   as a fallback. Pick the row whose **platform and year match
   the BASE_GAMES row** — the search is fuzzy ("persona 5 royal" returns *Persona 5*). Never
   let the tool pick.
1b. **Harvest the game page** (added 2026-09-06). On the confirmed game URL itself — no
   `/faqs` — re-arm, check `__gf.page().kind === "game"`, then `__gf.game()`: the Game Detail
   labels as the page prints them, the user rating / difficulty / length averages with their
   vote counts, the "Games You May Like" titles with their site-relative paths, and
   `platforms`, the same game's pages on other platforms. Nothing else comes back — not the
   Description pod, not the blurb under each related game. The search lists ONE platform
   page per game, often not the original (Sea of Stars under `switch-2`, Persona 5 Royal
   under `xbox-series-x`): open that page, read `platforms`, and harvest the
   original-release platform's page. Use `__gf.search("<title regex>")` so the row you want
   is never the one the size cap drops. A harvested page's related games carry paths for
   other roster games — keep them, they save a search each. Save the
   tool result verbatim to `<scratchpad>/gf/<slug>.json`; `node scripts/splice_game.mjs
   --game "<codex title>" <file>` (dry run, then `--write`) turns it into the row's `gf`
   field and refuses any label it has not seen. The platform-and-year rule applies to this
   page too: a port or remake page carries the wrong release line, and the splicer says so.
2. **Triage the guides.** Navigate to `<game url>/faqs`, re-eval the probe (the page reset
   it), `__gf.triage()` and `__gf.pick()`. **`pick()` names the Full Game Guide this pass reads**
   (the owner's rule, 2026-09-14): the one GameFAQs flags *Most Recommended*, unless its listing
   row carries the `HTML` flair (a formatted guide, split over pages); then the largest plain-text
   guide flagged *Highest Rated*; then the largest plain-text one. No plain-text Full Game Guide
   means no pick, and the summary line says so. Of the other guides take the top three by score;
   the other walkthroughs stay `grep` only. The flag comes from the flair's TEXT: GameFAQs gives
   every flaired guide the `rec` class, so the class cannot tell Most Recommended from Highest Rated.
   A listing can also file guides for other games (Yakuza: Like a Dragon's carries Super Hang-On and
   Virtua Fighter guides), which `pick()` cannot tell apart, so read a pick's opening lines before
   trusting it, and leave another game's guide out of the Triage table with a word in its summary.
   A game's own page can file another release too (Final Fantasy IV's DS page picks a Super Nintendo
   walkthrough): that pick is still read, and the digest says which rows it could not speak to.
   A listing can flag several Full Game Guides *Most Recommended* (Final Fantasy VI flags seven), and
   `pick()` takes the first listed. The linter runs the same pick over the Triage table's own order,
   so a table sorted by score keeps listing order among the guides that tie, or it names a different one.
   `why` says what scored: In-Depth item/secret/minigame guides high, scripts and
   translations out, `toc first` on anything over 200KB.
   **Record the whole listing in the digest's `## Triage` table before reading anything**: every
   guide under *Full Game Guides* and *In-Depth Guides*, with its KB, score, a decision (`read`,
   `grep only`, or `skipped — <why>`) and its flags as the listing prints them (`Most Recommended`,
   `Highest Rated`, `HTML`, joined by ` · `, or `—`), plus one summary line counting the guides
   under other headings. That table is what answers "which guides did this pass ingest?" without
   re-opening the site. If `triage()` reports `dropped`, the listing was cut by the size cap: say
   so in the summary line (`pick()` reads the uncapped listing). The linter holds the table to the
   Sources table both ways (a guide read or grepped has a Sources row, and every GameFAQs source is
   in the table), and from 2026-09-15 it requires the flags column and runs the probe's own `pick()`
   over it, so the guide it names must say `read` (an older digest that adds the column is held to
   the pick too); a digest that used no GameFAQs guide writes a
   line starting "No GameFAQs guide used" instead.
3. **Read one guide.** Check `__gf.meta().pages` FIRST: a formatted guide is split across
   pages (The Witcher 3's walkthrough is 19 of them) and every other number describes only
   the page you are on. Move with `?page=N`, zero-based. Then, in this order: `__gf.meta()` →
   `__gf.toc({min:800})` → `__gf.grep("threshold")` / `"rewards"` / `"hidden"` /
   `"upgrades"` / `"economy"` → at most four `__gf.section(i)` reads (page a long one with
   `from`) → `__gf.visited()`, whose answer becomes the guide's **Coverage** line in the
   digest's Sources section: what was read, which greps ran, and the biggest sections that
   were not read. The probe indexes every line of the guide, but only what comes back
   through a tool result reaches the agent — the Coverage line is what stops "we harvested
   this guide" from meaning more than it does, and tells the next pass where to start.
   Budget: about 60KB of context per guide, about twelve pages per game per session.
   The picked walkthrough is usually 400KB to 1.6MB of plain text: never `section()` it blind.
   Run `toc({min:800})`, the five greps and the nouns of the game's own rows (its minigames,
   shops and collectibles), then read at most four sections.
   If `__gf.page().kind` is `"challenge"`, **stop** — never loop. The fallback is the owner's
   real Chrome (`claude-in-chrome`) with the same probe text.
4. **Write the digest as facts land** — not at the end. A lost session then costs a page,
   not a game.
5. **Cross-check** each fact that will become a row: `python3 scripts/wiki_fetch.py <host>
   "<Page>"` or a second guide by a different author. Two distinct pointers on the
   candidate's `pointers:` line before it gets a `row:`.
6. **Write the rows.** In the digest's `## Codex rows` block, give each row a
   placeholder id naming its candidate — `id:"M+1"` is the first `###` under `## Mechanics
   candidates`, `id:"g+2"` the second under `## Minigame candidates` — then
   `node scripts/splice_rows.mjs docs/research/<slug>.md` to see the id map, and
   `--write` to apply it. It assigns ids from the current max, checks every `cat`, `game`,
   `want`, `rt` row and `refs` host against the page's own vocabularies, appends to both
   arrays, writes the assigned ids back into the digest's `row:` lines, and logs the batch
   in the page's `CHANGES` list so the new rows show as **NEW** in the app.
   Sharpening an EXISTING row goes through `scripts/edit_rows.mjs`, which logs the id under `updated`.
   A hand edit (its `refs`, a new reward-table row) **must log the id in today's entry by hand**,
   or `scripts/check_changes.mjs` fails the build. That gate
   exists because an edited row changes nothing the structural validator can see, so
   without it the sharpened row keeps its original date and the owner's review misses it. Then update the counts in CLAUDE.md, copy it to
   AGENTS.md, and run `node scripts/validate_codex.mjs --selftest` and
   `node scripts/digest_lint.mjs`.
7. **Record the delta** under `## Codex delta` and set the game's status.

"No minigame with defined payouts" is a valid result. Never pad.

### What the digest holds

| Section | Maps onto |
|---|---|
| `## Sources` | the guides read — id, title, author, version, updated, category, KB, URL — plus a **Coverage** line per guide, from `__gf.visited()` |
| `## Triage` | every guide listed under Full Game Guides and In-Depth Guides, with its score, decision (read, grep only, skipped — why) and flags (Most Recommended, Highest Rated, HTML): which guides the pass ingested, and that it read the Full Game Guide `pick()` names |
| `## Mechanics candidates` | one `###` per candidate: `cat`, `how`, `loop`, `notes`, `verbs`, `pointers`, `row` — after the splice, each tagged row and each row in a discovery category also needs its entry in `docs/verbs.md` (the validator names any that are missing) |
| `## Minigame candidates` | one `###` per candidate: `p`, `r`, `l`, `pointers`, `row`, and an `rt` table with a `src` column |
| `## Exploration & upgrade facts` | bullets under `### Hidden`, `### Upgrades`, `### Shops & exchange` — the pillar's raw material |
| `## Unverified or contradicted` | single-source facts and conflicts, so the next pass doesn't redo them |
| `## Codex rows` | a paste-ready `js` block, ids as placeholders |
| `## Codex delta` | the ids assigned after the splice |

## Sourcing an older row (the sources pass)

Rows written before the GameFAQs pilot (2026-09-05) carried no `refs`. The sources pass checks each of
them against two distinct sources and puts the links in the data, in the batch order
[`docs/DECISIONS.md`](../DECISIONS.md) records. This lists what is still owed, by game:

```bash
node --input-type=module -e 'import { readFileSync } from "node:fs";
import { extractScript, extractData } from "./scripts/validate_codex.mjs";
const src = extractData(extractScript(readFileSync("JRPG_Design_Codex.html", "utf8")));
const rows = new Function(src + "; return [...BASE_MECHS, ...MINIGAMES];")();
const owed = {};
for (const r of rows) if (!r.refs) (owed[r.game || r.g] ??= []).push(r.id);
console.log(owed);'
```

**What is checked.** A mechanic's `name` and `how`; a minigame's `p`, `r` and `rt`. `loop` is derived, so
it changes only when it restates a wrong `how`. `notes` is design advice and needs no source, unless it
leans on a claim that was cut.

**The rule, claim by claim.** Two distinct raw sources, both read, or the claim is cut from the row and
recorded under `## Unverified or contradicted`. When sources disagree the digest keeps both readings, and
the row follows the two that agree or states neither.

### Per game

1. **Dump the claims**: the rows' text, plus every line `docs/verbs.md` and `docs/lineages.md` quote from them.
2. **GameFAQs**, by runbook steps 2 and 3 above: the whole listing into `## Triage` in listing order, then
   the guide `pick()` names, grepped for the rows' own nouns. If the page files another release beside the
   original, read the pick but take the original's facts from a guide for that release.
3. **The game's wiki**, through `scripts/wiki_fetch.py`. Where it has no page for a system, the second
   source is a second GameFAQs author. A page that covers a remaster uses the remaster's names and numbers.
4. **The digest**: extend the game's existing file, never start a second one. Each row gets a
   `### M123 <exact row name>` block with `pointers:`, `row: M123` and its facts, **one claim to a bullet**.
   Two pointers on a bullet that makes three claims can each cover a different one, and the linter counts
   pointers, not claims (M209 kept a one-source number that way). `## Codex rows` says no new rows. Stamp a new
   digest with `node scripts/game_rows.mjs --game "<title>" --set digest=<slug> --write`.
5. **The row**: rewrite it with `scripts/edit_rows.mjs`, renaming it if the name overclaims, and append by hand two or three `refs`
   labelled with the page and its source. Then **find every number and name in the finished row on two of the
   cited pages**. If a span the ledgers quote is gone, re-quote it and run `node scripts/verb_tags.mjs --write`.
6. **The brief**: check the game's `why` on its `BASE_GAMES` row, shown on its card, against the same sources. On 2026-12-24,
   26 briefs still repeated claims the passes had cut from the rows. `edit_rows.mjs` does not reach it, so edit it by
   hand and put the game's title in the `CHANGES` entry's `games` list.
7. **The changelog**: the ids go in today's `CHANGES` entry under `updated`, one entry per local day. A row that
   entry already names cannot be edited again until the next day, unless the entry is not on `main` yet
   (`edit_rows.mjs --unpublished`).
8. **The gates**, each read unpiped: `validate_codex.mjs --selftest`, the workflow's `node --test` line,
   `check_changes.mjs --base origin/main` (it must name exactly the rows you edited) and `digest_lint.mjs`.
   The `refs` and `digest` counts in CLAUDE.md move with every PR.
9. **The browser**: every card shows its links as links, and an UPDATED pill.

A game with five or more owed rows gets its own PR; smaller games go two or three to a PR. When a batch
closes, [`docs/MILESTONES.md`](../MILESTONES.md) gains one entry and the DECISIONS entry's *Built* line gains the batch.

### Traps

- A pointer's section holds 40 characters. A longer heading still parses, reading its tail as the author's
  name, so cite a guide whose headings fit. Never shorten one, and print it whole before copying it.
- The boxes of generated questions and answers at the top of some Fandom pages are not the article.
- `pick()` cannot tell another game's guide on the same page (Yakuza 0's page files thirteen of them).
- Every flair shares one class, so read its text: `HTML` goes in the flags column, `PS2` or `DS` does not.
