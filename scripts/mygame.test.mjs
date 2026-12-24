/**
 * Offline tests for the My Game board's pure logic: how the owner's pillar judgements add up
 * over a shortlist, and which people recur behind it. The functions live in the page's data
 * region, so these tests evaluate them straight out of JRPG_Design_Codex.html, the way
 * scripts/facets.test.mjs does.
 *
 *   node --test scripts/mygame.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractScript, extractData } from "./validate_codex.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML = readFileSync(join(ROOT, "JRPG_Design_Codex.html"), "utf8");
const { cleanOverrides, cleanCustomMechs, cleanCustomGames, cleanBag, cleanYt, savedSummary, restoreDecisions, mergeSaved } =
  new Function(extractData(extractScript(HTML)) + "; return {cleanOverrides, cleanCustomMechs, cleanCustomGames, cleanBag, cleanYt, savedSummary, restoreDecisions, mergeSaved};")();
const { PILLARS, pillarCoverage, BOARD_CREDITS, FACET_KINDS, creditTally, migrateRetired, resetDecisions } =
  new Function(extractData(extractScript(HTML)) + "; return {PILLARS, pillarCoverage, BOARD_CREDITS, FACET_KINDS, creditTally, migrateRetired, resetDecisions: typeof resetDecisions === 'undefined' ? undefined : resetDecisions};")();

// ---------------------------------------------------------------- pillar coverage

const pool = ["M001", "M002", "M003"].map(id => ({ id }));
const per = counts => ({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, ...counts });

test("the page declares the five pillars these tests count against", () => {
  assert.deepEqual(PILLARS.map(p => p.n), [1, 2, 3, 4, 5]);
});

test("nothing judged: every pillar at zero and the whole shortlist not yet judged", () => {
  for (const judged of [{}, undefined, null]) {
    assert.deepEqual(pillarCoverage(pool, judged), { per: per({}), judged: 0, unjudged: 3, total: 3 }, String(judged));
  }
});

test("an empty list is a judgement: judged, and serving no pillar", () => {
  assert.deepEqual(pillarCoverage(pool, { M001: [] }), { per: per({}), judged: 1, unjudged: 2, total: 3 });
});

test("a repeat counts once, and a number that is not a pillar is ignored", () => {
  assert.deepEqual(pillarCoverage(pool, { M001: [1, 1, 3], M002: [9, 3] }),
    { per: per({ 1: 1, 3: 2 }), judged: 2, unjudged: 1, total: 3 });
});

test("a judgement for a mechanic outside the shortlist is not counted", () => {
  assert.deepEqual(pillarCoverage(pool, { M001: [2], M999: [2, 4] }),
    { per: per({ 2: 1 }), judged: 1, unjudged: 2, total: 3 });
});

test("an entry that is not a list is not a judgement, and never throws", () => {
  assert.deepEqual(pillarCoverage(pool, { M001: "1", M002: { 0: 1 }, M003: 4 }),
    { per: per({}), judged: 0, unjudged: 3, total: 3 });
});

// ---------------------------------------------------------------- credits behind the shortlist

// Synthetic games carrying only what facetsOf reads for credits. B spells the composer in capitals:
// the credit kinds have no vocabulary table, so only facetNorm makes the two one name.
const ib = fields => ({ plat: ["PC"], at: "2026-09-14", ...fields });
const GAMES = {
  A: { title: "A", infobox: ib({ comp: ["Yasunori Mitsuda"], dir: ["Person X"], wri: ["Writer W"] }) },
  B: { title: "B", infobox: ib({ comp: ["YASUNORI MITSUDA"], dir: ["Person Y"], wri: ["Writer W"] }) },
  Custom: { title: "Custom" },
};
const byTitle = games => t => games[t] || null;
const mechs = (...games) => games.map((game, i) => ({ id: `M${i + 1}`, game }));

test("every credit kind the board shows is a facet kind", () => {
  assert.deepEqual(BOARD_CREDITS.map(([k]) => k), ["director", "designer", "writer", "composer"]);
  for (const [k] of BOARD_CREDITS) assert.ok(FACET_KINDS.includes(k), k);
});

test("a name counts once per game, and only names on two or more games are listed", () => {
  // A has two shortlisted mechanics, so Person X has two mechanics but only one game.
  assert.deepEqual(creditTally(mechs("A", "A", "B"), byTitle(GAMES)), {
    names: [
      { k: "writer", v: "Writer W", games: ["A", "B"], mechs: 3 },
      { k: "composer", v: "Yasunori Mitsuda", games: ["A", "B"], mechs: 3 },
    ],
    belowFloor: 2,
  });
});

test("a custom game and a title off the roster add no names, and never throw", () => {
  assert.deepEqual(creditTally(mechs("A", "Custom", "Nowhere"), byTitle(GAMES)), { names: [], belowFloor: 3 });
  assert.deepEqual(creditTally(undefined, byTitle(GAMES)), { names: [], belowFloor: 0 });
});

test("sorted by games, then mechanics, then name", () => {
  const S = {
    S1: { title: "S1", infobox: ib({ comp: ["Composer C"], wri: ["Writer V"], des: ["Designer Q", "Designer P"] }) },
    S2: { title: "S2", infobox: ib({ comp: ["Composer C"], des: ["Designer Q", "Designer P"] }) },
    S3: { title: "S3", infobox: ib({ comp: ["Composer C"] }) },
    S4: { title: "S4", infobox: ib({ wri: ["Writer V"] }) },
  };
  // Writer V: 2 games but 6 mechanics. Composer C: 3 games, 3 mechanics. Games decide first.
  const t = creditTally(mechs("S1", "S2", "S3", "S4", "S4", "S4", "S4", "S4"), byTitle(S));
  assert.deepEqual(t.names.map(n => `${n.v} ${n.games.length}g ${n.mechs}m`),
    ["Composer C 3g 3m", "Writer V 2g 6m", "Designer P 2g 2m", "Designer Q 2g 2m"]);
});

// ---------------------------------------------------------------- saved data follows a retired id

// A synthetic map, so these tests pin the migration's rules rather than today's one retirement.
const MAP = { g081: "g006", M300: "M200" };
const blank = () => ({ overrides: {}, minigameFavs: {}, myGame: { assign: {}, notes: {}, pillars: {} }, seen: "" });
const PIN_A = "https://www.youtube.com/watch?v=aaaaaaaaaaa", PIN_B = "https://www.youtube.com/watch?v=bbbbbbbbbbb";

test("a favourite, a pinned video, a board placement and a pillar judgement follow a retired id", () => {
  const s = blank();
  s.minigameFavs.g081 = true;
  s.overrides.g081 = { yt: PIN_A };
  s.myGame.assign.M300 = "discovery";
  s.myGame.pillars.M300 = [1, 3];
  migrateRetired(s, MAP);
  assert.deepEqual(s.minigameFavs, { g006: true });
  assert.deepEqual(s.overrides, { g006: { yt: PIN_A } });
  assert.deepEqual(s.myGame.assign, { M200: "discovery" });
  assert.deepEqual(s.myGame.pillars, { M200: [1, 3] });
});

test("the successor's own saved data wins, and the retired id's fills only its gaps", () => {
  const s = blank();
  s.overrides = { M300: { rating: 4, notes: "old notes" }, M200: { rating: 2 }, g081: { yt: PIN_A }, g006: { yt: PIN_B } };
  s.myGame.assign = { M300: "combat", M200: "parked" };
  s.myGame.pillars = { M300: [2], M200: [] };
  migrateRetired(s, MAP);
  assert.deepEqual(s.overrides, { M200: { rating: 2, notes: "old notes" }, g006: { yt: PIN_B } });
  assert.deepEqual(s.myGame.assign, { M200: "parked" });
  assert.deepEqual(s.myGame.pillars, { M200: [] }, "an empty judgement is still the successor's judgement");
});

test("running the migration twice changes nothing, and unrelated keys are untouched", () => {
  const s = blank();
  s.minigameFavs = { g081: true, g010: true };
  s.overrides = { g010: { yt: PIN_B } };
  s.seen = "2026-09-14";
  migrateRetired(s, MAP);
  const once = JSON.stringify(s);
  migrateRetired(s, MAP);
  assert.equal(JSON.stringify(s), once);
  assert.deepEqual(s.minigameFavs, { g010: true, g006: true });
  assert.deepEqual(s.overrides, { g010: { yt: PIN_B } });
  assert.equal(s.seen, "2026-09-14");
});

test("a store with no retired keys, an older store without a board, or no map, never throws", () => {
  assert.deepEqual(migrateRetired(blank(), MAP), blank());
  assert.doesNotThrow(() => migrateRetired({ overrides: {}, minigameFavs: {} }, MAP));
  assert.deepEqual(migrateRetired(blank(), undefined), blank());
});

test("the page's normalizeStore runs the migration on every load and import", () => {
  // normalizeStore sits past the data region, so its call is pinned in the source; the browser
  // check drives it for real.
  const body = HTML.match(/\nfunction normalizeStore\(s\)\{([\s\S]*?)\n\}/);
  assert.ok(body, "normalizeStore found");
  assert.match(body[1], /\n  migrateRetired\(s, RETIRED\);\n  return s;$/, "the migration runs after every default, just before the return");
});

// ---------------------------------------------------------------- Reset decisions

const PIN_C = "https://www.youtube.com/watch?v=ccccccccccc";
const seeded = () => ({
  overrides: { M001: { want: "Yes", rating: 4, notes: "mine" }, M002: { want: "" }, M003: { rating: 2 }, g020: { yt: PIN_C } },
  customMechs: [{ id: "C1", game: "Mine", name: "Custom", want: "Maybe", rating: 3 }],
  customGames: [{ title: "Mine" }],
  gameStatus: { Mine: "Researching" },
  minigameFavs: { g020: true },
  myGame: { assign: { M001: "combat" }, notes: { combat: "n" }, pillars: { M001: [1] } },
  seen: "2026-09-14",
});

test("Reset decisions clears every decision and star rating, and counts what it cleared", () => {
  assert.equal(typeof resetDecisions, "function", "the page defines resetDecisions in its data region");
  const s = seeded();
  assert.deepEqual(resetDecisions(s), { decisions: 2, ratings: 3 }, "an override of \"\" is removed but was never a decision");
  assert.deepEqual(s.overrides, { M001: { notes: "mine" }, g020: { yt: PIN_C } }, "an override left empty goes; notes and a pinned video stay");
  assert.deepEqual(s.customMechs, [{ id: "C1", game: "Mine", name: "Custom", want: "", rating: 0 }]);
});

test("Reset decisions keeps the board, the pillar ticks, favourites and everything else", () => {
  assert.equal(typeof resetDecisions, "function");
  const s = seeded(), before = seeded();
  resetDecisions(s);
  for (const k of ["myGame", "minigameFavs", "customGames", "gameStatus", "seen"]) assert.deepEqual(s[k], before[k], k);
});

test("a second reset clears nothing, and a blank store is fine", () => {
  assert.equal(typeof resetDecisions, "function");
  const s = seeded();
  resetDecisions(s);
  const once = JSON.parse(JSON.stringify(s));
  assert.deepEqual(resetDecisions(s), { decisions: 0, ratings: 0 });
  assert.deepEqual(s, once);
  assert.deepEqual(resetDecisions(blank()), { decisions: 0, ratings: 0 });
  assert.deepEqual(resetDecisions({}), { decisions: 0, ratings: 0 });
});

// ---------------------------------------------------------------- what comes back from storage or a backup

const junk = [null, undefined, 4, "x", true, [], [1], () => 1];

test("a slot of the wrong type cleans to an empty one, and never throws", () => {
  for (const j of junk) {
    assert.deepEqual(cleanOverrides(j), {}, String(j));
    assert.deepEqual(cleanBag(j, v => v), {}, String(j));
    assert.deepEqual(cleanCustomMechs(j), [], String(j));
    assert.deepEqual(cleanCustomGames(j), [], String(j));
  }
});

test("a saved override keeps the four keys the app writes, and only values it could have written", () => {
  const yt = "https://www.youtube.com/watch?v=abc";
  assert.deepEqual(cleanOverrides({
    M001: { want: "Yes", rating: 5, notes: "", yt }, M002: { want: "", rating: 0 }, M003: { want: "yes", rating: 6, how: "x" },
    M004: { rating: 2.5, notes: 3 }, M005: null, M006: { yt: "javascript:alert(1)" },
  }), { M001: { want: "Yes", rating: 5, notes: "", yt }, M002: { want: "", rating: 0 } });
});

test("an added mechanic keeps its id; a bad or repeated id is replaced without taking another row's", () => {
  const row = { game: "G", name: "N" };
  const ids = cleanCustomMechs([{ ...row, id: "C1" }, { ...row, id: "C1" }, { ...row, id: "M001" }, { ...row }, { ...row, id: "C2" }, { id: "C9", name: "no game" }]).map(m => m.id);
  assert.deepEqual(ids, ["C1", "C3", "C4", "C5", "C2"]);
});

test("an added entry comes back with every field the app writes, in a type the page can print", () => {
  assert.deepEqual(cleanCustomMechs([{ id: "C5", game: "G", name: 7, how: { a: 1 }, want: "No", rating: 3, verbs: "x" }]),
    [{ id: "C5", game: "G", name: "7", cat: "", how: "", loop: "", notes: "", want: "No", rating: 3 }]);
  assert.deepEqual(cleanCustomGames([{ title: "T", year: 1999, status: "Done", mc: "<b>" }, { title: " " }, { year: 1 }]),
    [{ title: "T", year: 1999, dev: "—", status: "To Research", why: "" }]);
});

test("a pinned video is an https YouTube link to an actual video", () => {
  assert.equal(cleanYt(" https://youtu.be/abc "), "https://youtu.be/abc");
  assert.equal(cleanYt(""), "");
  for (const bad of ["javascript:alert(1)", "http://youtu.be/abc", "https://youtu.be/", "https://youtube.com/watch", "https://evil.com/watch?v=a", "https://youtube.com.evil.com/watch?v=a", "x"]) assert.equal(cleanYt(bad), null, bad);
});

const holding = over => ({ overrides: {}, customMechs: [], customGames: [], gameStatus: {}, minigameFavs: {}, myGame: { assign: {}, notes: {}, pillars: {} }, ...over });

test("the import question names everything the store holds, and an untouched store asks nothing", () => {
  assert.equal(savedSummary(holding({ overrides: { M001: { want: "", rating: 0 } } })), "");
  assert.equal(savedSummary(holding({
    overrides: { M001: { want: "Yes", rating: 3 }, M002: { want: "No", notes: "n" }, g001: { yt: "u" } }, customMechs: [{ want: "Yes" }], customGames: [{}, {}],
    gameStatus: { A: "x", B: "y" }, minigameFavs: { g1: true }, myGame: { assign: { M001: "combat" }, notes: { combat: "x" }, pillars: { M001: [] } },
  })), "3 decisions, 1 star rating, 2 notes, 1 pinned video, 1 saved minigame idea, 1 board placement, 1 pillar judgement, 1 added mechanic, 2 added games, 2 changed game statuses");
});

test("undoing a reset puts back decisions and ratings and leaves everything else as it is now", () => {
  const before = holding({ overrides: { M001: { want: "Yes", rating: 4, notes: "old" }, M002: { notes: "kept" } }, customMechs: [{ id: "C1", want: "No", rating: 1 }, { id: "C2", want: "Yes" }] });
  const now = holding({ overrides: { M001: { notes: "new" } }, customMechs: [{ id: "C1", want: "", rating: 0, notes: "x" }], minigameFavs: { g001: true } });
  restoreDecisions(now, before);
  assert.deepEqual(now.overrides, { M001: { notes: "new", want: "Yes", rating: 4 } });
  assert.deepEqual(now.customMechs, [{ id: "C1", want: "No", rating: 1, notes: "x" }]);
  assert.deepEqual(now.minigameFavs, { g001: true });
});

test("a merge keeps what each side changed, and this tab's version where both did", () => {
  const base = { overrides: { M1: { want: "Yes", notes: "a" }, M2: { want: "No" }, M3: { want: "No" } }, favs: { g1: true }, list: [1, 2] };
  const mine = { overrides: { M1: { want: "Yes", notes: "mine" }, M3: { want: "No" }, M4: { want: "Yes" } }, favs: { g1: true }, list: [1] };
  const theirs = { overrides: { M1: { want: "No", notes: "theirs" }, M2: { want: "No" }, M5: { rating: 3 } }, favs: {}, list: [1, 2, 3] };
  assert.deepEqual(mergeSaved(base, mine, theirs), { overrides: { M1: { want: "No", notes: "mine" }, M4: { want: "Yes" }, M5: { rating: 3 } }, favs: {}, list: [1] });
  assert.deepEqual(mergeSaved(base, base, theirs), theirs);
  assert.deepEqual(mergeSaved(base, mine, base), mine);
});

test("added games and mechanics merge entry by entry", () => {
  const game = (title, status = "To Research") => ({ title, status }), mech = (id, name) => ({ id, name });
  const out = mergeSaved({ customGames: [game("A"), game("B")], customMechs: [mech("C1", "x")] },
    { customGames: [game("A", "Researched"), game("B"), game("Mine")], customMechs: [] },
    { customGames: [game("A"), game("Theirs")], customMechs: [mech("C1", "x"), mech("C2", "y")] });
  assert.deepEqual(out, { customGames: [game("A", "Researched"), game("Theirs"), game("Mine")], customMechs: [mech("C2", "y")] });
  const twins = [{ title: "A", why: "1" }, { title: "A", why: "2" }];
  assert.deepEqual(mergeSaved({ g: twins }, { g: twins }, { g: [...twins, { title: "B" }] }).g.length, 3, "two entries sharing a title stay two");
});

// ---------------------------------------------------------------- Export design brief

const { designBrief } = new Function(extractData(extractScript(HTML)) + "; return {designBrief: typeof designBrief === 'undefined' ? undefined : designBrief};")();

const mech = (id, over) => ({ id, game: "Game " + id, name: "Name " + id, cat: "Party & Buildcraft", how: `How ${id}.`, loop: `Loop ${id}.`, notes: `Notes ${id}.`, want: "Yes", ...over });
const game = (id, over) => ({ id, g: "Game " + id, n: "Name " + id, p: `Play ${id}.`, r: `Pays ${id}.`, l: `Lesson ${id}.`, ...over });
const brief = ({ mechs = [], minigames = [], assign = {}, notes = {}, pillars = {} } = {}) =>
  designBrief({ mechs, minigames, myGame: { assign, notes, pillars }, date: "2026-12-24" });
const headings = md => md.split("\n").filter(l => /^## /.test(l));
/** One section's text, by its title, without the rule that closes it. */
const part = (md, title) => md.split(/\n\n---\n\n/).find(s => new RegExp(`^## \\d+\\. ${title}\n`).test(s + "\n"));

