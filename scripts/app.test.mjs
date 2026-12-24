/**
 * The codex in a real browser: what the offline suite cannot reach, because the page's rendering and
 * saving code needs a DOM and a localStorage. Most of these guard the owner's own work (decisions,
 * notes, queued games), which exists only in their browser.
 *
 *   node --test scripts/app.test.mjs
 */
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, openBrowser } from "./browser.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML = readFileSync(join(ROOT, "JRPG_Design_Codex.html"), "utf8");
const KEY = "jrpg_codex_v1";
const chrome = findChrome();
const skip = !chrome && !process.env.CI ? "no Chrome on this machine (set CHROME_BIN)" : false;
let browser;

/** One browser with nothing saved but `saved`, and its first page loaded. */
async function open(t, { saved, hash } = {}) {
  const s = await browser.session();
  const page = await s.page();
  // Any error the page throws fails the test, whatever it was checking.
  t.after(async () => { await s.close(); assert.deepEqual(page.errors, []); });
  await page.load();
  if (saved !== undefined) await page.eval(`localStorage.setItem("${KEY}", ${JSON.stringify(typeof saved === "string" ? saved : JSON.stringify(saved))})`);
  if (saved !== undefined || hash) { page.errors.length = 0; await page.load(hash); }
  return { page, session: s };
}
const stored = page => page.eval(`JSON.parse(localStorage.getItem("${KEY}") || "null")`);
const tab = (page, name) => page.click(`.tab[data-view="${name}"]`);
const visible = (page, sel) => page.eval(`(()=>{ const e=document.querySelector(${JSON.stringify(sel)}); return !!e && e.getClientRects().length>0 && e.textContent.trim().length>0; })()`);
/** Opens one mechanic's card on the Mechanics tab, the way a changelog chip does. */
const openCard = (page, id) => page.eval(`gotoCard("${id}")`);
const card = id => `#cards .card[data-id="${id}"]`;
const importFile = (page, text) => page.eval(`(()=>{ const d=new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}],"b.json",{type:"application/json"}));
  const i=document.querySelector("#importFile"); i.files=d.files; i.dispatchEvent(new Event("change")); return new Promise(r=>setTimeout(r,150)); })()`);

