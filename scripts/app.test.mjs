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
    assert.equal(await visible(page, `${card("M001")} .notes-p`), false, "the box is still open, so the note is not shown twice");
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
    await page.until(`store.customMechs.length === 0`, "the mechanic to go");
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
    const { page } = await open(t, { saved: { customGames: [{ title: "Lantern Vale", year: 1995, dev: "Konami", status: "To Research", why: "BRIEF: x" }] }, hash: "#game=Lantern%20Vale" });
    await page.click(`#gamePage [data-remove]`);
    await page.until(`store.customGames.length === 0`, "the game to go");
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
    await page.until(`allMechs().find(m=>m.id==="M001").want === ""`, "the reset");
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
    const n = (box, q, count) => page.eval(`(()=>{ const i = document.querySelector("${box}"); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event("input")); return document.querySelectorAll(${JSON.stringify(count)}).length; })()`);
    for (const [box, count, two] of [["#q", "#cards .card", "weapon upgrade"], ["#mgq", "#mgCards .card", "card prize"], ["#gq", "#gameCards .card", "square tactics"]]) {
      const forwards = await n(box, two, count), backwards = await n(box, two.split(" ").reverse().join(" "), count);
      assert.ok(forwards > 0, box + " " + two);
      assert.equal(backwards, forwards, box);
    }
    assert.equal(await n("#q", "M175", '#cards .card[data-id="M175"]'), 1, "a row's id finds it");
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

  test("Export design brief downloads the whole board as Markdown", async t => {
    const { page, session } = await open(t, { saved: { overrides: { M001: { want: "Yes", notes: "My own words." }, M002: { want: "Maybe" }, M003: { want: "Yes" } },
      minigameFavs: { g027: true }, myGame: { assign: { M001: "combat" }, notes: { combat: "Defence first." }, pillars: { M001: [2] } } } });
    await tab(page, "mygame");
    // A search and a chosen system narrow what is on screen, never what is exported.
    await page.eval(`(()=>{ const i=document.querySelector("#myq"); i.value="zzzz"; i.dispatchEvent(new Event("input")); [...document.querySelectorAll("#myChips .chip")].find(c=>/^World/.test(c.textContent)).click(); })()`);
    await page.click(`#myBoard [data-note="world"]`); await page.type("Typed just now.");
    await page.click("#btnBrief");
    const [file, ...more] = await session.downloads();
    assert.deepEqual(more, []);
    const names = await page.eval(`["M001","M002","M003"].map(id=> BASE_MECHS.find(m=>m.id===id).name).concat(MINIGAMES.find(m=>m.id==="g027").n)`);
    const day = await page.eval(`(()=>{ const d=new Date(); return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n=>String(n).padStart(2,"0")).join("-"); })()`);
    assert.equal(file.name, `jrpg-design-brief-${day}.md`);
    assert.deepEqual(file.text.match(/^### .*$/gm), [names[0], names[2], names[3]].map(n => "### " + n));
    for (const line of ["> Defence first.", "> Typed just now.", "**Adaptation.** My own words.", "**Pillars.** II. Everything has upgrades"]) assert.ok(file.text.split("\n").includes(line), line);
    assert.match(await page.eval(`document.querySelector("#briefNote").textContent`), /2 mechanics.*1 minigame idea/);
  });

  test("an empty board says what to do instead of downloading an empty brief", async t => {
    const { page, session } = await open(t, { saved: { overrides: { M002: { want: "Maybe" } } } });
    await tab(page, "mygame");
    await page.click("#btnBrief");
    const said = await page.eval(`document.querySelector("#briefNote").textContent`);
    assert.match(said, /Nothing to export yet/); assert.match(said, /Mechanics tab/); assert.match(said, /Include Maybe/);
    assert.equal(await visible(page, "#briefNote"), true);
    await page.click("#myMaybe");
    assert.equal(await page.eval(`document.querySelector("#briefNote").textContent`), "", "the message goes once the board changes");
    await page.click("#btnBrief");
    // Downloads arrive in order, so an empty file from the first click would be here beside this one.
    const files = await session.downloads();
    assert.equal(files.length, 1);
    assert.match(files[0].text, /1 mechanic \(0 Yes, 1 Maybe\)/);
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

  /** Two tabs of one browser on the same saved work. */
  async function openTwo(t, saved) {
    const { page: a, session } = await open(t, { saved });
    const b = await session.page();
    await b.load();
    t.after(() => assert.deepEqual(b.errors, []));
    return { a, b };
  }
  const wanted = id => `allMechs().find(m=>m.id==="${id}").want`;
  const noteBox = id => `${card(id)} .edit-note`;

  test("answering a dialog does not undo what another tab saved while it was open", async t => {
    const { a, b } = await openTwo(t, { customGames: [{ title: "Lantern Vale" }], overrides: { M003: { want: "No" } } });
    const during = id => async () => { await b.eval(`updateMech("${id}", {want:"Yes"})`); return "https://youtu.be/abc"; };
    a.onDialog(during("M001"));
    await a.click(`#gameCards .game-card [data-remove]`);
    await a.until(`store.customGames.length === 0`);
    a.onDialog(during("M002"));
    await a.eval(`gotoCard("g055")`); await a.click(`#mgCards .card[data-id="g055"] .pinbtn`);
    await a.until(`!!(store.overrides.g055 || {}).yt`);
    let s = await stored(a);
    assert.deepEqual([s.overrides.M001, s.overrides.M002, s.overrides.g055, s.customGames], [{ want: "Yes" }, { want: "Yes" }, { yt: "https://youtu.be/abc" }, []]);
    a.onDialog(async () => { await b.eval(`(store.myGame.notes.world="from B", persist())`); return true; });
    await tab(a, "mechanics"); await a.click("#btnResetDecisions");
    await a.until(`${wanted("M001")} === ""`);
    s = await stored(a);
    assert.equal(s.myGame.notes.world, "from B");
  });

  test("a note typed and put back leaves nothing behind to overwrite another tab's note", async t => {
    const { a, b } = await openTwo(t);
    await openCard(a, "M001"); await a.click(`${card("M001")} [data-editnote]`);
    await a.type("x"); await a.press("Backspace", "Backspace", 8);
    await a.click(`${card("M001")} .flabel`);
    await b.eval(`saveNote("M001", "a much better note")`);
    await a.until(`store.overrides.M001?.notes === "a much better note"`);
    assert.equal(await a.eval(`document.querySelector('${noteBox("M001")}').value`), "a much better note", "the open box shows the newer note");
    await a.load();
    assert.deepEqual((await stored(b)).overrides, { M001: { notes: "a much better note" } });
  });

  test("changes that could not be saved survive another tab's save, and are saved with it", async t => {
    const { a, b } = await openTwo(t, { overrides: { M001: { notes: "long" }, M004: { want: "No" } } });
    await a.eval(`(window.__set=Storage.prototype.setItem, Storage.prototype.setItem=()=>{ throw new Error("full") }, updateMech("M002",{want:"Yes"}), saveNote("M003","unsaved words"), updateMech("M004",{want:"Maybe"}))`);
    await b.eval(`(saveNote("M001","short"), updateMech("M005",{want:"No"}))`);
    await a.until(`store.overrides.M001.notes === "short" && ${wanted("M005")} === "No"`, "tab A to take tab B's work");
    assert.deepEqual(await a.eval(`[${wanted("M002")}, store.overrides.M003.notes, ${wanted("M004")}]`), ["Yes", "unsaved words", "Maybe"]);
    assert.equal(await visible(a, "#saveBanner"), true);
    // Saving works again in tab A: the next save anywhere brings its waiting changes along, with nothing done there.
    await a.eval(`(Storage.prototype.setItem=window.__set, 1)`);
    await b.eval(`updateMech("M006",{want:"Yes"})`);
    await b.until(`${wanted("M002")} === "Yes"`, "tab B to receive what tab A could not save");
    assert.deepEqual((await stored(b)).overrides, { M001: { notes: "short" }, M002: { want: "Yes" }, M003: { notes: "unsaved words" }, M004: { want: "Maybe" }, M005: { want: "No" }, M006: { want: "Yes" } });
    assert.equal(await visible(a, "#saveBanner"), false);
  });

  test("a note saved by leaving its box shows on My Game at once", async t => {
    const { page } = await open(t, { saved: { overrides: { M001: { want: "Yes" } } } });
    await openCard(page, "M001"); await page.click(`${card("M001")} [data-editnote]`);
    await page.eval(`document.querySelector('${noteBox("M001")}').select()`); await page.type("my new note");
    await tab(page, "mygame");
    assert.equal(await page.eval(`document.querySelector("#myBoard .mine-row .notes-p").textContent`), "my new note");
    await tab(page, "mechanics");
    assert.equal(await visible(page, `${card("M001")} .notes-p`), false, "the note above does not show the old text beside the open box");
    await page.click(`${card("M001")} [data-editnote]`);
    assert.equal(await page.eval(`document.querySelector('${card("M001")} .notes-p').textContent`), "my new note");
    assert.equal(await visible(page, noteBox("M001")), false);
  });

  test("typing goes on where it was after another tab saves", async t => {
    const { a, b } = await openTwo(t, { overrides: { M001: { want: "Yes" } } });
    await openCard(a, "M001"); await a.click(`${card("M001")} [data-editnote]`);
    await a.eval(`document.querySelector('${noteBox("M001")}').select()`); await a.type("Parry first, last");
    for (let i = 0; i < 4; i++) await a.press("ArrowLeft", "ArrowLeft", 37);
    await b.eval(`updateMech("M050", {want:"No"})`); await a.until(`${wanted("M050")} === "No"`);
    await a.type("answer ");
    assert.equal(await a.eval(`document.activeElement.value`), "Parry first, answer last");
    await tab(a, "mygame"); await a.click(`#myBoard [data-note="combat"]`); await a.type("One, ");
    await b.eval(`updateMech("M051", {want:"No"})`); await a.until(`${wanted("M051")} === "No"`);
    await a.type("two");
    assert.equal(await a.eval(`document.activeElement.value`), "One, two");
  });

  test("Remove takes the card it is on when two added games share a title", async t => {
    const { page } = await open(t, { saved: { customGames: [{ title: "Lantern Vale", why: "first brief" }, { title: "Lantern Vale", why: "second brief" }] } });
    await page.eval(`[...document.querySelectorAll("#gameCards .card")].find(c=>c.textContent.includes("second brief")).id = "second"`);
    await page.click("#second [data-remove]");
    await page.until(`store.customGames.length === 1`);
    assert.equal((await stored(page)).customGames[0].why, "first brief");
  });

  test("a mechanic logged under a queued game's spelling moves to the researched game", async t => {
    const { page } = await open(t, { saved: { customGames: [{ title: "Wild Arms" }], customMechs: [{ id: "C1", game: "Wild Arms", name: "Mine" }] }, hash: "#game=Wild%20ARMs" });
    assert.equal(await page.eval(`!!document.querySelector('#gamePage [data-goto="C1"]')`), true);
    assert.equal((await stored(page)).customMechs[0].game, "Wild Arms", "what was typed is not rewritten");
  });

  test("an import says when it would replace unreadable work that has no copy", async t => {
    const { page } = await open(t);
    await page.eval(`(storeLocked = true, renderSaveBanner())`);
    page.onDialog(() => false);
    await importFile(page, JSON.stringify({ store: { overrides: { M003: { want: "No" } } } }));
    assert.match(page.dialogs[0] ?? "", /could not be read[\s\S]*download/i);
    assert.equal(await page.eval(`storeLocked`), true);
  });

  test("Undo reset outlives another tab's save, until a decision changes there", async t => {
    const { a, b } = await openTwo(t, { overrides: { M001: { want: "Yes" } } });
    await tab(a, "mechanics"); await a.click("#btnResetDecisions"); await a.until(`${wanted("M001")} === ""`);
    await b.until(`${wanted("M001")} === ""`);
    await b.eval(`(store.minigameFavs.g055 = true, persist())`); await a.until(`store.minigameFavs.g055 === true`);
    assert.equal(await a.eval(`document.querySelector("#btnResetDecisions").textContent`), "Undo reset");
    await b.eval(`updateMech("M002", {want:"No"})`); await a.until(`${wanted("M002")} === "No"`);
    assert.equal(await a.eval(`document.querySelector("#btnResetDecisions").textContent`), "Reset decisions");
  });
});
