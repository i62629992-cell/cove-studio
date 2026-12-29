// Сборка для Windows: node scripts/dist.mjs. Работает и на Linux, Wine не нужен.
// Сначала соберите мод: cd ../mod && ./gradlew build
import fs from 'node:fs/promises';
import path from 'node:path';
import { packager } from '@electron/packager';

const root = path.resolve(import.meta.dirname, '..');
const libs = path.join(root, '..', 'mod', 'build', 'libs');
const mods = path.join(root, 'resources', 'mods');

const built = await fs.readdir(libs).catch(() => []);
const jar = built.filter((f) => /^cove-visuals-[\d.]+\.jar$/.test(f)).sort().at(-1);
await fs.mkdir(mods, { recursive: true });
if (jar) {
  for (const f of await fs.readdir(mods)) if (/^cove-visuals-.*\.jar$/.test(f)) await fs.rm(path.join(mods, f));
  await fs.copyFile(path.join(libs, jar), path.join(mods, jar));
}
const own = (await fs.readdir(mods)).find((f) => f.endsWith('.jar'));
if (!own) throw new Error('Мод не собран: выполните ./gradlew build в папке mod.');

const [dir] = await packager({
  dir: root, out: path.join(root, 'dist'), overwrite: true, platform: 'win32', arch: 'x64', asar: true, prune: true,
  name: 'Cove Launcher', executableName: 'Cove Launcher', icon: path.join(root, 'src', 'ui', 'img', 'icon.ico'), appCopyright: 'Cove',
  win32metadata: { CompanyName: 'Cove', FileDescription: 'Cove Launcher', ProductName: 'Cove Launcher' },
  ignore: [/^\/(dist|test|scripts|resources)(\/|$)/, /^\/package-lock\.json$/],
  extraResource: [path.join(root, '..', 'shared', 'visuals.json'), mods]
});
// Языки самого Chromium: оставляем русский и английский
const locales = path.join(dir, 'locales');
for (const f of await fs.readdir(locales)) if (!/^(ru|en-US)\.pak$/.test(f)) await fs.rm(path.join(locales, f));
console.log(dir, own);
