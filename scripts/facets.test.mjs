/**
 * Offline tests for the Games-tab facets: the vocabulary fold, the query grammar and the matcher.
 * They live in the page's data region so the page and the validator run one implementation, and
 * these tests evaluate them straight out of JRPG_Design_Codex.html.
 *
 *   node --test scripts/facets.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractScript, extractData, validate } from "./validate_codex.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML = readFileSync(join(ROOT, "JRPG_Design_Codex.html"), "utf8");
const NAMES = ["BASE_GAMES", "BASE_MECHS", "MINIGAMES", "facetLookup", "canonFacet", "facetsOf", "parseGameQuery", "parseQuery", "withFacet", "withoutFacet", "buildGameQuery", "matchesFacets",
  "MECH_QUERY_KEYS", "MG_QUERY_KEYS", "matchesRowQuery", "exactTitlesOf", "relatedGames", "relatedScore",
  "CHANGES", "expandIds", "gameChangeDates", "sortByLastChange", "groupRows", "BROWSE_CAP", "browseSlice"];
const { BASE_GAMES, BASE_MECHS, MINIGAMES, facetLookup, canonFacet, facetsOf, parseGameQuery, parseQuery, withFacet, withoutFacet, buildGameQuery, matchesFacets,
  MECH_QUERY_KEYS, MG_QUERY_KEYS, matchesRowQuery, exactTitlesOf, relatedGames, relatedScore,
  CHANGES, expandIds, gameChangeDates, sortByLastChange, groupRows, BROWSE_CAP, browseSlice } =
  new Function(extractData(extractScript(HTML)) + `; return {${NAMES.join(", ")}};`)();

const game = title => {
  const g = BASE_GAMES.find(x => x.title === title);
  assert.ok(g, `roster has ${title}`);
  return g;
};
const values = (g, k) => [...facetsOf(g)[k]];
const matches = (g, q) => matchesFacets(g, parseGameQuery(q).facets);

test("a query's key:value and key:\"two words\" tokens are facets, the rest is text", () => {
  assert.deepEqual(parseGameQuery('platform:PC genre:"Action RPG" ys'),
    { text: "ys", facets: [{ k: "platform", v: "PC" }, { k: "genre", v: "Action RPG" }] });
  assert.deepEqual(parseGameQuery("plat:SNES developer:Square publisher:Enix franchise:Mana year:1990s").facets.map(f => f.k),
    ["platform", "dev", "pub", "series", "year"]);
});

test("a colon that is not a facet stays text", () => {
  for (const q of ["Metaphor: ReFantazio", "ys viii:lacrimosa", "platform:", 'genre:"Action RPG']) {
    const p = parseGameQuery(q);
    assert.deepEqual(p.facets, [], q);
    assert.equal(p.text, q, q);
  }
});

test("one facet spelled two ways is one facet", () => {
  assert.deepEqual(parseGameQuery("genre:RPG genre:role-playing dev:Squaresoft dev:SquareSoft").facets,
    [{ k: "genre", v: "RPG" }, { k: "dev", v: "Squaresoft" }]);
});

test("every spelling folds to the canonical one; case, spacing and punctuation never need an entry", () => {
  const cases = [
    ["genre", "Role-Playing", "RPG"], ["genre", "role playing", "RPG"], ["genre", "Japanese-Style", "JRPG"],
    ["genre", "Tactics", "Tactical RPG"], ["genre", "Action Adventure", "Action-Adventure"],
    ["platform", "Super Nintendo", "SNES"], ["platform", "snes", "SNES"], ["platform", "pc", "PC"],
    ["dev", "SquareSoft", "Square"], ["dev", "Squaresoft", "Square"], ["pub", "Square EA", "Square Electronic Arts"],
    ["dev", "From Software", "FromSoftware"], ["series", "Dragon Quest / Warrior", "Dragon Quest"],
  ];
  for (const [k, raw, want] of cases) assert.equal(canonFacet(k, raw), want, `${k} ${raw}`);
});

test("a trailing release qualifier is dropped, an unlisted studio stands as itself, junk folds to nothing", () => {
  assert.equal(canonFacet("dev", "Chunsoft (SFC)"), "Chunsoft");
  assert.equal(canonFacet("dev", "  Radical   Fish Games "), "Radical Fish Games");
  assert.equal(canonFacet("dev", "—"), "");
  assert.equal(canonFacet("dev", ""), "");
  assert.equal(facetLookup("dev", "Squaresoft").via, "SquareSoft");
  assert.equal(facetLookup("platform", "PC").via, "PC");
  assert.equal(facetLookup("dev", "Radical Fish Games").via, null);
});

test("a harvested game's facets fold GameFAQs and Wikipedia together, GameFAQs' first", () => {
  const cc = game("CrossCode"), ct = game("Chrono Trigger");
  assert.deepEqual(values(cc, "platform"), ["PC", "Linux", "macOS", "Nintendo Switch", "PlayStation 4", "Xbox One", "Xbox Series X/S", "PlayStation 5"]);
  assert.deepEqual(values(cc, "genre"), ["RPG", "Action RPG"], "Wikipedia's Action role-playing folds into GameFAQs' label");
  assert.deepEqual(values(cc, "pub"), ["Deck13"], "GameFAQs' Deck 13 and Wikipedia's Deck13 are one publisher");
  assert.deepEqual(values(cc, "year"), ["2018", "2010s"]);
  assert.deepEqual(values(ct, "platform").slice(0, 2), ["SNES", "PlayStation"]);
  assert.ok(values(ct, "platform").includes("PC"), "Wikipedia's Windows is PC");
  assert.deepEqual(values(ct, "genre"), ["RPG", "JRPG", "Turn-Based"], "Wikipedia's turn-based RPG category widens the GameFAQs genre");
  assert.deepEqual(values(ct, "dev"), ["Square"]);
  assert.deepEqual(values(ct, "composer"), ["Yasunori Mitsuda", "Nobuo Uematsu", "Noriko Matsueda"]);
});

test("a card's summary reads only the primary sources", () => {
  const primary = (g, k) => [...facetsOf(g, s => s.from !== "wp")[k]];
  assert.deepEqual(primary(game("CrossCode"), "platform"), ["PC"]);
  assert.deepEqual(primary(game("Chrono Trigger"), "composer"), []);
});

test("an infobox's credits and engine are facets, qualifiers dropped, and one spelling is one value", () => {
  const g = { title: "Lantern Vale", year: 2001, dev: "d", status: "Researched",
    gf: { plat: "PC", genre: ["Role-Playing"], dev: "Lantern Works", pub: "XSEED Games" },
    infobox: { plat: ["Windows", "Linux"], genre: ["hack and slash"], dev: ["LANTERN works", "Harbor Soft"], pub: ["Xseed Games", "Harbor Soft (JP)"],
      series: ["Lantern"], comp: ["Mira Tone (Remaster)"], engine: ["Unity (HD)"], at: "2026-09-13" } };
  assert.deepEqual(values(g, "platform"), ["PC", "Linux"]);
  assert.deepEqual(values(g, "genre"), ["RPG", "Hack and Slash"]);
  assert.deepEqual(values(g, "dev"), ["Lantern Works", "Harbor Soft"]);
  assert.deepEqual(values(g, "pub"), ["XSEED Games", "Harbor Soft"]);
  assert.deepEqual(values(g, "series"), ["Lantern"]);
  assert.deepEqual(values(g, "composer"), ["Mira Tone"]);
  assert.deepEqual(values(g, "engine"), ["Unity"]);
  assert.ok(matches(g, 'composer:"mira tone" engine:unity platform:linux'));
  assert.ok(!matches(g, "platform:macOS"));
});

test("a custom game with no GameFAQs details falls back to its own row, co-developers split", () => {
  const mine = { title: "Mine", year: "1998", dev: "Ape / HAL Laboratory", status: "To Research" };
  assert.deepEqual(values(mine, "dev"), ["Ape", "HAL Laboratory"]);
  assert.deepEqual(values(mine, "year"), ["1998", "1990s"]);
  assert.deepEqual(values(mine, "status"), ["To Research"]);
  assert.deepEqual(values(mine, "platform"), []);
  assert.deepEqual(values({ title: "Queued", year: "—", dev: "—", status: "To Research" }, "year"), []);
  assert.deepEqual(values({ title: "Queued", year: "—", dev: "—", status: "To Research" }, "dev"), []);
});

test("a facet matches its games and not their neighbours, and facets AND together", () => {
  const cc = game("CrossCode"), ct = game("Chrono Trigger"), terra = game("Terranigma"), eb = game("EarthBound");
  assert.ok(matches(cc, "platform:PC"));
  assert.ok(!matches(game("Final Fantasy X"), "platform:PC"), "Final Fantasy X is on PlayStation 2 alone");
  assert.ok(matches(ct, 'composer:"Nobuo Uematsu"') && matches(game("Final Fantasy X"), "music:\"nobuo uematsu\""));
  assert.ok(!matches(cc, 'composer:"Nobuo Uematsu"'));
  assert.ok(matches(cc, "genre:RPG") && matches(ct, "genre:RPG"));
  assert.ok(matches(ct, "genre:JRPG") && !matches(cc, "genre:JRPG"));
  assert.ok(matches(ct, "platform:SNES year:1995") && matches(terra, "platform:SNES year:1995"));
  assert.ok(!matches(eb, "platform:SNES year:1995"), "EarthBound is SNES but 1994");
  assert.ok(matches(eb, "platform:snes year:1990s"));
  assert.ok(!matches(ct, "platform:Nonexistent"));
  assert.ok(matches(ct, ""));
});

test("every spelling of a studio lands in ONE filter", () => {
  const square = /^(SquareSoft|Squaresoft|Square)( \(.*\))?$/;
  const raw = BASE_GAMES.filter(g => [g.gf?.dev, ...(g.infobox?.dev ?? [])].some(d => square.test(d ?? "")));
  assert.ok(raw.length > 1, "the roster still has Square games");
  assert.equal(BASE_GAMES.filter(g => matches(g, "dev:Square")).length, raw.length);
  assert.equal(BASE_GAMES.filter(g => matches(g, "dev:squaresoft")).length, raw.length);
});

test("a Wikipedia category is a facet only when CATEGORY_FACETS names it, and may widen a genre", () => {
  const g = { title: "Lantern Vale", year: 1999, dev: "d", status: "Researched", wp: "Lantern Vale",
    gf: { plat: "PlayStation", genre: ["Role-Playing"] },
    wpcats: ["1999 video games", "Japan Game Award winners", "Single-player video games", "Turn-based role-playing video games",
      "Video games about time travel", "Science fantasy role-playing video games", "Science fantasy video games"] };
  assert.deepEqual(values(g, "theme"), ["Time travel", "Science fantasy"], "two categories naming one theme are one value");
  assert.deepEqual(values(g, "genre"), ["RPG", "Turn-Based"]);
  assert.deepEqual(values(g, "award"), ["Japan Game Award"]);
  assert.deepEqual(values(g, "feature"), [], "an unmapped category is not a facet");
  assert.ok(matches(g, 'theme:"time travel" award:"japan game award" genre:turn-based'));
  assert.ok(!matches(g, "theme:dragons"));
  assert.deepEqual([...facetsOf(g, s => s.from !== "wp").theme], [], "a card's summary never reads categories");
  assert.deepEqual(values({ ...g, wpcats: undefined }, "theme"), []);
});

test("the roster's categories land where the table puts them", () => {
  const ct = game("Chrono Trigger");
  assert.ok(values(ct, "theme").includes("Time travel"));
  assert.ok(values(ct, "feature").includes("Silent protagonist"));
  assert.ok(values(game("Elden Ring"), "award").includes("The Game Awards Game of the Year"));
  assert.ok(matches(game("Persona 5 Royal"), 'theme:tokyo genre:"social sim"'));
  assert.ok(!matches(game("CrossCode"), "genre:turn-based"));
});

test("adding a facet narrows, adding it again is a no-op, removing it keeps the rest", () => {
  assert.equal(withFacet("platform:PC ys", "year", "1998"), "platform:PC year:1998 ys");
  assert.equal(withFacet("platform:PC ys", "platform", "pc"), "platform:PC ys");
  assert.equal(withFacet("", "genre", "Action RPG"), 'genre:"Action RPG"');
  assert.equal(withoutFacet("genre:role-playing platform:PC ys", "genre", "RPG"), "platform:PC ys");
  const q = 'series:"Dragon Quest" plat:SNES old save';
  assert.deepEqual(parseGameQuery(buildGameQuery(parseGameQuery(q))), parseGameQuery(q));
});

test("the validator folds the real roster through the page's vocabulary without complaint", () => {
  const { errors } = validate(HTML, {});
  assert.deepEqual(errors.filter(e => /FACET_VOCAB|facet/i.test(e)), []);
});

// ---------------------------------------------------------------- the Mechanics and Minigames searches

const gameRow = title => BASE_GAMES.find(x => x.title === title) || null;
const EXACT_TITLES = exactTitlesOf(BASE_GAMES);
const rowMatches = (row, title, q, keys) => matchesRowQuery(row, title, gameRow(title), parseQuery(q, keys).facets, EXACT_TITLES);
const mechsFor = q => BASE_MECHS.filter(m => rowMatches(m, m.game, q, MECH_QUERY_KEYS));
const minisFor = q => MINIGAMES.filter(m => rowMatches(m, m.g, q, MG_QUERY_KEYS));

test("the row searches take the Games grammar plus their own keys, and only their own", () => {
  assert.deepEqual(parseQuery('cat:traversal platform:SNES verb:"a second" ys', MECH_QUERY_KEYS),
    { text: "ys", facets: [{ k: "cat", v: "traversal" }, { k: "platform", v: "SNES" }, { k: "verb", v: "a second" }] });
  assert.deepEqual(parseQuery("table:no cat:traversal", MG_QUERY_KEYS),
    { text: "cat:traversal", facets: [{ k: "table", v: "no" }] }, "cat is not a minigame key");
  assert.deepEqual(parseGameQuery("cat:traversal table:no").facets, [], "the Games grammar is unchanged");
  assert.deepEqual(parseQuery("constructor:x toString:y", MECH_QUERY_KEYS).facets, [], "an inherited property is not a key");
  assert.equal(withoutFacet("cat:traversal want:yes ys", "cat", "Traversal", MECH_QUERY_KEYS), "want:yes ys");
  assert.equal(withFacet("ys", "table", "no", MG_QUERY_KEYS), "table:no ys");
});

test("a game key answers through the row's game, and a row whose game is off the roster fails it", () => {
  const snesTitles = new Set(BASE_GAMES.filter(g => matches(g, "platform:SNES")).map(g => g.title));
  const expected = BASE_MECHS.filter(m => snesTitles.has(m.game)).map(m => m.id);
  assert.ok(expected.length > 0, "the roster still has SNES games with mechanics");
  assert.deepEqual(mechsFor("platform:SNES").map(m => m.id), expected);
  const g001 = MINIGAMES.find(m => m.id === "g001");
  assert.equal(gameRow(g001.g), null, "g001's game is not on the roster");
  assert.ok(!rowMatches(g001, g001.g, 'series:"Final Fantasy"', MG_QUERY_KEYS));
  // Its own keys still answer. Each fixture sets the table state it asks about, so the rule does not
  // depend on whether g001 happens to carry a reward table today (it gained one on 2026-09-14).
  const bare = { ...g001, rt: undefined }, tabled = { ...g001, rt: [{ at: "a finish", get: "a prize" }] };
  assert.ok(rowMatches(bare, bare.g, "table:no id:g001", MG_QUERY_KEYS), "its own keys still answer: no table");
  assert.ok(!rowMatches(bare, bare.g, "table:yes id:g001", MG_QUERY_KEYS), "a row with no table is not tabled");
  assert.ok(rowMatches(tabled, tabled.g, "table:yes id:g001", MG_QUERY_KEYS), "its own keys still answer: a table");
});

test("a row's own keys: category and verb by prefix, game by whole words, id exactly, want and table", () => {
  assert.deepEqual([...new Set(mechsFor("cat:exploration").map(m => m.cat))], ["Exploration & Rewards"]);
  assert.equal(mechsFor("cat:exploration").length, BASE_MECHS.filter(m => m.cat === "Exploration & Rewards").length);
  const mastery = BASE_MECHS.filter(m => (m.verbs || []).includes("Mastery reveal")).map(m => m.id);
  assert.ok(mastery.length > 0);
  assert.deepEqual(mechsFor("verb:mastery").map(m => m.id), mastery);
  const titles = q => [...new Set(mechsFor(q).map(m => m.game))].sort();
  assert.deepEqual(titles('game:"Final Fantasy X"'), ["Final Fantasy X"], "X is not XII");
  assert.deepEqual(titles("game:persona"), ["Persona 4", "Persona 5 Royal"]);
  assert.deepEqual(mechsFor("id:m001").map(m => m.id), ["M001"]);
  // The data ships no decisions (the validator holds want at ""), so the want words are pinned on
  // synthetic rows, and the real rows answer only "undecided".
  const decided = [["M901", "Yes"], ["M902", "Maybe"], ["M903", "No"], ["M904", ""]].map(([id, want]) => ({ id, game: "Final Fantasy X", want }));
  const wanted = q => decided.filter(m => rowMatches(m, m.game, q, MECH_QUERY_KEYS)).map(m => m.id);
  assert.deepEqual(wanted("want:yes"), ["M901"]);
  assert.deepEqual(wanted("want:maybe"), ["M902"]);
  assert.deepEqual(wanted("want:no"), ["M903"]);
  assert.deepEqual(wanted("want:undecided"), ["M904"]);
  assert.equal(mechsFor("want:undecided").length, BASE_MECHS.length, "every shipped mechanic is undecided");
  assert.equal(minisFor("table:no").length, MINIGAMES.filter(m => !m.rt).length);
  assert.equal(minisFor("table:yes").length + minisFor("table:no").length, MINIGAMES.length);
  assert.deepEqual(parseQuery("table:yes", MECH_QUERY_KEYS), { text: "table:yes", facets: [] }, "table is a minigame key; on Mechanics it is plain text");
});

test("a game key naming a roster title exactly lists only that game, and a partial name still matches by whole words", () => {
  const titlesFor = q => [...new Set(mechsFor(q).map(m => m.game))].sort();
  assert.deepEqual(titlesFor('game:"Xenoblade Chronicles"'), ["Xenoblade Chronicles"], "not Xenoblade Chronicles 3");
  assert.deepEqual(titlesFor('game:"xenoblade  chronicles"'), ["Xenoblade Chronicles"], "case and spacing still fold");
  assert.deepEqual(titlesFor("game:xenoblade"), ["Xenoblade Chronicles", "Xenoblade Chronicles 3"]);
  assert.deepEqual(titlesFor('game:"Persona 4"'), ["Persona 4"]);
  assert.deepEqual(titlesFor("game:persona"), ["Persona 4", "Persona 5 Royal"]);
  const withoutRoster = BASE_MECHS.filter(m => matchesRowQuery(m, m.game, gameRow(m.game), parseQuery('game:"Xenoblade Chronicles"', MECH_QUERY_KEYS).facets));
  assert.ok(withoutRoster.some(m => m.game === "Xenoblade Chronicles 3"), "with no roster to check against, the whole-word rule applies");
});

test("game keys and row keys AND together", () => {
  const expected = mechsFor("platform:SNES").filter(m => m.cat === "Exploration & Rewards").map(m => m.id);
  assert.ok(expected.length > 0);
  assert.deepEqual(mechsFor("platform:SNES cat:exploration").map(m => m.id), expected);
});

// ---------------------------------------------------------------- related games on a game page

const kin = (title, infobox, extra = {}) => ({ title, infobox: { plat: ["PC"], at: "2026-09-14", ...infobox }, ...extra });

test("a publisher, an engine, a theme or a feature adds weight but never makes a relative on its own", () => {
  const themes = ["Video games about time travel", "Science fantasy video games"];
  const one = kin("One", { pub: ["Pub Co"], engine: ["Unity"], comp: ["Composer C"], des: ["Designer D"] }, { wpcats: themes });
  const two = kin("Two", { pub: ["Pub Co"], engine: ["Unity"] }, { wpcats: themes });
  const three = kin("Three", { comp: ["Composer C"] });
  const four = kin("Four", { des: ["Designer D"] });
  assert.equal(relatedScore(facetsOf(one), facetsOf(two)).score, 4, "the weak links still count");
  assert.deepEqual(relatedGames(one, [one, two, three, four]).map(r => [r.title, r.score]), [["Three", 2]],
    "Two shares only weak links; Four shares a person but scores 1");
});

test("relatives sort by score, then title, list the strongest kind first, and stop at the limit", () => {
  const home = kin("Home", { series: ["Saga S"], comp: ["Composer C"] });
  const all = [home, kin("Zed", { series: ["Saga S"], comp: ["Composer C"] }), kin("Beta", { comp: ["Composer C"] }), kin("Alpha", { comp: ["Composer C"] })];
  assert.deepEqual(relatedGames(home, all).map(r => `${r.title} ${r.score}`), ["Zed 5", "Alpha 2", "Beta 2"]);
  assert.deepEqual(relatedGames(home, all)[0].shared, [{ k: "series", v: "Saga S" }, { k: "composer", v: "Composer C" }]);
  assert.deepEqual(relatedGames(home, all, 1).map(r => r.title), ["Zed"]);
  assert.deepEqual(relatedGames(null, all), []);
});

test("a game is never its own relative, and kinship is symmetric across the roster", () => {
  const F = new Map(BASE_GAMES.map(g => [g.title, facetsOf(g)]));
  for (const a of BASE_GAMES) {
    assert.ok(!relatedGames(a, BASE_GAMES).some(r => r.title === a.title), a.title);
    for (const b of BASE_GAMES) {
      if (a !== b) assert.equal(relatedScore(F.get(a.title), F.get(b.title)).score, relatedScore(F.get(b.title), F.get(a.title)).score, `${a.title} / ${b.title}`);
    }
  }
  const ff7 = game("Final Fantasy VII (1997)"), ff8 = game("Final Fantasy VIII");
  const ff8InFf7 = relatedGames(ff7, BASE_GAMES).find(r => r.title === ff8.title);
  assert.ok(ff8InFf7, "FF7 lists FF8");
  assert.ok(relatedGames(ff8, BASE_GAMES).some(r => r.title === ff7.title), "FF8 lists FF7");
  assert.deepEqual(ff8InFf7.shared[0], { k: "series", v: "Final Fantasy" });
});

// ---------------------------------------------------------------- the Games tab's default sort

// Each adjacent pair in the expected order is split by one rule: Mid by any change, Zed over Alpha
// by row changes, Alpha over Beta by title, Lone (a games[] entry, no rows) over Custom (never named).
const CHANGE_FIXTURE = [
  { date: "2026-09-14", added: ["M003"], updated: [] },
  { date: "2026-09-13", added: [], updated: [], games: ["Alpha", "Beta", "Zed", "Mid", "Lone"] },
  { date: "2026-09-06", added: [], updated: ["M001"] },
  { date: "2026-08-07", added: ["M001-M002", "g001"], updated: [] },
];
const FIX_MECHS = [{ id: "M001", game: "Zed" }, { id: "M002", game: "Alpha" }, { id: "M003", game: "Mid" }];
const FIX_MINIS = [{ id: "g001", g: "Beta" }];

test("last update sorts by any change, then by row changes, then by title, and an unnamed game sinks", () => {
  const dates = gameChangeDates(CHANGE_FIXTURE, FIX_MECHS, FIX_MINIS);
  const games = ["Custom", "Beta", "Lone", "Alpha", "Zed", "Mid"].map(title => ({ title }));
  assert.deepEqual(sortByLastChange(games, dates).map(g => g.title), ["Mid", "Zed", "Alpha", "Beta", "Lone", "Custom"]);
  assert.deepEqual(dates.get("Alpha"), { any: "2026-09-13", rows: "2026-08-07" }, "a games[] entry counts as an update");
  assert.deepEqual(dates.get("Zed"), { any: "2026-09-13", rows: "2026-09-06" }, "the newest row change, not the first add");
  assert.deepEqual(dates.get("Beta"), { any: "2026-09-13", rows: "2026-08-07" }, "a minigame is a row of its game");
  assert.equal(dates.get("Custom"), undefined);
});

test("the newest date wins whatever order the changelog entries come in", () => {
  const forward = gameChangeDates(CHANGE_FIXTURE, FIX_MECHS, FIX_MINIS);
  assert.deepEqual(gameChangeDates([...CHANGE_FIXTURE].reverse(), FIX_MECHS, FIX_MINIS), forward);
  assert.equal(forward.get("Zed").rows, "2026-09-06");
});

test("on the real roster, every game with a row in the newest entry is listed above every game without one", () => {
  // The newest entry that names a ROSTER game's row: an entry may name only minigame-only titles
  // (2026-09-15 named just Final Fantasy XIV's rows), which the Games tab never lists.
  const roster = new Set(BASE_GAMES.map(g => g.title));
  const titleOf = id => (BASE_MECHS.find(m => m.id === id) || {}).game ?? (MINIGAMES.find(m => m.id === id) || {}).g;
  const rosterRows = c => new Set([...expandIds(c.added), ...expandIds(c.updated)].map(titleOf).filter(t => roster.has(t)));
  const at = CHANGES.findIndex(c => rosterRows(c).size > 0);
  assert.ok(at >= 0, "some entry names a row of a roster game");
  assert.ok(CHANGES.slice(0, at).every(c => !(c.games || []).some(t => roster.has(t))),
    "no newer entry names a roster game itself, or that game would lead instead");
  const newest = CHANGES[at], touched = rosterRows(newest);
  const dates = gameChangeDates(CHANGES, BASE_MECHS, MINIGAMES);
  const order = sortByLastChange([...BASE_GAMES], dates).map(g => g.title);
  const lead = order.filter(t => touched.has(t));
  assert.ok(lead.length > 0, "the newest entry names a row of some roster game");
  assert.deepEqual(order.slice(0, lead.length), lead, "no game without a row in the newest entry sits among them");
  assert.equal(dates.get(order[0]).any, newest.date);
});

test("the page opens on the Games tab, sorted by last update, with What's new above the list", () => {
  const tabs = [...HTML.matchAll(/<button class="tab"[^>]*>/g)].map(m => m[0]);
  assert.match(tabs[0], /data-view="games"/, "Games is the first tab");
  const selected = tabs.filter(t => /aria-selected="true"/.test(t));
  assert.equal(selected.length, 1, "exactly one tab is selected");
  assert.match(selected[0], /data-view="games"/);
  assert.deepEqual([...HTML.matchAll(/<section class="view active[^"]*" id="([^"]+)"/g)].map(m => m[1]), ["view-games"]);
  const sort = HTML.match(/<select id="gameSort"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(sort, "the Games sort exists");
  const chosen = [...sort[1].matchAll(/<option value="([^"]+)"([^>]*)>/g)].filter(m => /\bselected\b/.test(m[2])).map(m => m[1]);
  assert.deepEqual(chosen, ["updated"]);
  const view = HTML.indexOf('id="view-games"'), next = HTML.indexOf("<section", view + 1), wn = HTML.indexOf('id="whatsNew"');
  assert.ok(view > 0 && wn > view && wn < next, "What's new sits inside the Games view");
});

/* The Mechanics and Minigames tabs list rows under their game, through groupRows. */
const GROUP_FIXTURE = [
  { id: "A1", t: "Alpha", d: "2026-09-01" },
  { id: "Z1", t: "Zed", d: "2026-09-14" },
  { id: "A2", t: "Alpha", d: "2026-09-10" },
  { id: "M1", t: "Mid", d: "2026-09-14" },
];
const groupShape = groups => groups.map(g => [g.title, g.rows.map(r => r.id)]);

