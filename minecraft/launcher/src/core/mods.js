import fs from 'node:fs/promises';
import path from 'node:path';
import { FPS_MODS } from './config.js';
import { download, fileOk, getJson, readJson, safeJoin, writeJson } from './net.js';

const ORDER = { release: 0, beta: 1, alpha: 2 };

export function pickVersion(versions) {
  return [...versions].sort((a, b) =>
    (ORDER[a.version_type] ?? 3) - (ORDER[b.version_type] ?? 3) || Date.parse(b.date_published) - Date.parse(a.date_published))[0] || null;
}

const primary = (v) => v.files.find((f) => f.primary) || v.files[0];

export async function findVersion(endpoints, project, game, net) {
  const q = new URLSearchParams({ loaders: '["fabric"]', game_versions: JSON.stringify([game]) });
  try {
    return pickVersion(await getJson(`${endpoints.modrinth}/project/${encodeURIComponent(project)}/version?${q}`, net));
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

/**
 * Приводит папку mods к выбранному набору. Трогает только файлы, которые ставил
 * сам лаунчер: они записаны в managed-mods.json. Моды игрока остаются как есть.
 */
export async function syncMods(paths, endpoints, game, wanted, { net, onProgress, signal, refresh = false } = {}) {
  await fs.mkdir(paths.mods, { recursive: true });
  const state = (await readJson(paths.managed)) || {};
  const prev = state.game === game ? state.mods || {} : {};
  const oldFiles = new Set(Object.values(state.mods || {}).map((m) => m.file));
  const next = {};
  const missing = [];
  const queue = FPS_MODS.filter((m) => m.required || wanted[m.slug]).map((m) => ({ id: m.slug, name: m.name, required: m.required }));
  const seen = new Set();
  let done = 0;

  while (queue.length) {
    const item = queue.shift();
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    onProgress?.({ stage: `Моды: ${item.name || 'зависимость'}`, done: done++, total: done + queue.length, unit: 'files' });

    const kept = prev[item.id];
    let rec = null;
    if (kept && !refresh && (await fileOk(path.join(paths.mods, kept.file), kept))) {
      rec = kept;
    } else {
      let version;
      try {
        version = await findVersion(endpoints, item.id, game, { ...net, signal });
      } catch (e) {
        // Без сети оставляем то, что уже стоит.
        if (kept && (await fileOk(path.join(paths.mods, kept.file), kept))) rec = kept;
        else throw e;
      }
      if (!rec) {
        if (!version) {
          if (item.required) throw new Error(`${item.name || item.id} ещё не вышел для ${game}.`);
          missing.push(item.name || item.id);
          continue;
        }
        const f = primary(version);
        const file = path.basename(f.filename);
        if (!/\.jar$/i.test(file)) throw new Error(`Странный файл мода: ${file}`);
        const dest = safeJoin(paths.mods, file);
        const info = { file, size: f.size, sha512: f.hashes.sha512 };
        if (!(await fileOk(dest, info, true))) await download({ url: f.url, path: dest, size: f.size, sha512: info.sha512 }, { ...net, signal });
        rec = {
          ...info,
          project: version.project_id,
          version: version.version_number,
          deps: version.dependencies.filter((d) => d.dependency_type === 'required' && d.project_id).map((d) => d.project_id)
        };
      }
    }
    if (rec.project) {
      // Один и тот же мод могли попросить и по имени, и по внутреннему номеру.
      if (Object.values(next).some((m) => m.project === rec.project)) continue;
      seen.add(rec.project);
    }
    next[item.id] = rec;
    for (const dep of rec.deps || []) if (!seen.has(dep)) queue.push({ id: dep });
  }

  const keep = new Set(Object.values(next).map((m) => m.file));
  for (const file of oldFiles) if (!keep.has(file)) await fs.rm(path.join(paths.mods, path.basename(file)), { force: true });
  await writeJson(paths.managed, { game, mods: next });
  return { installed: next, missing };
}

/** Кладёт в mods наш мод и убирает его прежние версии. */
export async function installOwnMod(paths, jar) {
  await fs.mkdir(paths.mods, { recursive: true });
  const name = path.basename(jar);
  for (const f of await fs.readdir(paths.mods)) {
    if (/^cove-visuals-.*\.jar$/.test(f) && f !== name) await fs.rm(path.join(paths.mods, f), { force: true });
  }
  await fs.copyFile(jar, path.join(paths.mods, name));
}

export async function listUserMods(paths) {
  const managed = new Set(Object.values((await readJson(paths.managed))?.mods || {}).map((m) => m.file));
  let files = [];
  try { files = await fs.readdir(paths.mods); } catch { /* папки ещё нет */ }
  return files
    .filter((f) => /\.jar(\.disabled)?$/i.test(f) && !managed.has(f) && !/^cove-visuals-.*\.jar$/.test(f))
    .sort((a, b) => a.localeCompare(b))
    .map((f) => ({ file: f, name: f.replace(/\.jar(\.disabled)?$/i, ''), on: !/\.disabled$/i.test(f) }));
}

export async function toggleUserMod(paths, file) {
  const base = path.basename(file);
  const to = /\.disabled$/i.test(base) ? base.replace(/\.disabled$/i, '') : `${base}.disabled`;
  await fs.rename(path.join(paths.mods, base), path.join(paths.mods, to));
}

export async function addUserMods(paths, files) {
  await fs.mkdir(paths.mods, { recursive: true });
  const added = [];
  for (const f of files) {
    if (!/\.jar$/i.test(f)) continue;
    await fs.copyFile(f, path.join(paths.mods, path.basename(f)));
    added.push(path.basename(f));
  }
  return added;
}
