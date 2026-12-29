import fs from 'node:fs/promises';
import path from 'node:path';
import { ensureFiles, fileOk, getJson, readJson, safeJoin, writeJson, download } from './net.js';

export function osInfo(platform = process.platform, arch = process.arch) {
  return {
    name: { win32: 'windows', darwin: 'osx' }[platform] || 'linux',
    arch: { x64: 'x86_64', ia32: 'x86', arm64: 'arm64' }[arch] || arch
  };
}

/** Правила Mojang: действует последнее подошедшее правило, без правил разрешено. */
export function allowed(rules, env = osInfo(), features = {}) {
  if (!rules?.length) return true;
  let ok = false;
  for (const r of rules) {
    if (r.os?.name && r.os.name !== env.name) continue;
    if (r.os?.arch && r.os.arch !== env.arch) continue;
    if (r.os?.version) continue; // касается только Windows 10 и флага, который нам не нужен
    if (r.features && !Object.entries(r.features).every(([k, v]) => !!features[k] === v)) continue;
    ok = r.action === 'allow';
  }
  return ok;
}

export function mavenPath(name) {
  const [coords, ext = 'jar'] = name.split('@');
  const [group, artifact, version, classifier] = coords.split(':');
  return `${group.replaceAll('.', '/')}/${artifact}/${version}/${artifact}-${version}${classifier ? `-${classifier}` : ''}.${ext}`;
}

const libKey = (name) => {
  const [group, artifact, , classifier] = name.split('@')[0].split(':');
  return `${group}:${artifact}:${classifier || ''}`;
};

/** Берёт JSON версии из кэша, а если его нет или он битый, скачивает заново. */
export async function loadVersion(paths, endpoints, version, opts = {}) {
  const file = path.join(paths.versions, version, `${version}.json`);
  const cached = await readJson(file);
  if (cached?.libraries && cached.id === version && !opts.refresh) return cached;
  const manifest = await getJson(endpoints.versionManifest, opts.net);
  const entry = manifest.versions.find((v) => v.id === version);
  if (!entry) throw new Error(`Mojang не знает версию ${version}.`);
  await download({ url: entry.url, path: file, sha1: entry.sha1 }, opts.net);
  return readJson(file);
}

export async function loadFabric(paths, endpoints, version, opts = {}) {
  const pin = path.join(paths.versions, 'fabric.json');
  const cached = await readJson(pin);
  let loader = cached?.game === version ? cached.loader : null;
  if (!loader || opts.refresh) {
    const list = await getJson(`${endpoints.fabricMeta}/versions/loader/${version}`, opts.net);
    const best = list.find((x) => x.loader.stable) || list[0];
    if (!best) throw new Error(`Fabric для ${version} не найден.`);
    loader = best.loader.version;
  }
  const id = `fabric-loader-${loader}-${version}`;
  const file = path.join(paths.versions, id, `${id}.json`);
  let profile = await readJson(file);
  if (!profile?.libraries) {
    profile = await getJson(`${endpoints.fabricMeta}/versions/loader/${version}/${loader}/profile/json`, opts.net);
    await writeJson(file, profile);
  }
  await writeJson(pin, { game: version, loader });
  return { loader, profile };
}

export function mergeProfiles(base, child) {
  const libs = new Map();
  for (const l of base.libraries) {
    // У одной библиотеки бывает несколько записей под разные системы.
    const key = libKey(l.name) + JSON.stringify(l.rules || '');
    libs.set(key, l);
  }
  for (const l of child.libraries) {
    const key = libKey(l.name);
    for (const k of [...libs.keys()]) if (k.startsWith(key) && libKey(libs.get(k).name) === key) libs.delete(k);
    libs.set(key, l);
  }
  return {
    ...base,
    id: child.id,
    jarId: base.id,
    mainClass: child.mainClass,
    libraries: [...libs.values()],
    arguments: {
      jvm: [...(base.arguments?.jvm || []), ...(child.arguments?.jvm || [])],
      game: [...(base.arguments?.game || []), ...(child.arguments?.game || [])]
    }
  };
}

export function libraryFiles(profile, librariesDir, env = osInfo()) {
  const out = [];
  for (const lib of profile.libraries) {
    if (!allowed(lib.rules, env)) continue;
    const art = lib.downloads?.artifact;
    if (art) {
      out.push({ url: art.url, path: safeJoin(librariesDir, art.path || mavenPath(lib.name)), size: art.size, sha1: art.sha1 });
    } else if (!lib.downloads) {
      const rel = mavenPath(lib.name);
      const base = (lib.url || 'https://libraries.minecraft.net/').replace(/\/?$/, '/');
      out.push({ url: base + rel, path: safeJoin(librariesDir, rel), size: lib.size, sha1: lib.sha1 });
    }
  }
  return out;
}

export const clientJar = (paths, profile) => path.join(paths.versions, profile.jarId, `${profile.jarId}.jar`);

export async function assetFiles(paths, endpoints, base, opts = {}) {
  const idx = base.assetIndex;
  const file = path.join(paths.assets, 'indexes', `${idx.id}.json`);
  if (!(await fileOk(file, idx, true))) await download({ url: idx.url, path: file, size: idx.size, sha1: idx.sha1 }, opts.net);
  const index = JSON.parse(await fs.readFile(file, 'utf8'));
  return Object.values(index.objects).map(({ hash, size }) => {
    if (!/^[0-9a-f]{40}$/.test(hash)) throw new Error('Список ресурсов игры повреждён.');
    const rel = `${hash.slice(0, 2)}/${hash}`;
    return { url: `${endpoints.assets}/${rel}`, path: path.join(paths.assets, 'objects', rel), size, sha1: hash };
  });
}

export async function installGame(paths, endpoints, profile, base, opts) {
  const files = [
    { ...base.downloads.client, path: clientJar(paths, profile) },
    ...libraryFiles(profile, paths.libraries)
  ];
  const log = base.logging?.client?.file;
  if (log) files.push({ url: log.url, size: log.size, sha1: log.sha1, path: safeJoin(path.join(paths.assets, 'log_configs'), log.id) });
  await ensureFiles(files, { ...opts, ...opts.net, stage: 'Игра и библиотеки' });
  await ensureFiles(await assetFiles(paths, endpoints, base, opts), { ...opts, ...opts.net, stage: 'Ресурсы игры', limit: 24 });
}
