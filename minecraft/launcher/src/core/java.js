import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { ensureFiles, getJson, readJson, safeJoin, writeJson } from './net.js';

const run = promisify(execFile);

export function javaPlatform(platform = process.platform, arch = process.arch) {
  if (platform === 'win32') return { x64: 'windows-x64', ia32: 'windows-x86', arm64: 'windows-arm64' }[arch] || 'windows-x64';
  if (platform === 'darwin') return arch === 'arm64' ? 'mac-os-arm64' : 'mac-os';
  return arch === 'ia32' ? 'linux-i386' : 'linux';
}

export function javaBinary(dir, platform = process.platform) {
  if (platform === 'win32') return path.join(dir, 'bin', 'javaw.exe');
  if (platform === 'darwin') return path.join(dir, 'jre.bundle', 'Contents', 'Home', 'bin', 'java');
  return path.join(dir, 'bin', 'java');
}

export async function javaMajor(bin) {
  // javaw.exe ничего не печатает, спрашиваем у соседнего java.exe.
  const exe = bin.replace(/javaw\.exe$/i, 'java.exe');
  const { stderr, stdout } = await run(exe, ['-version'], { timeout: 20000, windowsHide: true });
  const m = /version "(?:1\.)?(\d+)/.exec(stderr + stdout);
  return m ? Number(m[1]) : 0;
}

/** Ставит ту же Java, что и официальный лаунчер. Отдельно ничего скачивать не нужно. */
export async function installJava(paths, endpoints, component, opts = {}) {
  const dir = path.join(paths.java, component);
  const bin = javaBinary(dir);
  const listFile = path.join(dir, '.cove-files.json');
  let manifest = opts.refresh || opts.deep ? null : await readJson(listFile);
  if (!manifest) {
    const all = await getJson(endpoints.javaManifest, opts.net);
    const entry = all[javaPlatform()]?.[component]?.[0];
    if (!entry) throw new Error('Mojang не выпускает Java для вашей системы. Укажите путь к Java 21 в настройках.');
    manifest = await getJson(entry.manifest.url, opts.net);
  }
  const files = [];
  const links = [];
  for (const [rel, f] of Object.entries(manifest.files)) {
    const full = safeJoin(dir, rel);
    if (f.type === 'directory') await fs.mkdir(full, { recursive: true });
    else if (f.type === 'file') files.push({ ...f.downloads.raw, path: full, executable: f.executable });
    else if (f.type === 'link') links.push([full, f.target]);
  }
  await ensureFiles(files, { ...opts, ...opts.net, stage: 'Java' });
  for (const [full, target] of links) {
    safeJoin(dir, path.relative(dir, path.resolve(path.dirname(full), target)));
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.symlink(target, full).catch((e) => { if (e.code !== 'EEXIST') throw e; });
  }
  await writeJson(listFile, manifest);
  return bin;
}