test("a small board exports as this exact brief", () => {
  const md = brief({
    mechs: [mech("M001"), mech("M002", { want: "Maybe" }), mech("M003")],
    minigames: [game("g001", { rt: [{ at: "First place", get: "Gold Card" }] })],
    assign: { M001: "combat", M002: "combat" }, notes: { combat: "Defence is the skill." }, pillars: { M001: [3, 1], M002: [] },
  });
  assert.equal(md, `# My game: design brief

> Exported from the JRPG Design Codex on 2026-12-24. Codex IDs (\`M001\`, \`g001\`) are cited throughout.
>
> 3 mechanics (2 Yes, 1 Maybe): 2 placed in a system, 1 unsorted. 1 saved minigame idea.

---

## 1. Discovery & Traversal

*How the world hides things, and how you reach them.*

Nothing placed here yet.

---

## 2. Combat (Timing)

*The fight itself — defence as the skill expression.*

> Defence is the skill.

### Name M001

\`M001\` · Game M001 · Party & Buildcraft

**How it works.** How M001.

**Reward loop.** Loop M001.

**Adaptation.** Notes M001.

**Pillars.** I. The world rewards exploration · III. Discovery breeds discovery

### Name M002

\`M002\` · Game M002 · Party & Buildcraft · Maybe

**How it works.** How M002.

**Reward loop.** Loop M002.

**Adaptation.** Notes M002.

**Pillars.** None of the five.

---

## 3. Progression & Upgrades

*Everything that grows: party, gear, tools, shops.*

Nothing placed here yet.

---

## 4. Minigames & Venues

*Side activities that pay back into the main game.*

Nothing placed here yet.

---

## 5. World & Base-building

*The place that becomes yours.*

Nothing placed here yet.

---

## 6. Parked

*Worth loving, not worth building here.*

Nothing placed here yet.

---

## 7. Unsorted

*Not yet placed in a system.*

### Name M003

\`M003\` · Game M003 · Party & Buildcraft

**How it works.** How M003.

**Reward loop.** Loop M003.

**Adaptation.** Notes M003.

**Pillars.** Not yet judged.

---

## 8. Minigame ideas

### Name g001

\`g001\` · Game g001

**How it plays.** Play g001.

**Rewards.** Pays g001.

| Condition | Reward |
|---|---|
| First place | Gold Card |

**Design lesson.** Lesson g001.

---

## 9. Pillar coverage

| Pillar | Test question | Mechanics |
|---|---|---|
| I. The world rewards exploration | If a player wanders off the path here, do they get something? (item, lore, upgrade, secret, or more game) | 1 |
| II. Everything has upgrades | Does this system have its own progress bar? Can the player make it better over time? | 0 |
| III. Discovery breeds discovery | Does this reward chain into another reward? | 1 |
| IV. Rewards are layered | How many progress systems does completing this touch? Aim for two or more. | 0 |
| V. Knowledge is a reward | Can a player be rewarded here just for paying attention? | 0 |

Judged against the pillars so far: 2 of 3.
`);
});

