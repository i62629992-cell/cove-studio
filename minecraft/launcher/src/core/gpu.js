import { execFile } from 'node:child_process';
import path from 'node:path';

const PREFS = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences';
const CARDS = 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}';
const FAST = 'GpuPreference=2;';

const reg = (...args) => new Promise((resolve) => execFile('reg', args, { windowsHide: true, timeout: 8000 }, (e, out) => resolve(e ? null : out)));
const value = (out, name) => new RegExp(`^\\s+${name}\\s+REG_SZ\\s+(.+?)\\s*$`, 'mi').exec(out || '')?.[1];

/**
 * То же, что выбрать «Высокая производительность» для программы в параметрах графики Windows.
 * Чужой выбор для той же программы не трогаем, а убираем только свой.
 */
export async function preferFastGpu(programs, on, run = reg) {
  for (const p of programs) {
    const now = /REG_SZ\s+(.*?)\s*$/m.exec((await run('query', PREFS, '/v', p)) || '')?.[1];
    if (on && !now) await run('add', PREFS, '/v', p, '/t', 'REG_SZ', '/d', FAST, '/f');
    else if (!on && now === FAST) await run('delete', PREFS, '/v', p, '/f');
  }
}

/** Где официальный лаунчер держит Java: версия из Microsoft Store, обычная и папка .minecraft. */
export function officialJava(component, dir, env = process.env) {
  const tail = ['runtime', component, 'windows-x64', component, 'bin', 'javaw.exe'];
  const win = path.win32;
  return [
    env.LOCALAPPDATA && win.join(env.LOCALAPPDATA, 'Packages', 'Microsoft.4297127D64EC6_8wekyb3d8bbwe', 'LocalCache', 'Local', ...tail),
    env['ProgramFiles(x86)'] && win.join(env['ProgramFiles(x86)'], 'Minecraft Launcher', ...tail),
    win.join(dir, ...tail)
  ].filter(Boolean);
}

/** Видеокарты компьютера, самая мощная первая. present: [{vendorId, deviceId}] от Electron, чтобы не показать давно снятую. */
export async function listGpus(present = [], run = reg) {
  const keys = await Promise.all(Array.from({ length: 10 }, (_, i) => run('query', `${CARDS}\\${String(i).padStart(4, '0')}`)));
  const found = [];
  for (const out of keys) {
    const name = value(out, 'DriverDesc');
    const id = /ven_([0-9a-f]{4})&dev_([0-9a-f]{4})/i.exec(value(out, 'MatchingDeviceId') || '');
    if (!name || !id || found.some((g) => g.name === name)) continue;
    found.push({ name, vendor: parseInt(id[1], 16), device: parseInt(id[2], 16) });
  }
  const here = found.filter((g) => present.some((p) => p.vendorId === g.vendor && p.deviceId === g.device));
  const rank = (g) => (g.vendor === 0x10de ? 3 : /\bRX\b|Radeon Pro/i.test(g.name) ? 2 : /\bArc\b/i.test(g.name) ? 1 : 0);
  return (here.length ? here : found).sort((a, b) => rank(b) - rank(a)).map((g) => g.name);
}
