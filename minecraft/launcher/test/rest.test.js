import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { loginMinecraft, pollToken, refreshToken, requestCode } from '../src/core/auth.js';
import { listGpus, officialJava, preferFastGpu } from '../src/core/gpu.js';
import { loadPlaytime } from '../src/core/playtime.js';
import { DEFAULT_SETTINGS } from '../src/core/config.js';
import { autoRam, makeLogParser, maskSecrets } from '../src/core/launch.js';
import { addOfficialProfile } from '../src/core/official.js';
import { applyVideoPreset, importFrom, mergeOptions } from '../src/core/options.js';
import { applyPreset, normalize, saveVisuals } from '../src/core/visuals.js';
import { FAST, startMock } from './mock.js';

const schema = JSON.parse(await fs.readFile(new URL('../../shared/visuals.json', import.meta.url), 'utf8'));
let m;
before(async () => { m = await startMock(); });
beforeEach(() => Object.assign(m.state, { polls: 0, owned: true, xsts: null, mc403: false, noProfile: false }));
after(() => m.close());
const now = { sleep: async () => {} };

test('вход: код, ожидание, профиль', async () => {
  const code = await requestCode(m.endpoints, 'good');
  assert.equal(code.userCode, 'ABCD-1234');
  const acc = await loginMinecraft(m.endpoints, await pollToken(m.endpoints, 'good', code, now), FAST);
  assert.equal(acc.name, 'CovePlayer');
  assert.equal(acc.refresh, 'R1');
  assert.ok(acc.expires > Date.now());
});

test('вход: понятные ошибки', async () => {
  await assert.rejects(requestCode(m.endpoints, 'bad'), /Client ID/);
  const ms = { access: 'MS', refresh: 'R' };
  m.state.xsts = 2148916233;
  await assert.rejects(loginMinecraft(m.endpoints, ms, FAST), /профиля Xbox/);
  m.state.xsts = null;
  m.state.mc403 = true;
  await assert.rejects(loginMinecraft(m.endpoints, ms, FAST), /не одобрил/);
  m.state.mc403 = false;
  m.state.owned = false;
  await assert.rejects(loginMinecraft(m.endpoints, ms, FAST), /нет Minecraft/);
  m.state.owned = true;
  m.state.noProfile = true;
  await assert.rejects(loginMinecraft(m.endpoints, ms, FAST), /ник ещё не создан/);
});

test('вход: отмена и обновление сессии', async () => {
  const code = await requestCode(m.endpoints, 'good');
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(pollToken(m.endpoints, 'good', code, { ...now, signal: ac.signal }), /отменён/);
  assert.equal((await refreshToken(m.endpoints, 'good', 'R1')).refresh, 'R2');
  await assert.rejects(refreshToken(m.endpoints, 'good', 'OLD'), (e) => e.relogin === true);
});

test('options.txt: меняются только нужные строки', async () => {
  assert.equal(mergeOptions('fov:0.5\nao:true\nkey_x:key.a\n', { ao: 'false', n: '1' }), 'fov:0.5\nao:false\nkey_x:key.a\nn:1\n');
  assert.equal(await applyVideoPreset(m.paths, 'keep'), false);
  await applyVideoPreset(m.paths, 'fps');
  const t = await fs.readFile(m.paths.options, 'utf8');
  assert.match(t, /^lang:ru_ru$/m);
  assert.match(t, /^renderDistance:6$/m);
  assert.match(t, /^graphicsPreset:"custom"$/m);
});

test('импорт из .minecraft не меняет исходную папку', async () => {
  const dir = path.join(m.root, 'official');
  await fs.mkdir(path.join(dir, 'resourcepacks'), { recursive: true });
  await fs.writeFile(path.join(dir, 'options.txt'), 'fov:1\n');
  await fs.writeFile(path.join(dir, 'resourcepacks', 'a.zip'), 'z');
  assert.deepEqual(await importFrom(m.paths, dir), ['настройки', 'ресурспаки']);
  assert.equal(await fs.readFile(path.join(m.paths.game, 'resourcepacks', 'a.zip'), 'utf8'), 'z');
  assert.equal(await fs.readFile(path.join(dir, 'options.txt'), 'utf8'), 'fov:1\n');
});

