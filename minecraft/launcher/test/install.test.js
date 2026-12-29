import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { installJava, javaBinary } from '../src/core/java.js';
import { addUserMods, installOwnMod, listUserMods, syncMods, toggleUserMod } from '../src/core/mods.js';
import { allowed, installGame, libraryFiles, loadFabric, loadVersion, mavenPath, mergeProfiles } from '../src/core/mojang.js';
import { download, safeJoin } from '../src/core/net.js';
import { buildCommand, splitArgs } from '../src/core/launch.js';
import { DEFAULT_SETTINGS } from '../src/core/config.js';
import { FAST, startMock } from './mock.js';

let m;
before(async () => { m = await startMock(); });
after(() => m.close());
const opts = { net: FAST };
const full = async () => {
  const base = await loadVersion(m.paths, m.endpoints, '1.21.11', opts);
  const { profile } = await loadFabric(m.paths, m.endpoints, '1.21.11', opts);
  return { base, fabric: profile, profile: mergeProfiles(base, profile) };
};

test('ставит игру, повторяет после сбоя и второй раз ничего не качает', async () => {
  m.state.failOnce.add('/client.jar');
  const { base, profile } = await full();
  const seen = [];
  await installGame(m.paths, m.endpoints, profile, base, { ...opts, onProgress: (p) => seen.push(p) });
  assert.equal(await fs.readFile(path.join(m.paths.versions, '1.21.11', '1.21.11.jar'), 'utf8'), 'CLIENT');
  const last = seen.at(-1);
  assert.equal(last.done, last.total);
  const before = m.hits.length;
  await installGame(m.paths, m.endpoints, profile, base, opts);
  assert.equal(m.hits.length, before);
});

test('проверка файлов чинит испорченный файл того же размера', async () => {
  const { base, profile } = await full();
  const jar = path.join(m.paths.versions, '1.21.11', '1.21.11.jar');
  await fs.writeFile(jar, 'BROKEN');
  await installGame(m.paths, m.endpoints, profile, base, { ...opts, deep: true });
  assert.equal(await fs.readFile(jar, 'utf8'), 'CLIENT');
});

test('битая загрузка не остаётся на диске', async () => {
  const f = m.put('/bad.bin', 'hello');
  const dest = path.join(m.root, 'bad.bin');
  await assert.rejects(download({ url: f.url, path: dest, sha1: '0'.repeat(40), size: 5 }, FAST), /повреждён/);
  assert.deepEqual((await fs.readdir(m.root)).filter((x) => x.startsWith('bad')), []);
});

test('берёт стабильный Fabric, и его библиотеки заменяют старые', async () => {
  const { profile } = await full();
  assert.equal(profile.id, 'fabric-loader-0.18.4-1.21.11');
  const asm = profile.libraries.filter((l) => l.name.startsWith('org.ow2.asm:asm:'));
  assert.deepEqual(asm.map((l) => l.name), ['org.ow2.asm:asm:9.9']);
});

test('правила ОС отбирают нужные библиотеки', async () => {
  const { profile } = await full();
  const names = (os) => libraryFiles(profile, '/l', { name: os, arch: 'x86_64' }).map((f) => path.basename(f.path));
  assert.ok(names('windows').includes('lwjgl-win-3.jar') && !names('windows').includes('lwjgl-lin-3.jar'));
  assert.equal(allowed([{ action: 'allow' }, { action: 'disallow', os: { name: 'osx' } }], { name: 'osx', arch: 'arm64' }), false);
  assert.equal(mavenPath('a.b:c:1:natives-windows'), 'a/b/c/1/c-1-natives-windows.jar');
});

test('ставит Java с правами на запуск и ссылками', async () => {
  const bin = await installJava(m.paths, m.endpoints, 'java-runtime-delta', opts);
  assert.equal(bin, javaBinary(path.join(m.paths.java, 'java-runtime-delta')));
  assert.ok((await fs.stat(bin)).mode & 0o100);
  assert.equal(await fs.readFile(path.join(m.paths.java, 'java-runtime-delta', 'legal/b'), 'utf8'), 'text');
  const n = m.hits.length;
  await installJava(m.paths, m.endpoints, 'java-runtime-delta', opts);
  assert.equal(m.hits.length, n, 'второй запуск работает без сети');
});

