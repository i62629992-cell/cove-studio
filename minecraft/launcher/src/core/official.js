import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GC_FLAGS, autoRam, splitArgs } from './launch.js';
import { readJson, writeJson } from './net.js';

const FILES = ['launcher_profiles.json', 'launcher_profiles_microsoft_store.json'];

/**
 * Добавляет профиль Cove в официальный лаунчер. Вход в аккаунт остаётся на нём.
 * Чужие профили не меняются, перед первой правкой делается копия файла.
 */
export async function addOfficialProfile({ dir, profile, paths, settings, icon }) {
  const found = [];
  for (const f of FILES) if (await readJson(path.join(dir, f))) found.push(f);
  if (!found.length) throw Object.assign(new Error('Официальный лаунчер не найден.'), { code: 'NO_OFFICIAL' });
  await writeJson(path.join(dir, 'versions', profile.id, `${profile.id}.json`), profile);
  const ram = settings.ram || autoRam();
  for (const f of found) {
    const file = path.join(dir, f);
    const data = await readJson(file);
    const backup = `${file}.cove-backup`;
    await fs.copyFile(file, backup, fs.constants.COPYFILE_EXCL).catch((e) => { if (e.code !== 'EEXIST') throw e; });
    data.profiles ??= {};
    const now = new Date().toISOString();
    const { resolution: _r, javaDir: _j, ...old } = data.profiles['cove-visuals'] || {};
    data.profiles['cove-visuals'] = {
      ...old,
      name: 'Cove 1.21.11',
      type: 'custom',
      created: old.created || now,
      lastUsed: now, // официальный лаунчер открывает последний использованный профиль
      lastVersionId: profile.id,
      gameDir: paths.game,
      javaArgs: [`-Xmx${ram}M`, ...(GC_FLAGS[settings.gc] || []), ...splitArgs(settings.jvmArgs)].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' '),
      ...(settings.javaPath ? { javaDir: settings.javaPath } : {}),
      ...(settings.fullscreen ? {} : { resolution: { width: settings.width, height: settings.height } }),
      ...(icon ? { icon } : {})
    };
    await writeJson(file, data);
  }
  return found;
}

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

export async function officialLauncherCommand(platform = process.platform, env = process.env) {
  if (platform === 'win32') {
    for (const root of [env['ProgramFiles(x86)'], env.ProgramFiles].filter(Boolean)) {
      const exe = path.join(root, 'Minecraft Launcher', 'MinecraftLauncher.exe');
      if (await exists(exe)) return [exe, []];
    }
    return ['explorer.exe', ['shell:AppsFolder\\Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft']];
  }
  if (platform === 'darwin') return ['open', ['-a', 'Minecraft']];
  return ['minecraft-launcher', []];
}

export async function openOfficialLauncher() {
  const [cmd, args] = await officialLauncherCommand();
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => resolve(false));
    child.on('spawn', () => { child.unref(); resolve(true); });
  });
}
