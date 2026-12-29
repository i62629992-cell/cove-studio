import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

let doFetch = (...a) => globalThis.fetch(...a);
export const setFetch = (f) => { doFetch = f; };
export const rawFetch = (...a) => doFetch(...a);

const UA = 'CoveLauncher/1.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOST_RU = 'Проверьте интернет и попробуйте ещё раз.';

export class NetError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

function hostOf(url) {
  try { return new URL(url).host; } catch { return url; }
}

/** Временный сбой стоит повторить, а 404 или 403 повторять бессмысленно. */
const retriable = (e) => !(e instanceof NetError) || e.status === 429 || e.status >= 500;

export async function withRetry(fn, { tries = 4, delay = 500, signal } = {}) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (signal?.aborted || i >= tries || !retriable(e)) throw e;
      await sleep(delay * 2 ** (i - 1));
    }
  }
}

export async function getJson(url, opts = {}) {
  const { tries, delay, ...init } = opts;
  return withRetry(async () => {
    let res;
    try {
      res = await doFetch(url, { ...init, headers: { 'User-Agent': UA, Accept: 'application/json', ...init.headers } });
    } catch (e) {
      if (init.signal?.aborted) throw e;
      throw Object.assign(new Error(`Нет связи с ${hostOf(url)}. ${HOST_RU}`), { cause: e });
    }
    const text = await res.text();
    let body;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) throw new NetError(`${hostOf(url)} ответил ошибкой ${res.status}.`, res.status, body);
    return body;
  }, { tries, delay, signal: init.signal });
}

export async function hashFile(file, algo = 'sha1') {
  const h = createHash(algo);
  await pipeline(createReadStream(file), h);
  return h.digest('hex');
}

export async function fileOk(file, { size, sha1, sha512 } = {}, deep = false) {
  let st;
  try { st = await fs.stat(file); } catch { return false; }
  if (!st.isFile()) return false;
  if (size != null && st.size !== size) return false;
  // Если размер неизвестен, проверяем содержимое всегда.
  if (deep || size == null) {
    if (sha1) return (await hashFile(file, 'sha1')) === sha1;
    if (sha512) return (await hashFile(file, 'sha512')) === sha512;
  }
  return true;
}

let partId = 0;

/** Качает во временный файл, сверяет хеш и только потом ставит на место. */
export async function download({ url, path: dest, size, sha1, sha512, executable }, { onBytes, signal, tries = 4, delay } = {}) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await withRetry(async () => {
    const part = `${dest}.${process.pid}-${partId++}.part`;
    let got = 0;
    try {
      let res;
      try {
        res = await doFetch(url, { signal, headers: { 'User-Agent': UA } });
      } catch (e) {
        if (signal?.aborted) throw e;
        throw Object.assign(new Error(`Не удалось скачать ${path.basename(dest)} с ${hostOf(url)}. ${HOST_RU}`), { cause: e });
      }
      if (!res.ok) throw new NetError(`${hostOf(url)} ответил ошибкой ${res.status} на ${path.basename(dest)}.`, res.status);
      const algo = sha512 ? 'sha512' : 'sha1';
      const hash = createHash(algo);
      const meter = new Transform({
        transform(chunk, _enc, cb) {
          hash.update(chunk);
          got += chunk.length;
          onBytes?.(chunk.length);
          cb(null, chunk);
        }
      });
      await pipeline(res.body ? Readable.fromWeb(res.body) : Readable.from([]), meter, createWriteStream(part), { signal });
      const want = sha512 || sha1;
      if (size != null && got !== size) throw new Error(`Файл ${path.basename(dest)} скачался не полностью.`);
      if (want && hash.digest('hex') !== want) throw new Error(`Файл ${path.basename(dest)} повреждён при загрузке.`);
      if (executable && process.platform !== 'win32') await fs.chmod(part, 0o755);
      await fs.rename(part, dest);
    } catch (e) {
      onBytes?.(-got);
      await fs.rm(part, { force: true }).catch(() => {});
      throw e;
    }
  }, { tries, delay, signal });
}

export async function pool(items, limit, worker) {
  let next = 0;
  let failed = null;
  const run = async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try { await worker(item); } catch (e) { failed ??= e; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  if (failed) throw failed;
}

/** Проверяет список файлов и докачивает недостающие, сообщая прогресс. */
export async function ensureFiles(files, { stage, onProgress, signal, deep = false, limit = 16, tries, delay } = {}) {
  const unique = [...new Map(files.map((f) => [f.path, f])).values()];
  const missing = [];
  let checked = 0;
  await pool(unique, 32, async (f) => {
    if (signal?.aborted) throw signal.reason;
    if (!(await fileOk(f.path, f, deep))) missing.push(f);
    checked++;
    if (deep && checked % 50 === 0) onProgress?.({ stage: `${stage}: проверка`, done: checked, total: unique.length, unit: 'files' });
  });
  if (!missing.length) return 0;
  const total = missing.reduce((s, f) => s + (f.size || 0), 0);
  let bytes = 0;
  let last = 0;
  const report = (force) => {
    const now = Date.now();
    if (!force && now - last < 80) return;
    last = now;
    onProgress?.({ stage, done: bytes, total: total || bytes, unit: 'bytes' });
  };
  report(true);
  await pool(missing, limit, (f) => download(f, { signal, tries, delay, onBytes: (n) => { bytes += n; report(false); } }));
  report(true);
  return missing.length;
}

/** Не даёт записи из чужого манифеста выйти за пределы папки. */
export function safeJoin(root, rel) {
  const base = path.resolve(root);
  const full = path.resolve(base, rel);
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error(`Недопустимый путь в манифесте: ${rel}`);
  return full;
}

export async function readJson(file, fallback = null) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

export async function writeJson(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}-${partId++}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}
