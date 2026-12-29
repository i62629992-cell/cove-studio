// Проверка настоящего окна: node test/e2e.mjs [папка для скриншотов]. В Linux без экрана: xvfb-run -a.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { startMock } from './mock.js';

const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const shots = process.argv[2];
const root = path.resolve(import.meta.dirname, '..');
const m = await startMock();
const mc = path.join(m.root, 'dotminecraft');
await fs.mkdir(mc);
const day = new Date(), today = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
await fs.mkdir(path.dirname(m.paths.playtime), { recursive: true });
await fs.writeFile(m.paths.playtime, JSON.stringify({ total: 138000, days: { [today]: 7500 } }));

const app = await _electron.launch({
  executablePath: path.join(root, 'node_modules/electron/dist/electron'), args: ['--no-sandbox', root],
  env: { ...process.env, COVE_DATA: m.root, COVE_ENDPOINTS: JSON.stringify(m.endpoints), COVE_OFFICIAL: mc, COVE_NO_OPEN: '1', COVE_GPUS: '["NVIDIA GeForce RTX 3050 6GB Laptop GPU","Intel(R) UHD Graphics"]' }
});
const page = await app.firstWindow();
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (c) => { if (c.type() === 'error') errors.push(c.text()); });
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, `${n}.png`) }); };
const tab = (n) => page.getByRole('tab', { name: n, exact: true }).click();
const ok = (t) => console.log('✓', t);

try {
  await page.waitForSelector('#play');
  await page.waitForTimeout(500);
  await shot('1-home');

  assert.match(await page.locator('.stats').innerText(), /2\s*ч\s*5\s*мин[\s\S]*38\s*ч\s*20\s*мин[\s\S]*RTX 3050/);
  ok('время игры и видеокарта на главной');

  await page.click('#play');
  await page.getByText('официального лаунчера Minecraft на компьютере нет').waitFor();
  ok('без официального лаунчера: понятная подсказка');
  await fs.writeFile(path.join(mc, 'launcher_profiles.json'), '{"profiles":{}}');
  await page.click('#play');
  await page.getByText('В официальном лаунчере нажмите').waitFor();
  const prof = JSON.parse(await fs.readFile(path.join(mc, 'launcher_profiles.json'), 'utf8')).profiles['cove-visuals'];
  assert.equal(prof.lastVersionId, 'fabric-loader-0.18.4-1.21.11');
  assert.ok((await fs.readdir(m.paths.mods)).some((f) => f.startsWith('sodium')));
  ok('без аккаунта: моды стоят, профиль в официальном лаунчере');

  await page.getByRole('button', { name: /^Дуэль/ }).click();
  await page.getByText('Набор «Дуэль» включён.').waitFor();
  await tab('Визуалы');
  await page.waitForTimeout(900);
  await shot('2-visuals');
  await page.locator('.mtext', { hasText: 'Хитбоксы' }).click();
  const hb = page.locator('.mod', { hasText: 'Рамка вокруг' });
  await hb.getByRole('slider', { name: 'Толщина' }).fill('4');
  await hb.getByRole('switch', { name: 'Линия глаз' }).click();
  await hb.getByRole('button', { name: 'Свечение' }).click();
  await page.getByRole('button', { name: 'Аметист' }).click();
  await page.waitForTimeout(900);
  const cfg = JSON.parse(await fs.readFile(m.paths.visuals, 'utf8'));
  assert.equal(cfg.modules.hitboxes.width, 4);
  assert.equal(cfg.modules.hitboxes.eyes, true);
  assert.equal(cfg.modules.hitboxes.style, 'glow');
  assert.equal(cfg.modules.sky.style, 'storm');
  assert.equal(cfg.theme.accent, '#9A6BFF');
  ok('визуалы сохраняются в конфиг мода');
  await page.locator('.seg').getByRole('tab', { name: 'Мир' }).click();
  await page.locator('.mtext', { hasText: 'Небо' }).first().click();
  await page.getByRole('group', { name: 'Вид' }).getByRole('button', { name: 'Сияние' }).click();
  await page.waitForTimeout(700);
  await shot('3-visuals-open');

  // Игра поменяла настройки сама: окно подхватывает их, когда к нему возвращаются
  const game = JSON.parse(await fs.readFile(m.paths.visuals, 'utf8'));
  game.modules.sky.style = 'sunset'; game.modules.zoom.key = 86;
  await fs.writeFile(m.paths.visuals, JSON.stringify(game));
  await page.evaluate(() => dispatchEvent(new Event('focus')));
  await page.locator('.skies [aria-pressed=true]', { hasText: 'Закат' }).waitFor();
  ok('правки из игры видны в лаунчере');

  await tab('Моды');
  await page.waitForTimeout(300);
  await shot('4-mods');
  await tab('Настройки');
  await page.waitForTimeout(200);
  await shot('5-settings');

  await page.click('#who');
  await page.getByText('Запускать без официального').click();
  await page.getByRole('textbox', { name: 'Client ID' }).last().fill('good');
  await shot('6-account');
  await page.getByRole('button', { name: 'Войти' }).click();
  await page.getByText('ABCD-1234').waitFor();
  await page.getByText('Вход выполнен: CovePlayer').waitFor({ timeout: 15000 });
  ok('вход по коду');

  await page.getByText('Прятать лаунчер во время игры').waitFor();
  await page.getByRole('switch', { name: 'Прятать лаунчер' }).click();
  await tab('Главная');
  await page.getByRole('button', { name: /Добавить сервер/ }).click();
  await page.getByRole('textbox', { name: 'Адрес сервера' }).fill('play.example.net');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await shot('7-home-in');
  // Поддельная «Java» печатает аргументы и ждёт.
  const java = path.join(m.paths.java, 'java-runtime-delta', 'bin', 'java');
  m.put('/java/bin', '#!/bin/sh\necho "$@"\nsleep 30\n');
  const bin = '#!/bin/sh\necho "ARGS $@"\nexec sleep 30\n';
  await fs.mkdir(path.dirname(java), { recursive: true });
  const { sha } = await import('./mock.js');
  const mf = JSON.parse(m.files.get('/java-manifest.json'));
  mf.files['bin/java'].downloads.raw = { ...m.put('/java/bin2', bin) };
  assert.equal(mf.files['bin/java'].downloads.raw.sha1, sha(bin));
  const all = JSON.parse(m.files.get('/java.json'));
  for (const p of Object.values(all)) p['java-runtime-delta'][0].manifest = m.put('/java-manifest.json', mf);
  m.put('/java.json', all);
  await page.getByRole('button', { name: 'play.example.net', exact: true }).click();
  await page.getByText('Закрыть игру').waitFor({ timeout: 15000 });
  await tab('Журнал');
  await page.locator('#log', { hasText: 'ARGS' }).waitFor();
  const text = await page.locator('#log').innerText();
  assert.match(text, /--quickPlayMultiplayer play\.example\.net/);
  assert.match(text, /--username CovePlayer/);
  assert.ok(!text.includes('SECRET-TOKEN'), 'токен не попал в журнал');
  await shot('8-log');
  await tab('Главная');
  await page.click('#play');
  await page.locator('#play', { hasText: 'Играть' }).waitFor();
  ok('прямой запуск, вход на сервер, остановка, токен скрыт');

  assert.deepEqual(errors, []);
  ok('ошибок в окне нет');
} catch (e) {
  await shot('fail');
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await app.close();
  await m.close();
}