test("groupRows keeps games in first-appearance order by default, and rows in the order they arrived", () => {
  assert.deepEqual(groupShape(groupRows(GROUP_FIXTURE, r => r.t, "default", r => r.d)),
    [["Alpha", ["A1", "A2"]], ["Zed", ["Z1"]], ["Mid", ["M1"]]]);
});

test("groupRows under newest first leads with the newest row's game, and a tie keeps first-row order", () => {
  const groups = groupRows(GROUP_FIXTURE, r => r.t, "new", r => r.d);
  assert.deepEqual(groupShape(groups), [["Zed", ["Z1"]], ["Mid", ["M1"]], ["Alpha", ["A1", "A2"]]]);
  assert.equal(groups[2].newest, "2026-09-10", "a game's date is its newest row, not its first");
});

test("groupRows under A–Z orders games by title", () => {
  assert.deepEqual(groupRows(GROUP_FIXTURE, r => r.t, "name", r => r.d).map(g => g.title), ["Alpha", "Mid", "Zed"]);
});

test("a game with no dated row has an empty date and sinks under newest first", () => {
  const groups = groupRows([{ id: "U1", t: "Undated" }, ...GROUP_FIXTURE], r => r.t, "new", r => r.d);
  assert.equal(groups.at(-1).title, "Undated");
  assert.equal(groups.at(-1).newest, "");
  assert.ok(groupRows(GROUP_FIXTURE, r => r.t, "new").every(g => g.newest === ""), "no dateOf, no dates");
});

