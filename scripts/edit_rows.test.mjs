/**
 * Offline tests for edit_rows.mjs, on a miniature codex and on every row of the real one.
 *
 *   node --test scripts/edit_rows.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyEdits, literalSpans, logUpdated, proveOnly } from "./edit_rows.mjs";
import { diffChanges } from "./check_changes.mjs";
import { extractScript, extractData } from "./validate_codex.mjs";
import { Refusal } from "./shared.mjs";

const EXPAND = `function expandIds(list){ const out=[]; (list||[]).forEach(e=>{ const r=String(e).match(/^([Mg])(\\d+)-[Mg](\\d+)$/); if(r){ for(let i=+r[2];i<=+r[3];i++) out.push(r[1]+String(i).padStart(r[2].length,"0")); } else out.push(String(e)); }); return out; }`;
const page = (changes = `{date:"2026-09-05", title:"Pilot", added:["M001-M002","g001"], updated:[]},`) => `<!doctype html><html><body><script>
const CATS = {"Combat":"#a00"};
const BASE_MECHS = [
{id:"M001",game:"G",name:"First",cat:"Combat",
how:"Pay 5 \\"gold\\", then {wait} [here], at how:\\u201cfive\\u201d. $& stays.",
loop:"a → b",rating:0,want:"",notes:"five and five",refs:[{u:"https://x/a?b=1,2",t:"five"}]},
{id:"M002",game:"G",name:"Second",cat:"Combat",how:"h",loop:"l",rating:0,want:""}
];
const BASE_GAMES = [];
const MINIGAMES = [
{id:"g001",g:"G",n:"Arena",p:"p",r:"r",rt:[
{at:"10 wins",get:"Ring"},
{at:"20 wins",get:"Crown"}],l:"l"}
];
const CHANGES = [
${changes}
];
${EXPAND}
/* ============================= STATE ============================= */
</script></body></html>`;
const rowsOf = html => { const d = new Function(extractData(extractScript(html)) + "; return [...BASE_MECHS, ...MINIGAMES];")(); return Object.fromEntries(d.map(r => [r.id, r])); };
const changesOf = html => new Function(extractData(extractScript(html)) + "; return CHANGES;")();
const why = edits => { try { applyEdits(page(), edits); } catch (e) { assert.ok(e instanceof Refusal, e.stack); return e.message; } return ""; };

test("a span is replaced where it stands, through quotes, brackets and replacement patterns", () => {
  const { html, ids } = applyEdits(page(), [
    { id: "M001", field: "how", find: 'Pay 5 "gold"', replace: 'Pay "$&" -> 6' }, { id: "M001", field: "how", find: "$& stays", replace: "gone" },
    { id: "g001", field: "rt[1].get", find: "Crown", replace: "Tiara" }]);
  const rows = rowsOf(html), was = rowsOf(page());
  assert.equal(rows.M001.how, 'Pay "$&" → 6, then {wait} [here], at how:“five”. gone.');
  assert.deepEqual(rows.g001.rt, [{ at: "10 wins", get: "Ring" }, { at: "20 wins", get: "Tiara" }]);
  assert.deepEqual({ ...rows.M001, how: 0 }, { ...was.M001, how: 0 });
  assert.deepEqual([rows.M002, ids], [was.M002, ["M001", "g001"]]);
});

test("two fields of one row can change length together", () => {
  const { html } = applyEdits(page(), [{ id: "M001", field: "name", find: "First", replace: "A much longer name than before" }, { id: "M001", field: "loop", find: "a", replace: "ab" }, { id: "M001", field: "how", find: "Pay", replace: "" }]);
  const row = rowsOf(html).M001;
  assert.deepEqual([row.name, row.loop, row.how.slice(0, 9)], ["A much longer name than before", "ab → b", ' 5 "gold"']);
});

test("anything that changed beyond the named fields is refused", () => {
  const rows = () => ({ BASE_MECHS: [{ id: "M001", how: "h", refs: [{ t: "x" }] }, { id: "M002", how: "h" }], MINIGAMES: [{ id: "g001", rt: [{ at: "1", get: "Ring" }] }] });
  const asked = new Map([["M001", new Map([["how", "H"]])], ["g001", new Map([["rt[0].get", "Crown"]])]]);
  const good = rows(); good.BASE_MECHS[0].how = "H"; good.MINIGAMES[0].rt[0].get = "Crown";
  assert.doesNotThrow(() => proveOnly(rows(), good, asked));
  for (const spoil of [d => { d.BASE_MECHS[1].how = "H"; }, d => { d.BASE_MECHS[0].refs = []; }, d => { d.BASE_MECHS.pop(); }, d => { d.BASE_MECHS.push({ id: "M003" }); }, d => { d.MINIGAMES[0].rt[0].at = "2"; }]) {
    const bad = structuredClone(good); spoil(bad);
    assert.throws(() => proveOnly(rows(), bad, asked), /did not come out as asked/, String(spoil));
  }
});

test("an edit that does not fit is refused by name, and all of them are named at once", () => {
  assert.match(why([{ id: "M001", field: "notes", find: "five", replace: "six" }]), /occurs 2 times in the field, not once/);
  assert.match(why([{ id: "M001", field: "loop", find: "zzz", replace: "six" }]), /occurs 0 times/);
  assert.match(why([{ id: "M009", field: "how", find: "a", replace: "b" }]), /no such row/);
  assert.match(why([{ id: "M001", field: "id", find: "M001", replace: "M003" }]), /not a text field/);
  assert.match(why([{ id: "M002", field: "notes", find: "a", replace: "b" }]), /no such field/);
  assert.match(why([{ id: "g001", field: "rt[7].get", find: "a", replace: "b" }]), /no such field/);
  assert.match(why([{ id: "M002", field: "how", find: "h", replace: "" }]), /leave the field empty/);
  assert.match(why([{ id: "M002", field: "how", find: "h", replace: "h" }]), /changes nothing/);
  assert.match(why([{ id: "M009", field: "how", find: "a", replace: "b" }, { id: "M001", field: "loop", find: "zzz", replace: "x" }]), /2 problem\(s\)[\s\S]*M009[\s\S]*M001/);
  assert.match(why([]), /holds no list of edits/);
});

test("the edit is logged in a new entry, or widens today's, and the changelog gate agrees", () => {
  const edit = (html, id) => applyEdits(html, [{ id, field: "how", find: "h", replace: "H" }].map(e => id === "M001" ? { ...e, find: "Pay" } : e)).html;
  const first = logUpdated(edit(page(), "M002"), { date: "2026-09-08", title: "Fixes", note: "why", ids: ["M002"] });
  assert.deepEqual(changesOf(first)[0], { date: "2026-09-08", title: "Fixes", note: "why", added: [], updated: ["M002"] });
  assert.deepEqual(diffChanges(page(), first).problems, []);
  const second = logUpdated(edit(first, "M001"), { date: "2026-09-08", ids: ["M001"] });
  assert.deepEqual(changesOf(second).map(c => c.updated), [["M001-M002"], []]);
  assert.throws(() => logUpdated(second, { date: "2026-09-08", ids: ["M001"] }), /already names M001/);
  assert.deepEqual(changesOf(logUpdated(second, { date: "2026-09-08", ids: ["M001"], unpublished: true }))[0].updated, ["M001-M002"]);
  assert.throws(() => logUpdated(page(), { date: "2026-09-08", ids: ["M001"] }), /--title is needed/);
  assert.throws(() => logUpdated(page(), { date: "2026-09-01", title: "t", ids: ["M001"] }), /dated 2026-09-05, after 2026-09-01/);
});

test("every row on the real page can be read, and each text field is found where it is", () => {
  const html = readFileSync(new URL("../JRPG_Design_Codex.html", import.meta.url), "utf8"), rows = Object.values(rowsOf(html));
  assert.ok(rows.length > 400);
  for (const row of rows) {
    const src = html.slice(html.indexOf(`\n{id:"${row.id}",`) + 1), { spans } = literalSpans(src);
    const lit = path => new Function("return " + src.slice(...spans.get(path)))();
    for (const k of Object.keys(row)) {
      if (typeof row[k] !== "string") continue;
      if (k === "game" && !spans.has(k)) continue; // two games are written as a shared constant (game:FF)
      assert.equal(lit(k), row[k], `${row.id}.${k}`);
    }
    (row.rt ?? []).forEach((c, i) => assert.deepEqual([lit(`rt[${i}].at`), lit(`rt[${i}].get`)], [c.at, c.get], `${row.id}.rt[${i}]`));
  }
});