test("a board with nothing on it exports nothing, and any one kind of work is enough to export", () => {
  assert.equal(brief(), "");
  assert.equal(brief({ assign: { M001: "combat" }, pillars: { M001: [1] }, notes: { combat: "  " } }), "", "leftovers of a mechanic no longer shortlisted, and a blank note");
  assert.match(brief({ mechs: [mech("M001")] }), /### Name M001/);
  assert.match(brief({ minigames: [game("g001")] }), /### Name g001/);
  assert.match(brief({ notes: { world: "A town that grows." } }), /> A town that grows\./);
});

test("the unsorted and minigame sections appear only when they hold something", () => {
  const systems = ["## 1. Discovery & Traversal", "## 2. Combat (Timing)", "## 3. Progression & Upgrades", "## 4. Minigames & Venues", "## 5. World & Base-building", "## 6. Parked"];
  assert.deepEqual(headings(brief({ mechs: [mech("M001")], assign: { M001: "parked" } })), [...systems, "## 7. Pillar coverage"]);
  assert.deepEqual(headings(brief({ minigames: [game("g001")] })), [...systems, "## 7. Minigame ideas", "## 8. Pillar coverage"]);
});

test("a mechanic filed under a system the board no longer has is exported as unsorted", () => {
  for (const gone of ["gone", "constructor"]) {
    const md = brief({ mechs: [mech("M001")], assign: { M001: gone } });
    assert.match(part(md, "Unsorted") ?? "", /### Name M001/, gone);
    assert.match(md, /0 placed in a system, 1 unsorted/, gone);
  }
});

test("the brief ignores a pillar number that is not a pillar, as the strip does", () => {
  const md = brief({ mechs: [mech("M001"), mech("M002")], pillars: { M001: [9, 2, 2], M002: "1" } });
  assert.match(md, /\*\*Pillars\.\*\* II\. Everything has upgrades\n/);
  assert.match(md, /\*\*Pillars\.\*\* Not yet judged\.\n/);
  assert.match(part(md, "Pillar coverage"), /\| II\. .* \| 1 \|\n/);
});

test("what the owner typed cannot break the brief's structure", () => {
  const md = brief({
    mechs: [mech("M001", { name: "Two\nlines", how: "<!-- hidden", notes: "# Not a heading\n\n- a point" }), mech("C1", { game: "", cat: "", how: "", loop: " ", notes: "" })],
    minigames: [game("g001", { rt: [{ at: "1st | 2nd\nplace", get: "A" }] })],
    notes: { combat: "First rule.\n## 9. Not a section\n---" },
  });
  assert.equal(headings(md).length, 9);
  assert.match(part(md, "Combat \\(Timing\\)"), /\n> First rule\.\n> ## 9\. Not a section\n> ---\n/);
  assert.match(md, /\n### Two lines\n/);
  assert.match(md, /\*\*How it works\.\*\* \\<!-- hidden\n/);
  assert.match(md, /\*\*Adaptation\.\*\*\n\n> # Not a heading\n>\n> - a point\n/);
  assert.match(md, /\n\| 1st \\\| 2nd place \| A \|\n/);
  assert.match(md, /### Name C1\n\n`C1`\n\n\*\*Pillars\.\*\*/, "a field left empty leaves no label behind");
});
