/**
 * Offline tests for shared.mjs, and for the scripts that lean on it: options read strictly, the page
 * written whole or not at all, a harvest that never erases an edit saved while it ran, and a network
 * that stalls or drops.
 *
 *   node --test scripts/shared.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, lstatSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Refusal, checkOptions, patientFetch, updateFile, writeFileAtomic, writeUnchanged } from "./shared.mjs";
import { setOwnedFields, evalCodex } from "./game_rows.mjs";
import { applyCatalogue, readCatalogue } from "./fetch_catalogue.mjs";
import { miniCodex } from "./fixtures/mini_codex.mjs";
import { catalogueCodex } from "./fixtures/wikidata.mjs";

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const run = (script, args, opts = {}) => spawnSync(process.execPath, [...(opts.node ?? []), join(opts.dir ?? SCRIPTS, script), ...args], { encoding: "utf8", timeout: 30000 });
function scratch(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "codex-shared-")));
  t.after(() => { chmodSync(dir, 0o755); rmSync(dir, { recursive: true, force: true }); });
  return dir;
}

test("an option the script does not know is refused, and so is a value joined with =", () => {
  const known = { switches: ["--write"], valued: ["--only"], positionals: 1 };
  assert.doesNotThrow(() => checkOptions(["digest.md", "--write", "--only", "Wild ARMs"], known));
  for (const [argv, why] of [
    [["--only=Wild ARMs"], /two words: --only "Wild ARMs"/], [["--wirte"], /unknown option --wirte/], [["--write=yes"], /unknown option --write=yes/],
    [["--only"], /--only needs a value/], [["--only", "--write"], /--only needs a value/], [["a.md", "b.md"], /unexpected argument "b\.md"/],
  ]) assert.throws(() => checkOptions(argv, known), e => e instanceof Refusal && why.test(e.message), argv.join(" "));
});

test("every script that takes options refuses a misspelt one before doing anything", () => {
  for (const script of ["fetch_covers.mjs", "fetch_infobox.mjs", "fetch_catalogue.mjs", "game_rows.mjs", "splice_game.mjs", "splice_rows.mjs", "verb_tags.mjs", "check_changes.mjs"]) {
    const r = run(script, ["--only=X", "--force"]);
    assert.notEqual(r.status, 0, script);
    assert.match(r.stderr, /refused: /, script);
  }
});

test("a script reached through a symlink still runs", t => {
  const dir = scratch(t), link = join(dir, "link");
  symlinkSync(SCRIPTS, link);
  for (const script of ["verb_tags.mjs", "digest_lint.mjs", "validate_codex.mjs"]) {
    const direct = run(script, []), linked = run(script, [], { dir: link });
    assert.ok(direct.stdout.length > 0, script);
    assert.equal(linked.stdout, direct.stdout, script);
  }
});

test("a write that fails leaves the file as it was, and a good one leaves nothing beside it", t => {
  const dir = scratch(t), file = join(dir, "page.html"), link = join(dir, "link.html");
  writeFileSync(file, "old"); symlinkSync(file, link);
  writeFileAtomic(link, "new");
  assert.equal(readFileSync(file, "utf8"), "new");
  assert.equal(lstatSync(link).isSymbolicLink(), true, "the link stays a link");
  assert.deepEqual(readdirSync(dir).sort(), ["link.html", "page.html"]);
  chmodSync(dir, 0o555);
  assert.throws(() => writeFileAtomic(file, "half"));
  assert.equal(readFileSync(file, "utf8"), "new");
});

test("an update starts from the file as it is now, and a refusal writes nothing", t => {
  const file = join(scratch(t), "f");
  writeFileSync(file, "a");
  const before = readFileSync(file, "utf8");
  writeFileSync(file, "a+someone else");
  assert.equal(updateFile(file, now => now + "+mine"), "a+someone else+mine");
  assert.throws(() => writeUnchanged(file, before, "a+mine"), /changed while this ran/);
  assert.throws(() => updateFile(file, () => { throw new Refusal("no"); }), Refusal);
  assert.equal(readFileSync(file, "utf8"), "a+someone else+mine");
});

test("an infobox harvest keeps an edit another session saved while it ran", t => {
  const dir = scratch(t), page = join(dir, "page.html"), stub = join(dir, "stub.mjs");
  const withLookup = miniCodex().replace("const PILLARS", "function facetLookup(kind, raw){ return {canon:raw, via:raw}; }\nconst PILLARS");
  writeFileSync(page, setOwnedFields(withLookup, "Lantern Vale", { wp: "Lantern Vale" }));
  writeFileSync(stub, `
import { readFileSync, writeFileSync } from "node:fs";
import { LANTERN_VALE, meta } from ${JSON.stringify(pathToFileURL(join(SCRIPTS, "fixtures/infobox.mjs")).href)};
globalThis.fetch = async url => {
  const page = ${JSON.stringify(page)}, now = readFileSync(page, "utf8");
  writeFileSync(page, now.replace('name:"First"', 'name:"Edited meanwhile"'));
  const body = String(url).includes("action=parse") ? { parse: { title: "Lantern Vale", text: LANTERN_VALE } } : meta();
  return { ok: true, status: 200, headers: new Headers(), json: async () => body, text: async () => JSON.stringify(body) };
};`);
  const r = run("fetch_infobox.mjs", ["--codex", page, "--only", "Lantern Vale", "--write", "--today", "2026-09-19"], { node: ["--import", pathToFileURL(stub).href] });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const html = readFileSync(page, "utf8");
  assert.match(html, /Edited meanwhile/);
  assert.equal(evalCodex(html).BASE_GAMES.find(g => g.title === "Lantern Vale").wd, "Q4242");
});

test("a catalogue harvest keeps other edits, and refuses when the catalogue itself moved", () => {
  const row = { wd: "Q1", t: "A", y: 1999, plat: ["PlayStation 2"], genre: ["role-playing video game"], wp: "A" }, meta = { source: "wikidata", genre: "Q744038", at: "2026-09-21" };
  const read = catalogueCodex(), before = readCatalogue(read).CATALOGUE;
  const edited = read.replace("<!doctype html>", "<!doctype html><!-- edited meanwhile -->");
  const out = applyCatalogue(edited, before, [row], meta);
  assert.match(out, /edited meanwhile/);
  assert.deepEqual(readCatalogue(out).CATALOGUE.map(r => r.wd), ["Q1"]);
  assert.throws(() => applyCatalogue(out, before, [row], meta), /catalogue changed while this ran/);
});

test("a dropped connection is tried again, a dead one is named, and every call has a time limit", async () => {
  const waits = [], signals = [], sleepImpl = async ms => { waits.push(ms); }, ok = { ok: true, status: 200, text: async () => "text" };
  let n = 0;
  const flaky = async (_, init) => { signals.push(init.signal); if (++n === 1) throw new TypeError("fetch failed", { cause: new Error("ECONNRESET") }); return ok; };
  assert.deepEqual(await patientFetch("https://x/", { fetchImpl: flaky, sleepImpl }), { res: ok, body: "text" });
  assert.deepEqual(waits, [2000]);
  assert.ok(signals.every(s => s instanceof AbortSignal) && signals.length === 2);
  await assert.rejects(patientFetch("https://x/", { what: "the page", delays: [1, 1], sleepImpl, fetchImpl: async () => { throw new TypeError("fetch failed", { cause: new Error("ECONNRESET") }); } }),
    e => e instanceof Refusal && /fetch failed: ECONNRESET — no answer for the page after 3 attempts/.test(e.message));
  const stalled = (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  const keepAlive = setTimeout(() => {}, 5000);
  await assert.rejects(patientFetch("https://x/", { timeoutMs: 20, delays: [], fetchImpl: stalled }), Refusal);
  clearTimeout(keepAlive);
  assert.equal((await patientFetch("https://x/", { delays: [1], sleepImpl, fetchImpl: async () => ({ status: 503 }) })).res.status, 503, "the last answer is the caller's to judge");
});

test("a body that breaks off is fetched again, a slow one is waited for, and a refusal is not retried", async () => {
  const sleepImpl = async () => {}, good = { ok: true, status: 200, text: async () => "whole" };
  let n = 0;
  const cut = async () => ++n === 1 ? { ok: true, status: 200, text: async () => { throw new TypeError("terminated"); } } : good;
  assert.equal((await patientFetch("https://x/", { fetchImpl: cut, sleepImpl })).body, "whole");
  const slow = async (_, { signal }) => ({ ok: true, status: 200, text: () => new Promise((resolve, reject) => { setTimeout(() => resolve("slow"), 60); signal.addEventListener("abort", () => reject(signal.reason)); }) });
  assert.equal((await patientFetch("https://x/", { fetchImpl: slow, timeoutMs: 20, delays: [] })).body, "slow", "the short limit is for the answer to begin, not to end");
  await assert.rejects(patientFetch("https://x/", { fetchImpl: slow, bodyTimeoutMs: 20, delays: [] }), /the time limit passed/);
  n = 0;
  await assert.rejects(patientFetch("https://x/", { sleepImpl, fetchImpl: async () => { n++; return good; }, read: () => { throw new Refusal("too big"); } }), /too big/);
  assert.equal(n, 1);
});