test("grouping the real rows loses, duplicates and reorders nothing, and files each row under its own game", () => {
  for (const [rows, titleOf, what] of [[BASE_MECHS, m => m.game, "mechanics"], [MINIGAMES, m => m.g, "minigames"]]) {
    const groups = groupRows(rows, titleOf, "default");
    assert.equal(groups.length, new Set(rows.map(titleOf)).size, `one group per game (${what})`);
    assert.equal(groups.reduce((n, g) => n + g.rows.length, 0), rows.length, `every ${what} row is in exactly one group`);
    for (const g of groups) assert.deepEqual(g.rows, rows.filter(r => titleOf(r) === g.title), `${g.title}'s ${what}, in array order`);
  }
  const scattered = groupRows(BASE_MECHS, m => m.game, "default").filter(g => {
    const at = g.rows.map(r => BASE_MECHS.indexOf(r));
    return at.at(-1) - at[0] + 1 > at.length;
  });
  assert.ok(scattered.length > 0, "some game's mechanics are scattered through the array, so the grouping is exercised");
});

test("the Mechanics and Minigames tabs sort newest changes first, and Minigames can expand every game", () => {
  for (const id of ["mSort", "mgSort"]) {
    const sel = HTML.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`));
    assert.ok(sel, `#${id} exists`);
    const opts = [...sel[1].matchAll(/<option value="([^"]+)"([^>]*)>/g)];
    assert.equal(opts[0][1], "new", `#${id} lists newest first at the top`);
    assert.deepEqual(opts.filter(m => /\bselected\b/.test(m[2])).map(m => m[1]), ["new"], `#${id} defaults to newest first`);
  }
  const view = HTML.indexOf('id="view-minigames"'), next = HTML.indexOf("<section", view + 1), btn = HTML.indexOf('id="mgExpand"');
  assert.ok(view > 0 && btn > view && btn < next, "the Minigames tab has its own Expand all");
});