test('официальный лаунчер: профиль добавлен, чужие целы, есть копия', async () => {
  const dir = path.join(m.root, 'mc');
  const profile = { id: 'fabric-loader-0.18.4-1.21.11' };
  const args = { dir, profile, paths: m.paths, settings: { ...DEFAULT_SETTINGS, ram: 3072 }, icon: 'data:x' };
  await assert.rejects(addOfficialProfile(args), /не найден/);
  await fs.mkdir(dir, { recursive: true });
  const orig = { profiles: { mine: { name: 'My' } }, settings: { a: 1 } };
  await fs.writeFile(path.join(dir, 'launcher_profiles.json'), JSON.stringify(orig));
  await addOfficialProfile(args);
  await addOfficialProfile({ ...args, settings: { ...args.settings, fullscreen: true, jvmArgs: '-Dcove.a=1' } });
  const got = JSON.parse(await fs.readFile(path.join(dir, 'launcher_profiles.json'), 'utf8'));
  assert.deepEqual(got.profiles.mine, { name: 'My' });
  assert.deepEqual(got.settings, { a: 1 });
  assert.equal(got.profiles['cove-visuals'].gameDir, m.paths.game);
  assert.match(got.profiles['cove-visuals'].javaArgs, /-Xmx3072M.* -Dcove\.a=1$/);
  assert.ok(!('resolution' in got.profiles['cove-visuals']), 'в полном экране старый размер окна не остаётся');
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(dir, 'launcher_profiles.json.cove-backup'), 'utf8')), orig);
});

test('визуалы: мусор отбрасывается, клавиши и положение на экране сохраняются', async () => {
  const c = normalize(schema, { theme: { accent: 'red' }, hud: { armor: { x: 5 } }, modules: { hitboxes: { on: false, key: 72, width: 99, color: 'theme2', zzz: 1 }, nope: { on: true } } });
  assert.deepEqual(c.modules.hitboxes, { on: false, key: 72, style: 'box', color: 'theme2', target: '#FF3B3B', width: 5, players: false, eyes: false, hurt: true });
  assert.equal(c.theme.accent, '#5B9BFF');
  assert.ok(!c.modules.nope);
  assert.deepEqual(c.hud, { armor: { x: 5 } });
  for (const p of schema.presets) {
    const r = applyPreset(schema, c, p.id);
    assert.deepEqual(Object.entries(r.modules).filter(([, v]) => v.on).map(([k]) => k).sort(), [...p.on].sort());
    assert.deepEqual(normalize(schema, r), r);
    assert.equal(r.modules.hitboxes.key, 72);
  }
  await saveVisuals(schema, m.paths, c);
  assert.deepEqual(JSON.parse(await fs.readFile(m.paths.visuals, 'utf8')), c);
  // Избранное и музыку ведёт игра: из окна лаунчера они не теряются и не затираются
  const game = { ...c, pins: ['sky'], music: { volume: 40 } };
  await fs.writeFile(m.paths.visuals, JSON.stringify(game));
  await saveVisuals(schema, m.paths, { ...c, pins: ['zoom'] });
  assert.deepEqual(JSON.parse(await fs.readFile(m.paths.visuals, 'utf8')), game);
});

test('журнал: XML разбирается по кускам, токен скрыт', () => {
  const lines = [];
  const p = makeLogParser((l) => lines.push(l));
  const xml = '<log4j:Event logger="a" timestamp="1" level="WARN" thread="Render">\r\n  <log4j:Message><![CDATA[Hello\nWorld]]></log4j:Message>\r\n</log4j:Event>\r\nplain line\n';
  for (const ch of xml.match(/.{1,7}/gs)) p(ch);
  assert.deepEqual(lines, [{ level: 'WARN', text: '[Render] Hello' }, { level: 'WARN', text: 'World' }, { level: 'INFO', text: 'plain line' }]);
  assert.equal(maskSecrets('--accessToken SECRET-TOKEN-123', { token: 'SECRET-TOKEN-123' }), '--accessToken •••');
});