// Each test has a browser context of its own, so they run side by side.
describe("the codex in Chrome", { skip, concurrency: 4 }, () => {
  before(async () => {
    assert.ok(chrome, "CI must have a Chrome: this suite never skips there");
    browser = await openBrowser({ chrome, root: ROOT, html: HTML });
  });
  after(async () => { await browser?.close(); });

  test("the page boots clean and lists every game", async t => {
    const { page } = await open(t);
    assert.deepEqual(page.errors, []);
    assert.equal(await page.eval(`document.querySelectorAll("#gameCards .card").length === BASE_GAMES.length && BASE_GAMES.length > 0`), true);
  });

  test("a decision is saved and still there after a reload", async t => {
    const { page } = await open(t);
    await openCard(page, "M002");
    await page.click(`${card("M002")} .wbtn[data-w="Yes"]`);
    await page.load();
    assert.equal(await page.eval(`allMechs().find(m=>m.id==="M002").want`), "Yes");
  });

  test("a file that is not a backup changes nothing", async t => {
    const { page } = await open(t, { saved: { overrides: { M002: { want: "Yes", notes: "precious" } } } });
    for (const text of ["not json", "[]", "null", JSON.stringify({ store: 5 }), JSON.stringify({ store: [] }), JSON.stringify({ other: {} })]) {
      page.dialogs.length = 0;
      await importFile(page, text);
      assert.match(page.dialogs[0] ?? "", /doesn't look like a codex backup/, text);
      assert.equal((await stored(page)).overrides.M002.notes, "precious", text);
    }
  });

  test("a backup with broken entries keeps the good ones, and the page still opens", async t => {
    const { page } = await open(t);
    await importFile(page, JSON.stringify({ store: { customMechs: [null, { id: "C7", game: "Grandia", name: "Kept" }], customGames: [3], overrides: { M001: null, M002: { want: "Yes" } }, myGame: 4, seen: 9 } }));
    await page.load();
    assert.deepEqual(page.errors, []);
    assert.deepEqual(await page.eval(`[store.customMechs.map(m=>m.name), store.customGames, store.overrides]`), [["Kept"], [], { M002: { want: "Yes" } }]);
  });

  test("importing over saved work asks first, and a no keeps it", async t => {
    const { page } = await open(t, { saved: { overrides: { M002: { want: "Yes" } } } });
    page.onDialog(() => false);
    await importFile(page, JSON.stringify({ store: { overrides: { M003: { want: "No" } } } }));
    assert.match(page.dialogs[0] ?? "", /1 decision/);
    assert.deepEqual((await stored(page)).overrides, { M002: { want: "Yes" } });
    page.onDialog(() => true);
    await importFile(page, JSON.stringify({ store: { overrides: { M003: { want: "No" } } } }));
    assert.deepEqual((await stored(page)).overrides, { M003: { want: "No" } });
  });

  test("a backup cannot run markup or put a script behind a link", async t => {
    const bad = `x"><img src=x onerror="window.__ran=1">`;
    const { page } = await open(t, { saved: { customMechs: [{ id: "C1", game: "Grandia", name: bad, cat: bad, how: bad, want: bad, rating: bad }],
      customGames: [{ title: "Z" + bad, year: bad, dev: bad, status: bad, why: bad, mc: bad, mcUrl: "javascript:1" }], overrides: { g055: { yt: "javascript:window.__ran=1" }, M001: { want: bad, rating: bad } } } });
    await page.eval(`(openGames.add("Grandia"), renderCards(), new Promise(r=>setTimeout(r,200)))`);
    assert.equal(await page.eval(`window.__ran ?? null`), null);
    assert.equal(await page.eval(`document.querySelectorAll('a[href^="javascript:"]').length`), 0);
  });

  test("saved work that cannot be read is kept aside, said out loud, and new work saves", async t => {
    const broken = `{"overrides":{"M001":{"want":"Yes"`;
    const { page } = await open(t, { saved: broken });
    assert.equal(await visible(page, "#saveBanner"), true);
    await page.eval(`updateMech("M003", {want:"Yes"})`);
    await page.load();
    assert.equal(await page.eval(`allMechs().find(m=>m.id==="M003").want`), "Yes");
    assert.equal(await page.eval(`Object.values(localStorage).some(v=> v.includes(${JSON.stringify(JSON.stringify(broken).slice(1, -1))}) || v === ${JSON.stringify(broken)})`), true, "the unreadable bytes survive the next save");
    assert.equal(await visible(page, "#saveBanner"), true, "still said after a reload, until it is dealt with");
  });

  test("a save that fails is said on whichever tab is open, and clears once saving works", async t => {
    const { page } = await open(t);
    assert.equal(await visible(page, "#saveBanner"), false);
    await page.eval(`(window.__set=Storage.prototype.setItem, Storage.prototype.setItem=()=>{ throw new Error("full") }, updateMech("M002",{want:"Yes"}))`);
    for (const name of ["games", "minigames", "mygame"]) { await tab(page, name); assert.equal(await visible(page, "#saveBanner"), true, name); }
    await page.eval(`(Storage.prototype.setItem=window.__set, updateMech("M003",{want:"No"}))`);
    assert.equal(await visible(page, "#saveBanner"), false);
    assert.deepEqual((await stored(page)).overrides, { M002: { want: "Yes" }, M003: { want: "No" } });
  });

  test("two tabs keep each other's work", async t => {
    const { page: a, session } = await open(t);
    const b = await session.page();
    await b.load();
    await a.eval(`updateMech("M001", {want:"Yes"})`);
    await b.until(`allMechs().find(m=>m.id==="M001").want === "Yes"`, "tab B to see tab A's decision");
    await b.eval(`updateMech("M050", {want:"No"})`);
    await a.until(`allMechs().find(m=>m.id==="M050").want === "No"`, "tab A to see tab B's decision");
    assert.deepEqual((await stored(a)).overrides, { M001: { want: "Yes" }, M050: { want: "No" } });
  });

  test("a note being typed survives a decision on the same card", async t => {
    const { page } = await open(t);
    await openCard(page, "M001");
    await page.click(`${card("M001")} [data-editnote]`);
    await page.eval(`document.querySelector('${card("M001")} .edit-note').select()`);
    await page.type("my own thought");
    await page.click(`${card("M001")} .wbtn[data-w="Yes"]`);
    assert.deepEqual((await stored(page)).overrides.M001, { notes: "my own thought", want: "Yes" });
    assert.equal(await page.eval(`document.querySelector('${card("M001")} .notes-p').textContent`), "my own thought");
  });

  test("a note being typed survives another tab saving", async t => {
    const { page: a, session } = await open(t);
    const b = await session.page();
    await b.load();
    await openCard(a, "M001");
    await a.click(`${card("M001")} [data-editnote]`);
    await a.eval(`document.querySelector('${card("M001")} .edit-note').select()`);
    await a.type("half a thought");
    await b.eval(`updateMech("M050", {want:"No"})`);
    await a.until(`allMechs().find(m=>m.id==="M050").want === "No"`);
    assert.equal(await a.eval(`document.querySelector('${card("M001")} .edit-note').value`), "half a thought");
  });

  test("opening and saving a note unchanged does not pin the shipped text", async t => {
    const { page } = await open(t);
    await openCard(page, "M001");
    await page.click(`${card("M001")} [data-editnote]`);
    await page.click(`${card("M001")} [data-editnote]`);
    assert.equal(await page.eval(`store.overrides.M001 === undefined`), true);
  });

  test("the keyboard stays on the button that was pressed", async t => {
    const { page } = await open(t);
    await openCard(page, "M001");
    await page.click(`${card("M001")} .wbtn[data-w="Maybe"]`);
    assert.equal(await page.eval(`document.activeElement === document.querySelector('${card("M001")} .wbtn[data-w="Maybe"]')`), true);
  });

  test("a game's page follows a decision made on the Mechanics tab", async t => {
    const { page } = await open(t, { hash: "#game=Grandia" });
    const id = await page.eval(`BASE_MECHS.find(m=>m.game==="Grandia").id`);
    await page.eval(`updateMech("${id}", {want:"Yes"})`);
    assert.equal(await page.eval(`document.querySelector('#gamePage [data-goto="${id}"] .badge.Yes')?.textContent ?? null`), "Yes");
  });

  test("a mechanic added by hand is counted on its game's card, and can be removed", async t => {
    const { page } = await open(t);
    const count = () => page.eval(`+[...document.querySelectorAll("#gameCards .card")].find(c=>c.querySelector(".g-title a").textContent==="Grandia").querySelector(".game-sub").textContent.match(/(\\d+) mechanic/)[1]`);
    const was = await count();
    await tab(page, "mechanics");
    await page.click("#btnAdd");
    await page.eval(`(document.querySelector("#nGame").value="Grandia", document.querySelector("#nName").value="Mine", document.querySelector("#nWant").value="Yes")`);
    await page.click("#btnSaveNew");
    assert.equal(await count(), was + 1);
    const [mine] = (await stored(page)).customMechs;
    await page.load();
    assert.deepEqual((await page.eval(`store.customMechs`)), [mine], "every field the form writes comes back from storage");
    await openCard(page, mine.id);
    await page.click(`${card(mine.id)} [data-remove]`);
    assert.deepEqual((await stored(page)).customMechs, []);
    assert.equal(await count(), was);
  });

  test("queueing from the catalogue adds the game once and says so where it was clicked", async t => {
    const { page } = await open(t);
    await page.eval(`document.querySelector("#catalogue").open = true`);
    await page.until(`!!document.querySelector("#catBody [data-plat]")`);
    await page.click(`#catBody [data-plat="PlayStation"]`);
    await page.click(`#catBody [data-plat="PSP"]`);
    await page.click(`#catBody [data-queue-wd]`);
    const [game] = (await stored(page)).customGames;
    assert.equal((await stored(page)).customGames.length, 1);
    assert.equal(await page.eval(`document.querySelector("#saveNote").textContent`), `${game.title} queued for research`);
    assert.equal(await visible(page, "#saveNote"), true);
    await page.load();
    assert.deepEqual(await page.eval(`store.customGames`), [game], "every field a queued game carries comes back from storage");
  });

  test("a queued game can be taken off the queue again", async t => {
    const { page } = await open(t, { saved: { customGames: [{ title: "Suikoden", year: 1995, dev: "Konami", status: "To Research", why: "BRIEF: x" }] }, hash: "#game=Suikoden" });
    await page.click(`#gamePage [data-remove]`);
    assert.deepEqual((await stored(page)).customGames, []);
    assert.equal(await page.eval(`document.querySelector("#gamePage").hidden`), true);
  });

  test("a queued game that has since been researched is listed once, and its status still changes", async t => {
    const { page } = await open(t, { saved: { customGames: [{ title: "grandia", year: "1997", dev: "x", status: "To Research", why: "" }, { title: "Grandia", year: "1997", dev: "x", status: "To Research", why: "" }] } });
    assert.equal(await page.eval(`allGames().filter(g=>/^grandia$/i.test(g.title)).length`), 1);
    await page.eval(`setGameStatus("Grandia", "Researching")`);
    assert.equal(await page.eval(`gameByTitle("Grandia").status`), "Researching");
  });

  test("the add-a-game form refuses a game that is already listed", async t => {
    const { page } = await open(t);
    await page.click("#btnAddGame");
    await page.eval(`document.querySelector("#gTitle").value = "chrono trigger"`);
    await page.click("#btnSaveGame");
    assert.equal(await page.eval(`store.customGames.length`), 0);
    assert.equal(await page.eval(`document.querySelector("#gTitle").value`), "chrono trigger", "what was typed stays in the form");
  });

  test("game-level news can be marked as seen", async t => {
    const { page } = await open(t);
    await page.eval(`(CHANGES.unshift({date:"2099-01-01", title:"t", note:"", games:["Grandia"]}), store.seen="2098-01-01", buildChangeMap(), renderWhatsNew())`);
    assert.equal(await page.eval(`document.querySelector("#btnSeen").disabled`), false);
  });

  test("undoing a reset brings the decisions back and keeps what was done since", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes", rating: 4 } } } });
    await tab(page, "mechanics");
    await page.click("#btnResetDecisions");
    assert.equal(await page.eval(`allMechs().find(m=>m.id==="M001").want`), "");
    await page.eval(`(store.myGame.notes.combat = "written after the reset", persist())`);
    await page.click("#btnResetDecisions");
    const s = await stored(page);
    assert.deepEqual([s.overrides.M001, s.myGame.notes.combat], [{ want: "Yes", rating: 4 }, "written after the reset"]);
  });

  test("a mechanic filed under a system the board no longer has shows as unsorted", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } }, myGame: { assign: { M001: "gone" } } } });
    assert.equal(await page.eval(`!!document.querySelector('#myBoard .is-unsorted [data-assign="M001"]')`), true);
  });

  test("a note on the board is saved while typing, and a box left open in one tab does not undo the other", async t => {
    const { page: a, session } = await open(t, { saved: { overrides: { M001: { want: "Yes" } }, myGame: { notes: { combat: "old" } } } });
    const b = await session.page();
    await b.load();
    const box = `#myBoard [data-note="combat"]`;
    await tab(a, "mygame"); await a.click(box);
    await tab(b, "mygame"); await b.click(box);
    await b.type(" and new"); await b.click(`#myBoard [data-note="world"]`);
    await a.until(`store.myGame.notes.combat !== "old"`, "tab A to take tab B's note");
    const now = (await stored(a)).myGame.notes.combat;
    assert.match(now, /and new/);
    await a.click(box); await a.type("A's words");
    await b.eval(`updateMech("M050", {want:"Yes"})`);
    await a.until(`allMechs().find(m=>m.id==="M050").want === "Yes"`);
    assert.match((await stored(a)).myGame.notes.combat, /A's words/);
    assert.match(await a.eval(`document.querySelector('${box}').value`), /A's words/);
  });

  test("a search finds rows holding all its words, on every tab that has a search", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } } } });
    const n = (box, q, count) => page.eval(`(()=>{ const i = document.querySelector("${box}"); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event("input")); return document.querySelectorAll("${count}").length; })()`);
    for (const [box, count, two] of [["#q", "#cards .card", "weapon upgrade"], ["#mgq", "#mgCards .card", "card prize"], ["#gq", "#gameCards .card", "square tactics"]]) {
      const forwards = await n(box, two, count), backwards = await n(box, two.split(" ").reverse().join(" "), count);
      assert.ok(forwards > 0, box + " " + two);
      assert.equal(backwards, forwards, box);
    }
    assert.equal(await n("#q", "M175", "#cards .card"), 1, "a row's id finds it");
    const words = await page.eval(`BASE_MECHS[0].name.split(/[^A-Za-z]+/).filter(w=>w.length>3).reverse().slice(0,2).join(" ")`);
    assert.equal(await n("#myq", words, "#myBoard .mine-row h4"), 1, "My Game: " + words);
  });

  test("every control has a name a screen reader can say", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } } } });
    await page.eval(`(document.querySelectorAll(".form").forEach(f=>f.classList.add("show")), document.querySelectorAll("details").forEach(d=>d.open=true), openSet.add("M001"), openGames.add(BASE_MECHS[0].game), renderCards())`);
    const unnamed = [];
    for (const name of ["games", "mechanics", "minigames", "mygame", "gallery", "pillars", "guide"]) {
      await page.eval(`document.querySelector('.tab[data-view="${name}"]').click()`);
      unnamed.push(...await page.eval(`[...document.querySelectorAll("#view-${name} button, #view-${name} a[href], #view-${name} input, #view-${name} select, #view-${name} textarea")]
        .filter(e=> e.getClientRects().length && !(e.getAttribute("aria-label") || e.textContent.trim() && !/^(SELECT|TEXTAREA)$/.test(e.tagName) || [...(e.labels||[])].some(l=>l.textContent.trim()) || e.getAttribute("aria-hidden")))
        .map(e=> "${name}: " + e.tagName + "#" + e.id + "." + e.className)`));
    }
    assert.deepEqual([...new Set(unnamed)], []);
  });

  test("arrow keys move between tabs, and only the open one is in the tab order", async t => {
    const { page } = await open(t);
    await tab(page, "games");
    await page.press("ArrowRight", "ArrowRight", 39);
    assert.deepEqual(await page.eval(`[document.activeElement.dataset.view, document.querySelector(".view.active").id, document.querySelectorAll('.tab[tabindex="0"]').length]`), ["mechanics", "view-mechanics", 1]);
    await page.press("Home", "Home", 36); await page.press("ArrowLeft", "ArrowLeft", 37);
    assert.equal(await page.eval(`document.querySelector(".view.active").id`), "view-guide");
  });

  test("a screenshot opens from the keyboard, holds the focus while open and gives it back", async t => {
    const { page } = await open(t);
    await page.eval(`document.querySelector("#gameCards [data-shot]").focus()`);
    await page.press("Enter", "Enter", 13);
    assert.equal(await page.eval(`document.querySelector("#lightbox").classList.contains("open") && document.querySelector("#lightbox").contains(document.activeElement)`), true);
    for (let i = 0; i < 4; i++) { await page.press("Tab", "Tab", 9); assert.equal(await page.eval(`document.querySelector("#lightbox").contains(document.activeElement)`), true, `after ${i + 1} tabs`); }
    await page.press("Escape", "Escape", 27);
    assert.equal(await page.eval(`document.activeElement === document.querySelector("#gameCards [data-shot]")`), true);
  });

  test("the page asks for nothing it does not have", async t => {
    const { page } = await open(t);
    assert.equal(await page.eval(`!!document.querySelector('link[rel="icon"][href^="data:"]') && !!document.querySelector('meta[name="description"]').content`), true);
  });

  test("My Game counts the rows it draws, whichever system is chosen", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" }, M002: { want: "Yes" }, M003: { want: "Yes" } }, myGame: { assign: { M001: "combat" } } } });
    await tab(page, "mygame");
    await page.eval(`[...document.querySelectorAll("#myChips .chip")].find(c=>/^Combat/.test(c.textContent)).click()`);
    assert.equal(await page.eval(`document.querySelectorAll("#myBoard [data-assign]").length`), 1);
    assert.match(await page.eval(`document.querySelector("#myCount").textContent`), /^1 of 3 /);
  });

  test("a filter link opens the Games tab every time, not only the first", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } } } });
    for (const time of ["first", "second"]) {
      await tab(page, "mygame");
      await page.click('#myBoard .mine-credits a[href^="#games="]');
      await page.until(`document.querySelector("#view-games").classList.contains("active")`, `${time} click opens Games`);
    }
  });

  test("a mechanic just logged is shown, and the form does not carry its Yes to the next one", async t => {
    const { page } = await open(t);
    await tab(page, "mechanics");
    await page.click("#btnAdd");
    await page.eval(`(document.querySelector("#nGame").value="A Brand New Game", document.querySelector("#nName").value="Mine", document.querySelector("#nWant").value="Yes")`);
    await page.click("#btnSaveNew");
    assert.equal(await page.eval(`document.querySelector("#nWant").value`), "");
    assert.equal(await page.eval(`(()=>{ const c=document.querySelector(".card.target"), r=c&&c.getBoundingClientRect(); return !!c && c.querySelector("h3").textContent==="Mine" && r.top>=0 && r.top<innerHeight; })()`), true);
  });

  test("text still being typed when the page closes is saved", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } } } });
    await tab(page, "mygame");
    await page.click(`#myBoard [data-note="combat"]`);
    await page.type("last words");
    await page.load();
    assert.equal(await page.eval(`store.myGame.notes.combat ?? null`), "last words");
    await openCard(page, "M002");
    await page.click(`${card("M002")} [data-editnote]`);
    await page.eval(`document.querySelector('${card("M002")} .edit-note').select()`);
    await page.type("and a thought");
    await page.load();
    assert.equal(await page.eval(`store.overrides.M002?.notes ?? null`), "and a thought");
  });
});
