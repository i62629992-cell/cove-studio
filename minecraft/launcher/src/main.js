import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrowserWindow, Menu, app, clipboard, dialog, ipcMain, net, safeStorage, shell } from 'electron';
import { loginMinecraft, pollToken, refreshToken, requestCode } from './core/auth.js';
import { DEFAULT_ENDPOINTS, DEFAULT_SETTINGS, FPS_MODS, GAME_VERSION } from './core/config.js';
import { listGpus, officialJava, preferFastGpu } from './core/gpu.js';
import { installJava, javaBinary, javaMajor } from './core/java.js';
import { autoRam, buildCommand, maskSecrets, start } from './core/launch.js';
import { addUserMods, installOwnMod, listUserMods, syncMods, toggleUserMod } from './core/mods.js';
import { installGame, loadFabric, loadVersion, mergeProfiles } from './core/mojang.js';
import { readJson, setFetch, writeJson } from './core/net.js';
import { addOfficialProfile, openOfficialLauncher } from './core/official.js';
import { VIDEO_PRESETS, applyVideoPreset, importFrom, setFullscreen } from './core/options.js';
import { makePaths, officialMinecraftDir } from './core/paths.js';
import { loadPlaytime } from './core/playtime.js';
import { applyPreset, loadVisuals, saveVisuals } from './core/visuals.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const dev = !app.isPackaged;
const res = (...p) => (dev ? path.join(HERE, '..', 'resources', ...p) : path.join(process.resourcesPath, ...p));

// Подмена папки и серверов работает только в режиме разработки, для тестов.
if (dev && process.env.COVE_DATA) app.setPath('userData', path.join(process.env.COVE_DATA, 'electron'));
const endpoints = { ...DEFAULT_ENDPOINTS, ...(dev && process.env.COVE_ENDPOINTS ? JSON.parse(process.env.COVE_ENDPOINTS) : {}) };
const paths = makePaths(dev && process.env.COVE_DATA ? process.env.COVE_DATA : path.join(app.getPath('userData'), 'data'));
const officialDir = (dev && process.env.COVE_OFFICIAL) || officialMinecraftDir();
const schema = JSON.parse(await fs.readFile(dev ? path.join(HERE, '..', '..', 'shared', 'visuals.json') : res('visuals.json'), 'utf8'));

let win;
let settings;
let account = null;
let game = null;
let busy = null;
let login = null;
const logs = [];

const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };
let logTimer = null;
let logQueue = [];
function log(line) {
  const l = { level: line.level, text: maskSecrets(line.text, account) };
  logs.push(l);
  if (logs.length > 4000) logs.splice(0, 1000);
  logQueue.push(l);
  logTimer ??= setTimeout(() => { send('log', logQueue); logQueue = []; logTimer = null; }, 100);
}

async function loadAccount() {
  try {
    if (safeStorage.isEncryptionAvailable()) account = JSON.parse(safeStorage.decryptString(await fs.readFile(paths.account)));
  } catch { account = null; }
}
async function saveAccount() {
  if (!account) return fs.rm(paths.account, { force: true });
  if (safeStorage.isEncryptionAvailable()) {
    await fs.mkdir(paths.root, { recursive: true });
    await fs.writeFile(paths.account, safeStorage.encryptString(JSON.stringify(account)));
  }
}
const publicAccount = () => account && { name: account.name, uuid: account.uuid };

async function ownModJar() {
  try {
    const f = (await fs.readdir(res('mods'))).filter((x) => /^cove-visuals-.*\.jar$/.test(x)).sort().at(-1);
    return f ? res('mods', f) : null;
  } catch { return null; }
}

/** Одна долгая работа за раз. Кнопка «Отмена» прерывает её через signal. */
async function exclusive(fn) {
  if (busy) throw new Error('Дождитесь конца установки.');
  busy = new AbortController();
  send('busy', true);
  try {
    return await fn(busy.signal);
  } catch (e) {
    if (busy.signal.aborted) return { canceled: true };
    throw e;
  } finally {
    busy = null;
    send('busy', false);
    send('progress', null);
  }
}