/* The Browse panel shows BROWSE_CAP values per kind, with the active one always among them. */
const BROWSE_PAIRS = Array.from({ length: 12 }, (_, i) => [`v${i + 1}`, 12 - i]);
const valuesOf = pairs => pairs.map(p => p[0]);

test("browseSlice shows the first values in order up to the cap and counts the rest", () => {
  const { shown, hidden } = browseSlice(BROWSE_PAIRS, 10, () => false);
  assert.deepEqual(valuesOf(shown), valuesOf(BROWSE_PAIRS.slice(0, 10)));
  assert.equal(hidden, 2);
  assert.equal(browseSlice(BROWSE_PAIRS, 10).hidden, 2, "no isOn means nothing is active");
});

test("a value the list is filtered on stays shown past the cap, in its own position", () => {
  const past = browseSlice(BROWSE_PAIRS, 10, v => v === "v12");
  assert.deepEqual(valuesOf(past.shown), [...valuesOf(BROWSE_PAIRS.slice(0, 10)), "v12"]);
  assert.equal(past.hidden, 1);
  const inside = browseSlice(BROWSE_PAIRS, 10, v => v === "v3");
  assert.equal(inside.shown.length, 10, "an active value inside the cap adds nothing");
  assert.equal(inside.hidden, 2);
});

