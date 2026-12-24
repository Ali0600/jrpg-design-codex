/**
 * What every script here shares: refusing, reading its options strictly, writing the page without ever
 * leaving half of it, and waiting on a network that stalls. `validate_codex.mjs` imports nothing local
 * (its own comment says why), so it alone keeps its own copy of isMain().
 */
import { readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export class Refusal extends Error {}
export const refuse = msg => { throw new Refusal(msg); };

/** Is this module the script being run? Compared as real paths, because a path typed through a symlink
    (/tmp on a Mac) differs from the module's own, and the script would then do nothing and exit 0. */
export function isMain(metaUrl, typed = process.argv[1]) {
  if (!typed) return false;
  try { return realpathSync(fileURLToPath(metaUrl)) === realpathSync(typed); } catch { return false; }
}

/**
 * Refuses an option the script does not know. `--only="X"` is the case that matters: ignored, it left
 * `--force` to re-fetch every cover instead of one. `valued` options take the next word.
 */
export function checkOptions(argv, { switches = [], valued = [], positionals = 0 } = {}) {
  let loose = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { if (++loose > positionals) refuse(`unexpected argument ${JSON.stringify(a)}`); continue; }
    if (switches.includes(a)) continue;
    if (valued.includes(a)) {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith("--")) refuse(`${a} needs a value after it`);
      i++; continue;
    }
    const [name] = a.split("=");
    refuse(a.includes("=") && valued.includes(name)
      ? `write ${name} and its value as two words: ${name} ${JSON.stringify(a.slice(name.length + 1))}`
      : `unknown option ${a} (known: ${[...switches, ...valued].join(", ") || "none"})`);
  }
}

/** All of `text` or none of it: written beside the file, then renamed over it. */
export function writeFileAtomic(path, text) {
  const target = realpathSync(path), tmp = `${target}.${process.pid}.tmp`;
  try { writeFileSync(tmp, text); renameSync(tmp, target); }
  catch (e) { rmSync(tmp, { force: true }); throw e; }
}

/**
 * Applies `change` to the page as it is on disk NOW. A harvest runs for minutes, and writing back the copy
 * it read at the start would erase anything another session or an editor saved meanwhile. If `change`
 * refuses, nothing is written.
 */
export function updateFile(path, change) {
  const now = readFileSync(path, "utf8"), next = change(now);
  if (next !== now) writeFileAtomic(path, next);
  return next;
}

/** For a script that plans and writes in one go: refuses if the file changed since `before` was read. */
export function writeUnchanged(path, before, next) {
  updateFile(path, now => now === before ? next : refuse(`${path} changed while this ran; nothing written. Run it again.`));
}

export const RETRY_DELAYS_MS = [2000, 4000, 8000];
export const RETRY_AFTER_CAP_MS = 60000;
export const TIMEOUT_MS = 30000;
export const BODY_TIMEOUT_MS = 180000;
export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** `Retry-After` in milliseconds, capped; null when the header is absent or unreadable. */
export function retryAfterMs(value, cap = RETRY_AFTER_CAP_MS) {
  if (value == null) return null;
  const s = String(value).trim();
  if (/^\d+$/.test(s)) return Math.min(Number(s) * 1000, cap);
  const at = Date.parse(s);
  return Number.isFinite(at) ? Math.min(Math.max(at - Date.now(), 0), cap) : null;
}

/* What fetch throws for a dropped connection or a time limit. Anything else is a fault worth seeing as it is. */
const isNetworkError = e => e instanceof TypeError || e?.name === "TimeoutError" || e?.name === "AbortError";

/**
 * fetch, retried on a 429, a 5xx, a dropped connection or a stall. Resolves to {res, body}: the last response
 * whatever its status, for the caller to judge, and for a good one what `read` made of it. The body is read
 * in here, under a longer limit of its own, because a connection can also drop or stall halfway through it.
 * When no attempt got an answer at all, refuses.
 */
export async function patientFetch(url, { read = r => r.text(), headers = {}, what = String(url), fetchImpl = fetch, sleepImpl = sleep, delays = RETRY_DELAYS_MS, timeoutMs = TIMEOUT_MS, bodyTimeoutMs = BODY_TIMEOUT_MS, onWait = () => {} } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res = null, error = null, body;
    const stop = new AbortController(), late = () => stop.abort(new DOMException("the time limit passed", "TimeoutError"));
    let timer = setTimeout(late, timeoutMs);
    try {
      res = await fetchImpl(url, { headers, signal: stop.signal });
      clearTimeout(timer); timer = setTimeout(late, bodyTimeoutMs);
      if (res.ok) body = await read(res);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      error = e; res = null;
    } finally { clearTimeout(timer); }
    const transient = error || res.status === 429 || res.status >= 500;
    if (!transient) return { res, body };
    if (attempt >= delays.length) {
      if (res) return { res, body };
      refuse(`fetch failed: ${error.cause?.message ?? error.message} — no answer for ${what} after ${attempt + 1} attempts`);
    }
    const after = res && res.headers && typeof res.headers.get === "function" ? retryAfterMs(res.headers.get("retry-after")) : null;
    const ms = after ?? delays[attempt];
    onWait({ what, status: res ? res.status : error.name, ms, attempt: attempt + 1 });
    await sleepImpl(ms);
  }
}