async function prepare(signal, { deep = false, refresh = false, forOfficial = false } = {}) {
  const opts = { signal, deep, refresh, net: {}, onProgress: (p) => send('progress', p) };
  send('progress', { stage: 'Проверяю файлы' });
  const base = await loadVersion(paths, endpoints, GAME_VERSION, opts);
  const { loader, profile: fabric } = await loadFabric(paths, endpoints, GAME_VERSION, opts);
  const profile = mergeProfiles(base, fabric);
  let java = null;
  if (!forOfficial) {
    if (settings.javaPath) {
      const major = await javaMajor(settings.javaPath).catch(() => 0);
      if (major < base.javaVersion.majorVersion) throw new Error(`В настройках указана ${major ? `Java ${major}` : 'нерабочая Java'}, а нужна ${base.javaVersion.majorVersion}. Очистите поле, и лаунчер поставит нужную сам.`);
      java = settings.javaPath;
    } else {
      java = await installJava(paths, endpoints, base.javaVersion.component, opts);
    }
    await installGame(paths, endpoints, profile, base, opts);
  }
  const { missing } = await syncMods(paths, endpoints, GAME_VERSION, settings.mods, opts);
  const own = await ownModJar();
  if (own) await installOwnMod(paths, own);
  else log({ level: 'WARN', text: 'Мод Cove Visuals не найден в сборке лаунчера.' });
  await saveVisuals(schema, paths, await loadVisuals(schema, paths));
  if (settings.videoPreset !== 'keep') {
    // Профиль видео применяется один раз, дальше настройки в игре снова ваши.
    await applyVideoPreset(paths, settings.videoPreset);
    settings.videoPreset = 'keep';
    await writeJson(paths.settings, settings);
    send('settings', settings);
  }
  if (settings.fullscreen) await setFullscreen(paths, true);
  if (missing.length) send('toast', { kind: 'warn', text: `Пока нет версии для ${GAME_VERSION}: ${missing.join(', ')}` });
  return { profile, fabric, loader, java, component: base.javaVersion.component };
}

const setFastGpu = (programs) => process.platform === 'win32' && preferFastGpu(programs, settings.discreteGpu);

async function playDirect(signal, server) {
  if (account.expires < Date.now()) {
    send('progress', { stage: 'Обновляю вход' });
    try {
      account = await loginMinecraft(endpoints, await refreshToken(endpoints, settings.clientId, account.refresh));
      await saveAccount();
    } catch (e) {
      if (e.relogin) { account = null; await saveAccount(); send('account', null); throw e; }
      // Нет сети: одиночная игра всё равно запустится.
      log({ level: 'WARN', text: `Вход не обновлён: ${e.message}` });
    }
  }
  const { profile, java } = await prepare(signal);
  signal.throwIfAborted();
  await setFastGpu([java]);
  const args = buildCommand({ paths, profile, account, settings, server });
  log({ level: 'INFO', text: `Запуск: ${path.basename(java)} ${args.filter((a) => a.length < 300).join(' ')}` });
  const child = start({
    java, args, cwd: paths.game, priority: settings.priority, onLine: log,
    onExit: async (code, err) => {
      const stopped = game?.stopped;
      game = null;
      send('game', false);
      if (win && !win.isVisible()) win.show();
      if (stopped || code === 0) return;
      if (err) log({ level: 'ERROR', text: err.message });
      send('crash', { code, report: await lastCrash() });
    }
  });
  game = { child, startedAt: Date.now(), stopped: false };
  send('game', true);
  if (settings.hideOnPlay) win.hide();
  return { started: true };
}

async function lastCrash() {
  const dir = path.join(paths.game, 'crash-reports');
  try {
    const list = await Promise.all((await fs.readdir(dir)).map(async (f) => ({ f, t: (await fs.stat(path.join(dir, f))).mtimeMs })));
    const top = list.sort((a, b) => b.t - a.t)[0];
    return top && game === null && Date.now() - top.t < 120000 ? path.join(dir, top.f) : null;
  } catch { return null; }
}

