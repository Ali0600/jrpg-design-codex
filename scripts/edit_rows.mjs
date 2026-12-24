#!/usr/bin/env node
/**
 * Rewrites spans of EXISTING mechanic and minigame rows, and logs them in CHANGES.
 *
 *   node scripts/edit_rows.mjs edits.json --title "What changed" [--note "…"]            dry run (default)
 *   node scripts/edit_rows.mjs edits.json --title "What changed" [--note "…"] --write    do it
 *
 * edits.json is a list of {id, field, find, replace}. `field` is a text field of the row, or a cell of its
 * reward table such as `rt[3].get`. `find` must occur exactly once in that field as the page reads it, so an
 * edit prepared against an older wording is refused rather than misplaced. Extra keys (a `why`) are ignored.
 *
 * The page is evaluated before and after, and nothing but the named fields may differ. Rows are edited, never
 * renamed or renumbered: `id` is the key to the owner's saved ratings and is refused.
 *
 * Today's entry in CHANGES is widened when there is one, else a new entry is written. A row that entry already
 * names is refused, because the owner may have marked today as seen since it was published; `--unpublished`
 * says the entry has not reached main yet. A quote in docs/verbs.md or docs/lineages.md that an edit removes
 * is the validator's to report, by line: run it afterwards.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractScript, extractData } from "./validate_codex.mjs";
import { mergeIds, ranges } from "./splice_rows.mjs";
import { localToday } from "./dates.mjs";
import { Refusal, refuse, isMain, checkOptions, writeUnchanged } from "./shared.mjs";

const CODEX = join(dirname(fileURLToPath(import.meta.url)), "..", "JRPG_Design_Codex.html");
const FIELD = /^(?:(name|cat|how|loop|notes|n|p|r|l)|rt\[(\d+)\]\.(at|get))$/;

function read(html) {
  return new Function(extractData(extractScript(html)) + "; return {BASE_MECHS, MINIGAMES, CHANGES, expandIds};")();
}

/** Every string literal in a row's source, by its path from the row: {"how": [from, to], "rt[0].get": …}. */
export function literalSpans(src) {
  const spans = new Map();
  let i = 0;
  const fail = what => refuse(`could not read the row's source at character ${i}: expected ${what}, found ${JSON.stringify(src.slice(i, i + 20))}`);
  const space = () => { while (/\s/.test(src[i] ?? "")) i++; };
  const string = () => {
    const quote = src[i], from = i++;
    while (i < src.length && src[i] !== quote) i += src[i] === "\\" ? 2 : 1;
    if (src[i] !== quote) fail("the end of a string");
    return [from, ++i];
  };
  const value = path => {
    space();
    if (src[i] === '"' || src[i] === "'") { spans.set(path, string()); return; }
    if (src[i] === "[") {
      i++;
      for (let n = 0; ; n++) { space(); if (src[i] === "]") { i++; return; } value(`${path}[${n}]`); space(); if (src[i] === ",") i++; else if (src[i] !== "]") fail("`,` or `]`"); }
    }
    if (src[i] === "{") {
      i++;
      for (;;) {
        space();
        if (src[i] === "}") { i++; return; }
        const key = src.slice(i).match(/^(?:([A-Za-z_$][\w$]*)|"([^"\\]*)")\s*:/);
        if (!key) fail("a key");
        i += key[0].length;
        value(path ? `${path}.${key[1] ?? key[2]}` : key[1] ?? key[2]);
        space();
        if (src[i] === ",") i++; else if (src[i] !== "}") fail("`,` or `}`");
      }
    }
    const word = src.slice(i).match(/^[\w.$+-]+/);
    if (!word) fail("a value");
    i += word[0].length;
  };
  value("");
  return { spans, end: i };
}

const arrow = s => s.replace(/->/g, "→");

/** The page with every edit applied. Refuses, naming each problem, before changing anything. */
export function applyEdits(html, edits) {
  if (!Array.isArray(edits) || !edits.length) refuse("the edits file holds no list of edits");
  const before = read(html), rows = new Map([...before.BASE_MECHS, ...before.MINIGAMES].map(r => [r.id, r]));
  const problems = [], byRow = new Map();
  edits.forEach((e, n) => {
    const label = `edit ${n + 1} (${e && e.id} ${e && e.field})`;
    const field = FIELD.exec(String(e && e.field)), row = rows.get(e && e.id);
    if (!row) return problems.push(`${label}: no such row`);
    if (!field) return problems.push(`${label}: not a text field this script edits`);
    if (typeof e.find !== "string" || !e.find || typeof e.replace !== "string") return problems.push(`${label}: needs \`find\` and \`replace\` as text`);
    const fields = byRow.get(e.id) ?? byRow.set(e.id, new Map()).get(e.id);
    const text = fields.get(e.field) ?? (field[1] ? row[field[1]] : row.rt?.[field[2]]?.[field[3]]);
    if (typeof text !== "string") return problems.push(`${label}: the row has no such field`);
    const times = text.split(e.find).length - 1;
    if (times !== 1) return problems.push(`${label}: ${JSON.stringify(e.find.slice(0, 60))} occurs ${times} times in the field, not once`);
    const next = text.replace(e.find, () => arrow(e.replace));
    if (next === text) return problems.push(`${label}: changes nothing`);
    if (!next.trim() && e.field !== "notes") return problems.push(`${label}: would leave the field empty`);
    fields.set(e.field, next);
  });
  if (problems.length) refuse(`${problems.length} problem(s); nothing written:\n  - ${problems.join("\n  - ")}`);

  let out = html;
  for (const [id, fields] of byRow) {
    const open = `\n{id:"${id}",`, at = out.indexOf(open);
    if (at < 0 || out.indexOf(open, at + 1) >= 0) refuse(`could not find exactly one row opening ${JSON.stringify(open.trim())}`);
    const src = out.slice(at + 1), { spans } = literalSpans(src);
    // Last span first, so an earlier one keeps its place.
    let text = src;
    for (const [field, next] of [...fields].sort((a, b) => spans.get(b[0])[0] - spans.get(a[0])[0])) {
      const [from, to] = spans.get(field);
      text = text.slice(0, from) + JSON.stringify(next) + text.slice(to);
    }
    out = out.slice(0, at + 1) + text;
  }

  proveOnly(before, read(out), byRow);
  return { html: out, ids: [...byRow.keys()] };
}

