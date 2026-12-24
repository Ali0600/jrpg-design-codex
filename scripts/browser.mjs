/**
 * Drives the codex in a real headless Chrome, with nothing to install: Node's own WebSocket speaks
 * the DevTools protocol, and a small server on 127.0.0.1 gives the page an http origin, so
 * localStorage behaves as it does on the live site.
 *
 * Every wait has a deadline and says what it waited for. Each `session()` is its own browser context:
 * the pages opened in it share storage with each other (two tabs of one browser) and with nothing else.
 *
 * Chrome is found through $CHROME_BIN, then the usual places. Without one, `findChrome()` returns null
 * and the caller decides; scripts/app.test.mjs fails rather than skips when $CI is set.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";

const DEADLINE = 15000, START = 30000;
const TYPES = { ".html": "text/html; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export function findChrome() {
  const places = [process.env.CHROME_BIN, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"];
  return places.find(p => p && existsSync(p)) ?? null;
}

function within(promise, what, ms = DEADLINE) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`no answer after ${ms} ms: ${what}`)), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** Serves `root` read-only; `html` replaces the codex page, so a test can run an altered copy. */
function serve(root, html) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path === "/") { res.writeHead(200, { "content-type": TYPES[".html"] }); res.end(html); return; }
    const file = normalize(join(root, path));
    if (!file.startsWith(root + sep) || !TYPES[extname(file)] || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(file)] }); res.end(readFileSync(file));
  });
  return new Promise((resolve, reject) => { server.on("error", reject); server.listen(0, "127.0.0.1", () => resolve(server)); });
}

export async function openBrowser({ chrome, root, html }) {
  const profile = mkdtempSync(join(tmpdir(), "codex-chrome-"));
  const server = await serve(root, html);
  const origin = `http://127.0.0.1:${server.address().port}/`;
  const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--disable-gpu", "--disable-extensions", "--disable-background-networking", "--window-size=1280,900", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] });
  const exited = new Promise(resolve => proc.once("exit", resolve));
  // Whatever ends this process (a failed start, a test timeout, Ctrl-C), Chrome goes with it.
  const reap = () => { proc.kill("SIGKILL"); };
  const quit = () => { reap(); process.exit(1); };
  process.once("exit", reap); process.once("SIGTERM", quit); process.once("SIGINT", quit);
  const cleanUp = async () => {
    await within(exited, "Chrome to exit", 5000).catch(() => { reap(); return exited; });
    process.off("exit", reap); process.off("SIGTERM", quit); process.off("SIGINT", quit);
    server.close(); server.closeAllConnections();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  };

  let log = "", ws;
  try {
    const endpoint = await within(new Promise((resolve, reject) => {
      proc.stderr.on("data", d => { log += d; const m = log.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
      proc.once("error", reject);
      proc.once("exit", code => reject(new Error(`Chrome exited (${code}) before it was ready:\n${log.slice(-800)}`)));
    }), "Chrome's DevTools address", START);

    ws = new WebSocket(endpoint);
    await within(new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error("the DevTools socket failed")); }), "the DevTools socket");
  } catch (e) { reap(); await cleanUp(); throw e; }
  let seq = 0;
  const waiting = new Map(), listeners = new Map();
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) { const w = waiting.get(msg.id); waiting.delete(msg.id); if (w) msg.error ? w.reject(new Error(`${w.method}: ${msg.error.message}`)) : w.resolve(msg.result); return; }
    (listeners.get(msg.sessionId) ?? (() => {}))(msg.method, msg.params);
  };
  const send = (method, params = {}, sessionId) => within(new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject, method });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  }), method);

  async function newPage(browserContextId) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const errors = [], dialogs = [];
    let loaded = () => {}, answer = () => true;
    listeners.set(sessionId, (method, p) => {
      if (method === "Page.loadEventFired") loaded();
      if (method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (method === "Page.javascriptDialogOpening") {
        dialogs.push(p.message);
        Promise.resolve(answer(p)).then(a => send("Page.handleJavaScriptDialog", { accept: a !== false, promptText: typeof a === "string" ? a : undefined }, sessionId)).catch(() => {});
      }
    });
    const cmd = (method, params) => send(method, params, sessionId);
    await cmd("Page.enable"); await cmd("Runtime.enable");
    // Every page behaves as the focused one, so pages can be driven side by side.
    await cmd("Emulation.setFocusEmulationEnabled", { enabled: true });

    const page = {
      errors, dialogs,
      /** How dialogs are answered: false dismisses, a string fills a prompt, anything else accepts. A promise holds the dialog open. */
      onDialog(fn) { answer = fn; },
      async load(hash = "") {
        const done = new Promise(resolve => { loaded = resolve; });
        // A URL that differs only by its hash is not a navigation, so leave the page first.
        await cmd("Page.navigate", { url: "about:blank" }); await within(done, "a blank page");
        const real = new Promise(resolve => { loaded = resolve; });
        await cmd("Page.navigate", { url: origin + hash }); await within(real, "the codex to load");
      },
      /** Evaluates in the page, awaiting a promise; a page-side throw rejects here. */
      async eval(expression) {
        const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      },
      async until(expression, what = expression) {
        const end = Date.now() + 5000;
        while (Date.now() < end) { if (await page.eval(expression)) return; await new Promise(r => setTimeout(r, 25)); }
        throw new Error(`never became true: ${what}`);
      },
      /** A real mouse click at the element's centre, so focus, blur and change fire as they do for a person. */
      async click(selector) {
        const at = await page.eval(`(()=>{ const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null;
          e.scrollIntoView({block:"center",behavior:"instant"}); const r=e.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
          const hit=document.elementFromPoint(x,y); return {x, y, ok: !!hit && (hit===e || e.contains(hit) || hit.contains(e))}; })()`);
        if (!at) throw new Error(`nothing matches ${selector}`);
        if (!at.ok) throw new Error(`${selector} is covered or off screen`);
        for (const type of ["mousePressed", "mouseReleased"]) await cmd("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
      },
      async type(text) { await cmd("Input.insertText", { text }); },
      async press(key, code = key, keyCode = 0, modifiers = 0) {
        for (const type of ["keyDown", "keyUp"]) await cmd("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: keyCode, modifiers, text: type === "keyDown" && key === "Enter" ? "\r" : undefined });
      },
    };
    return page;
  }

  return {
    async session() {
      const { browserContextId } = await send("Target.createBrowserContext");
      const downloadPath = mkdtempSync(join(profile, "downloads-"));
      await send("Browser.setDownloadBehavior", { behavior: "allow", browserContextId, downloadPath });
      return {
        page: () => newPage(browserContextId),
        /** Waits until the pages have downloaded `n` files, then gives every one as {name, text}. */
        async downloads(n = 1) {
          const end = Date.now() + 5000;
          for (;;) {
            const names = readdirSync(downloadPath).sort(), done = names.filter(f => !/\.crdownload$|^\./.test(f));
            if (done.length >= n && done.length === names.length) return done.map(name => ({ name, text: readFileSync(join(downloadPath, name), "utf8") }));
            if (Date.now() > end) throw new Error(`${done.length} of ${n} downloads finished; the folder holds: ${names.join(", ") || "nothing"}`);
            await new Promise(r => setTimeout(r, 25));
          }
        },
        close: () => send("Target.disposeBrowserContext", { browserContextId }),
      };
    },
    async close() {
      // Chrome drops the socket instead of answering this one, so the exit is what gets waited for.
      ws.send(JSON.stringify({ id: ++seq, method: "Browser.close" }));
      await cleanUp();
      ws.close();
    },
  };
}