test('память подбирается по компьютеру', () => {
  assert.deepEqual([4, 8, 16, 32].map((g) => autoRam(g * 1024 ** 3)), [2048, 3072, 4096, 6144]);
});

test('визуалы: клавиши и места из файла игры не затираются окном лаунчера', async () => {
  const old = normalize(schema, {});
  await saveVisuals(schema, m.paths, old);
  // Пока окно открыто, в игре назначили клавишу и передвинули броню
  const inGame = normalize(schema, { modules: { zoom: { key: 86 } }, hud: { armor: { x: 0.5, y: 0.2, s: 1.4 } } });
  await fs.writeFile(m.paths.visuals, JSON.stringify(inGame));
  const got = await saveVisuals(schema, m.paths, { ...old, modules: { ...old.modules, sky: { ...old.modules.sky, style: 'storm' } } });
  assert.equal(got.modules.zoom.key, 86);
  assert.equal(got.modules.sky.style, 'storm');
  assert.deepEqual(got.hud, { armor: { x: 0.5, y: 0.2, s: 1.4 } });
});

test('время игры: сегодня, неделя, всего', async () => {
  const now = new Date(2026, 11, 29, 0, 30);
  assert.deepEqual(await loadPlaytime({ playtime: path.join(m.root, 'нет.json') }, now), { today: 0, week: 0, total: 0 });
  const f = path.join(m.root, 'time.json');
  await fs.writeFile(f, JSON.stringify({ total: 9999, days: { '2026-12-29': 60, '2026-12-23': 600, '2026-12-22': 7000 } }));
  assert.deepEqual(await loadPlaytime({ playtime: f }, now), { today: 60, week: 660, total: 9999 });
});

test('видеокарта: свой выбор ставится и убирается, чужой цел', async () => {
  const prefs = { 'B.exe': 'GpuPreference=1;' };
  const run = async (cmd, key, v, p, t, sz, d, val) => {
    if (cmd === 'query') return prefs[p] ? `\r\n${key}\r\n    ${p}    REG_SZ    ${prefs[p]}\r\n` : null;
    if (cmd === 'add') prefs[p] = val; else delete prefs[p];
    return '';
  };
  await preferFastGpu(['A.exe', 'B.exe'], true, run);
  assert.deepEqual(prefs, { 'A.exe': 'GpuPreference=2;', 'B.exe': 'GpuPreference=1;' });
  await preferFastGpu(['A.exe', 'B.exe'], false, run);
  assert.deepEqual(prefs, { 'B.exe': 'GpuPreference=1;' });
  const cards = {
    '0000': '    DriverDesc    REG_SZ    Intel(R) UHD Graphics\r\n    MatchingDeviceId    REG_SZ    PCI\\VEN_8086&DEV_46A3\r\n',
    '0001': '    DriverDesc    REG_SZ    NVIDIA GeForce RTX 3050 6GB Laptop GPU\r\n    MatchingDeviceId    REG_SZ    pci\\ven_10de&dev_25ec&subsys_1\r\n',
    '0002': '    DriverDesc    REG_SZ    NVIDIA GeForce GTX 750\r\n    MatchingDeviceId    REG_SZ    pci\\ven_10de&dev_1381\r\n'
  };
  const list = (present) => listGpus(present, async (_q, key) => cards[key.slice(-4)] ?? null);
  assert.deepEqual(await list([{ vendorId: 0x8086, deviceId: 0x46a3 }, { vendorId: 0x10de, deviceId: 0x25ec }]), ['NVIDIA GeForce RTX 3050 6GB Laptop GPU', 'Intel(R) UHD Graphics']);
  assert.equal((await list([])).length, 3);
  assert.equal(officialJava('java-runtime-delta', 'C:\\mc', { LOCALAPPDATA: 'C:\\L' }).length, 2);
});