let gpuList = null;
const gpus = () => (gpuList ??= (async () => {
  if (dev && process.env.COVE_GPUS) return JSON.parse(process.env.COVE_GPUS);
  if (process.platform !== 'win32') return [];
  const info = await app.getGPUInfo('basic').catch(() => null);
  return listGpus(info?.gpuDevice).catch(() => []);
})());

const isServer = (s) => typeof s === 'string' && /^[\p{L}\p{N}.-]{1,253}(:\d{1,5})?$/u.test(s);

const api = {
  state: async () => ({
    version: GAME_VERSION, appVersion: app.getVersion(), schema, settings, fpsMods: FPS_MODS, autoRam: autoRam(), platform: process.platform,
    totalRam: Math.round((await import('node:os')).totalmem() / 1024 ** 2), account: publicAccount(), game: !!game, busy: !!busy,
    videoPresets: Object.keys(VIDEO_PRESETS), visuals: await loadVisuals(schema, paths), playtime: await loadPlaytime(paths), gpus: await gpus(), hasMod: !!(await ownModJar()),
    installed: await readJson(paths.managed), loader: (await readJson(path.join(paths.versions, 'fabric.json')))?.loader || null, logs: logs.slice(-1500)
  }),
  play: (server) => {
    if (game) throw new Error('Игра уже запущена.');
    if (server != null && !isServer(server)) throw new Error('Адрес сервера выглядит неправильно.');
    return exclusive(async (signal) => {
      if (account) return playDirect(signal, server);
      const { fabric, component } = await prepare(signal, { forOfficial: true });
      signal.throwIfAborted();
      const icon = `data:image/png;base64,${(await fs.readFile(path.join(HERE, 'ui', 'img', 'icon-128.png'))).toString('base64')}`;
      try {
        await addOfficialProfile({ dir: officialDir, profile: fabric, paths, settings, icon });
      } catch (e) {
        if (e.code === 'NO_OFFICIAL') return { noOfficial: true };
        throw e;
      }
      await setFastGpu(officialJava(component, officialDir));
      const opened = process.env.COVE_NO_OPEN && dev ? true : await openOfficialLauncher();
      return { official: true, opened };
    });
  },
  fresh: async () => ({ visuals: await loadVisuals(schema, paths), playtime: await loadPlaytime(paths) }),
  cancel: () => { busy?.abort(new Error('Отменено')); },
  stop: () => { if (game) { game.stopped = true; game.child.kill(); } },
  repair: () => exclusive(async (signal) => { await prepare(signal, { deep: true, refresh: true }); return { ok: true }; }),
  updateMods: () => exclusive(async (signal) => {
    const r = await syncMods(paths, endpoints, GAME_VERSION, settings.mods, { signal, refresh: true, net: {}, onProgress: (p) => send('progress', p) });
    return { ok: true, installed: await readJson(paths.managed), missing: r.missing };
  }),
  saveSettings: async (patch) => {
    for (const k of Object.keys(patch)) if (!(k in DEFAULT_SETTINGS)) throw new Error('Неизвестная настройка.');
    if (patch.servers && !patch.servers.every(isServer)) throw new Error('Адрес сервера выглядит неправильно.');
    settings = { ...settings, ...patch };
    if ('fullscreen' in patch) await setFullscreen(paths, settings.fullscreen);
    await writeJson(paths.settings, settings);
    return settings;
  },
  saveVisuals: (cfg) => saveVisuals(schema, paths, cfg),
  preset: async (id) => saveVisuals(schema, paths, applyPreset(schema, await loadVisuals(schema, paths), id)),
  userMods: () => listUserMods(paths),
  toggleMod: async (file) => { await toggleUserMod(paths, file); return listUserMods(paths); },
  removeMod: async (file) => { await shell.trashItem(path.join(paths.mods, path.basename(file))); return listUserMods(paths); },
  addMods: async (files) => {
    let list = files;
    if (!list) {
      const r = await dialog.showOpenDialog(win, { title: 'Добавить моды', filters: [{ name: 'Моды Fabric', extensions: ['jar'] }], properties: ['openFile', 'multiSelections'] });
      if (r.canceled) return null;
      list = r.filePaths;
    }
    return { added: await addUserMods(paths, list), mods: await listUserMods(paths) };
  },
  pickJava: async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Где лежит Java', properties: ['openFile'] });
    return r.canceled ? null : r.filePaths[0];
  },
  importOfficial: async () => {
    const got = await importFrom(paths, officialDir);
    if (!got.length) throw new Error('В обычном .minecraft ничего не нашлось.');
    return got;
  },
  openFolder: async (which) => {
    const dir = { game: paths.game, mods: paths.mods, packs: path.join(paths.game, 'resourcepacks'), shots: path.join(paths.game, 'screenshots') }[which];
    if (!dir) throw new Error('Неизвестная папка.');
    await fs.mkdir(dir, { recursive: true });
    await shell.openPath(dir);
  },
  openReport: async () => { const f = await lastCrash(); if (f) await shell.openPath(f); },
  copyLog: () => clipboard.writeText(logs.map((l) => l.text).join('\n')),
  loginStart: async () => {
    if (!settings.clientId) throw new Error('Сначала укажите Client ID.');
    login?.abort();
    const ac = new AbortController();
    login = ac;
    const code = await requestCode(endpoints, settings.clientId);
    pollToken(endpoints, settings.clientId, code, { signal: ac.signal })
      .then((ms) => loginMinecraft(endpoints, ms))
      .then(async (acc) => { if (ac.signal.aborted) return; account = acc; await saveAccount(); send('account', publicAccount()); })
      .catch((e) => { if (!ac.signal.aborted) send('loginError', e.message); });
    clipboard.writeText(code.userCode);
    return { userCode: code.userCode, url: code.url };
  },
  openDownload: () => shell.openExternal('https://www.minecraft.net/download'),
  loginCancel: () => { login?.abort(); login = null; },
  loginOpen: (url) => { if (/^https:\/\/(www\.|login\.)?microsoft(online)?\.com\//.test(url)) shell.openExternal(url); },
  logout: async () => { account = null; await saveAccount(); },
  window: (cmd) => { if (cmd === 'min') win.minimize(); else if (cmd === 'max') win.isMaximized() ? win.unmaximize() : win.maximize(); else if (cmd === 'close') win.close(); }
};

ipcMain.handle('call', async (e, name, ...args) => {
  if (e.senderFrame !== win?.webContents.mainFrame || !Object.hasOwn(api, name)) return { error: 'Неизвестная команда.' };
  try { return { value: await api[name](...args) }; } catch (err) {
    log({ level: 'ERROR', text: `${name}: ${err.message}` });
    return { error: err.message || 'Что-то пошло не так.' };
  }
});

app.commandLine.appendSwitch('disable-component-update');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

// Ждать готовности прямо в корне модуля нельзя: Electron сам ждёт, пока модуль загрузится.
async function boot() {
  setFetch((url, init) => net.fetch(url, init));
  Menu.setApplicationMenu(null);
  const saved = (await readJson(paths.settings)) || {};
  settings = { ...DEFAULT_SETTINGS, ...Object.fromEntries(Object.entries(saved).filter(([k]) => k in DEFAULT_SETTINGS)), mods: { ...DEFAULT_SETTINGS.mods, ...saved.mods } };
  await loadAccount();
  win = new BrowserWindow({
    width: 1120, height: 720, minWidth: 940, minHeight: 620, frame: false, show: false, backgroundColor: '#060b18', icon: path.join(HERE, 'ui', 'img', 'icon.png'),
    webPreferences: { preload: path.join(HERE, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  win.on('close', (e) => { if (game && !win.isVisible()) return; if (game) { e.preventDefault(); win.hide(); } });
  await win.loadFile(path.join(HERE, 'ui', 'index.html'));
}
app.whenReady().then(boot);