/** The rewritten page, evaluated, may differ from the old one in the named fields and nowhere else. */
export function proveOnly(before, after, byRow) {
  for (const key of ["BASE_MECHS", "MINIGAMES"]) {
    const want = structuredClone(before[key]);
    for (const row of want) for (const [field, next] of byRow.get(row.id) ?? []) {
      const f = FIELD.exec(field);
      if (f[1]) row[f[1]] = next; else row.rt[f[2]][f[3]] = next;
    }
    const n = Math.max(want.length, after[key].length);
    for (let i = 0; i < n; i++) {
      if (JSON.stringify(want[i]) !== JSON.stringify(after[key][i])) refuse(`${(want[i] ?? after[key][i]).id} did not come out as asked — nothing written`);
    }
  }
}

/** Names the ids in today's CHANGES entry, or in a new one on top. */
export function logUpdated(html, { date, title = "", note = "", ids, unpublished = false }) {
  const { CHANGES, expandIds } = read(html), anchor = "const CHANGES = [", at = html.indexOf(anchor) + anchor.length;
  if (at < anchor.length || html.indexOf(anchor, at) >= 0) refuse("could not find exactly one `const CHANGES = [`");
  const list = l => ranges(l).map(s => JSON.stringify(s)).join(",");
  const top = CHANGES[0];
  if (top && top.date > date) refuse(`the newest changelog entry is dated ${top.date}, after ${date}`);
  if (top && top.date === date) {
    const named = new Set([...expandIds(top.updated), ...expandIds(top.added)]), again = ids.filter(id => named.has(id));
    if (again.length && !unpublished) refuse(`today's entry already names ${again.join(", ")} — log a second edit tomorrow, or pass --unpublished if that entry is not on main yet`);
    const m = html.slice(at).match(/^\s*\{date:"[^"]*",[\s\S]*?updated:\[([^\]]*)\]/);
    if (!m) refuse("could not read today's entry's `updated` list");
    const fresh = ids.filter(id => !expandIds(top.added).includes(id));
    return html.slice(0, at) + html.slice(at).replace(m[0], () => m[0].replace(/updated:\[[^\]]*\]$/, () => `updated:[${list(mergeIds(m[1], fresh))}]`));
  }
  if (!title.trim()) refuse("--title is needed: there is no changelog entry for today yet");
  return html.slice(0, at) + `\n  {date:${JSON.stringify(date)}, title:${JSON.stringify(title)},\n`
    + (note ? `   note:${JSON.stringify(note)},\n` : "") + `   added:[], updated:[${list(ids)}]},` + html.slice(at);
}

function main(argv) {
  checkOptions(argv, { switches: ["--write", "--unpublished"], valued: ["--title", "--note", "--today", "--codex"], positionals: 1 });
  const arg = (flag, dflt) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : dflt);
  const file = argv.find((a, i) => !a.startsWith("--") && !["--title", "--note", "--today", "--codex"].includes(argv[i - 1]));
  if (!file) { console.error('usage: node scripts/edit_rows.mjs <edits.json> --title "…" [--note "…"] [--write] [--unpublished] [--today YYYY-MM-DD]'); process.exit(2); }
  const date = arg("--today", localToday()), path = resolve(arg("--codex", CODEX));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) refuse(`--today ${JSON.stringify(date)} is not YYYY-MM-DD`);
  let edits;
  try { edits = JSON.parse(readFileSync(resolve(file), "utf8")); } catch (e) { refuse(`${file}: ${e.message}`); }
  const html = readFileSync(path, "utf8");
  const { html: edited, ids } = applyEdits(html, edits);
  const next = logUpdated(edited, { date, title: arg("--title", ""), note: arg("--note", ""), ids, unpublished: argv.includes("--unpublished") });
  for (const e of edits) console.log(`${e.id} ${e.field}\n  - ${e.find}\n  + ${arrow(e.replace)}`);
  console.log(`\n${edits.length} edit(s) on ${ids.length} row(s): ${ranges(ids).join(", ")} · logged under ${date}`);
  if (!argv.includes("--write")) { console.log("dry run: nothing written. Re-run with --write to apply."); return; }
  writeUnchanged(path, html, next);
  console.log("written. Now run: node scripts/validate_codex.mjs — it names any ledger quote an edit removed");
}

if (isMain(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    console.error(`refused: ${e.message}`);
    process.exit(1);
  }
}