test("a group at or under the cap, or empty, comes back whole", () => {
  assert.deepEqual(browseSlice(BROWSE_PAIRS.slice(0, 9), 10, () => false), { shown: BROWSE_PAIRS.slice(0, 9), hidden: 0 });
  assert.equal(browseSlice(BROWSE_PAIRS.slice(0, 10), 10, () => false).hidden, 0);
  assert.deepEqual(browseSlice([], 10, () => false), { shown: [], hidden: 0 });
});

test("the Browse cap is a whole number of at least ten", () => {
  assert.ok(Number.isInteger(BROWSE_CAP) && BROWSE_CAP >= 10, `BROWSE_CAP is ${BROWSE_CAP}`);
});

// ---------------------------------------------------------------- the words in a search box

const { searchTerms, textMatches, byYearNewest } =
  new Function(extractData(extractScript(HTML)) + "; return {searchTerms, textMatches, byYearNewest};")();
const finds = (q, text) => textMatches(text, searchTerms(q));

test("every word has to be there, in any order; quotes keep a phrase together", () => {
  const row = "Upgrade the shop, and it sells a better WEAPON";
  assert.equal(finds("weapon upgrade", row), true);
  assert.equal(finds("upgrade weapon", row), true);
  assert.equal(finds("weapon armour", row), false);
  assert.equal(finds('"better weapon"', row), true);
  assert.equal(finds('"weapon upgrade"', row), false);
  assert.equal(finds('shop "better weapon"', row), true);
  for (const nothing of ["", "   ", '"', '""', null, undefined]) assert.equal(finds(nothing, row), true, String(nothing));
});

test("a phone's curly quotes and a missing accent find the same rows as the plain spelling", () => {
  assert.equal(finds("dragon\u2019s", "the Dragon's Neck"), true);
  assert.equal(finds("dragon's", "the Dragon\u2019s Neck"), true);
  assert.equal(finds("\u201cneck coliseum\u201d", "Dragon's Neck Coliseum"), true);
  assert.equal(finds("pokemon", "Pok\u00e9mon"), true);
  assert.equal(finds("pok\u00e9mon", "Pokemon"), true);
  assert.deepEqual(parseGameQuery("theme:\u201ctime travel\u201d x"), parseGameQuery('theme:"time travel" x'));
});

test("a game with no known year sorts last and never upsets the others", () => {
  const years = ["2010", "—", "2020", "c. 1998", "", null, 1997].map(year => ({ year }));
  assert.deepEqual([...years].sort(byYearNewest).map(g => g.year).slice(0, 3), ["2020", "2010", 1997]);
  assert.deepEqual([...years].reverse().sort(byYearNewest).map(g => g.year).slice(0, 3), ["2020", "2010", 1997]);
});