test('путь из манифеста не может выйти из папки', () => {
  assert.throws(() => safeJoin('/a/b', '../c'));
  assert.throws(() => safeJoin('/a/b', '/etc/passwd'));
  assert.equal(safeJoin('/a/b', 'c/d'), path.resolve('/a/b/c/d'));
});

test('моды: релиз важнее беты, зависимости ставятся, отсутствующие называются', async () => {
  const r = await syncMods(m.paths, m.endpoints, '1.21.11', { sodium: true, modmenu: true, lithium: true }, opts);
  assert.deepEqual((await fs.readdir(m.paths.mods)).sort(), ['fabric-api-0.139.jar', 'modmenu-17.jar', 'placeholder-2.jar', 'sodium-0.8.jar']);
  assert.deepEqual(r.missing, ['Lithium']);
});

test('моды: выключение и обновление убирают только своё', async () => {
  await fs.writeFile(path.join(m.paths.mods, 'my-mod.jar'), 'mine');
  m.mod('sodium', 'SOD', [{ v: '0.8.1', date: '2026-03-01', deps: ['FAPI'] }]);
  await syncMods(m.paths, m.endpoints, '1.21.11', { sodium: true }, { ...opts, refresh: true });
  assert.deepEqual((await fs.readdir(m.paths.mods)).sort(), ['fabric-api-0.139.jar', 'my-mod.jar', 'sodium-0.8.1.jar']);
});

test('моды: без сети остаётся установленное', async () => {
  const r = await syncMods(m.paths, { ...m.endpoints, modrinth: 'http://127.0.0.1:1' }, '1.21.11', { sodium: true }, { ...opts, refresh: true });
  assert.equal(r.installed.sodium.version, '0.8.1');
});

test('свои моды: добавить, выключить, наш мод обновляется', async () => {
  const src = path.join(m.root, 'extra.jar');
  await fs.writeFile(src, 'x');
  assert.deepEqual(await addUserMods(m.paths, [src, path.join(m.root, 'nope.txt')]), ['extra.jar']);
  await toggleUserMod(m.paths, 'extra.jar');
  await fs.writeFile(path.join(m.paths.mods, 'cove-visuals-0.9.jar'), 'old');
  const own = path.join(m.root, 'cove-visuals-1.0.0.jar');
  await fs.writeFile(own, 'new');
  await installOwnMod(m.paths, own);
  const all = await fs.readdir(m.paths.mods);
  assert.ok(all.includes('cove-visuals-1.0.0.jar') && !all.includes('cove-visuals-0.9.jar'));
  assert.deepEqual((await listUserMods(m.paths)).map((x) => [x.name, x.on]), [['extra', false], ['my-mod', true]]);
});

test('команда запуска: всё подставлено, лишних режимов нет', async () => {
  const { profile } = await full();
  const account = { name: 'CovePlayer', uuid: 'u', token: 'TOKEN' };
  const make = (over, server) => buildCommand({ paths: m.paths, profile, account, server, settings: { ...DEFAULT_SETTINGS, ram: 4096, ...over }, env: { name: 'windows', arch: 'x86_64' } });
  const a = make({}, 'play.example.net:25565');
  assert.ok(!a.some((x) => x.includes('${')), a.join(' '));
  assert.ok(a.includes('-Xmx4096M') && a.includes('-DFabricMcEmu= net.minecraft.client.main.Main '));
  assert.ok(!a.includes('--demo') && !a.includes('-XstartOnFirstThread'));
  assert.equal(a[a.indexOf('--quickPlayMultiplayer') + 1], 'play.example.net:25565');
  assert.ok(a[a.indexOf('-cp') + 1].includes(';'));
  assert.ok(a.indexOf('net.fabricmc.loader.impl.launch.knot.KnotClient') < a.indexOf('--username'));
  const f = make({ fullscreen: true, jvmArgs: '-Da="1 2" -Db=3' });
  assert.ok(f.includes('--fullscreen') && !f.includes('--width') && !f.includes('--quickPlayMultiplayer'));
  assert.deepEqual(splitArgs('-A "b c" \'d e\''), ['-A', 'b c', 'd e']);
});
