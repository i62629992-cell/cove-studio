import fs from 'node:fs/promises';
import path from 'node:path';

// Настройки видео 1.21.11. Меняются только перечисленные строки, остальное остаётся вашим.
// Без graphicsPreset "custom" игра при запуске вернёт свой готовый набор графики и сотрёт наши значения.
export const VIDEO_PRESETS = {
  keep: null,
  fps: {
    graphicsPreset: '"custom"', renderDistance: '6', simulationDistance: '5', entityDistanceScaling: '0.75', maxFps: '260', enableVsync: 'false',
    renderClouds: '"false"', particles: '2', entityShadows: 'false', biomeBlendRadius: '0', mipmapLevels: '0', ao: 'false',
    menuBackgroundBlurriness: '0', cutoutLeaves: 'false', improvedTransparency: 'false', weatherRadius: '3', vignette: 'false',
    chunkSectionFadeInTime: '0.0', maxAnisotropyBit: '1', textureFiltering: '0'
  },
  balance: {
    graphicsPreset: '"custom"', renderDistance: '10', simulationDistance: '6', entityDistanceScaling: '1.0', maxFps: '260', enableVsync: 'false',
    renderClouds: '"fast"', particles: '1', entityShadows: 'false', biomeBlendRadius: '1', mipmapLevels: '2', ao: 'true',
    menuBackgroundBlurriness: '3', cutoutLeaves: 'true', improvedTransparency: 'false', weatherRadius: '5', textureFiltering: '0'
  },
  beauty: {
    graphicsPreset: '"custom"', renderDistance: '16', simulationDistance: '8', entityDistanceScaling: '1.0', maxFps: '260', enableVsync: 'false',
    renderClouds: '"true"', particles: '0', entityShadows: 'true', biomeBlendRadius: '2', mipmapLevels: '4', ao: 'true',
    menuBackgroundBlurriness: '5', cutoutLeaves: 'true', improvedTransparency: 'true', weatherRadius: '10'
  }
};

/** Версия данных Minecraft 1.21.11, поле world_version в version.json внутри игры. */
const DATA_VERSION = '4671';

export function mergeOptions(text, patch) {
  const left = { ...patch };
  const lines = text.split(/\r?\n/).filter((l) => l.length);
  const out = lines.map((l) => {
    const key = l.slice(0, l.indexOf(':'));
    if (!(key in left)) return l;
    const v = left[key];
    delete left[key];
    return `${key}:${v}`;
  });
  for (const [k, v] of Object.entries(left)) out.push(`${k}:${v}`);
  return `${out.join('\n')}\n`;
}

export async function applyVideoPreset(paths, id) {
  const preset = VIDEO_PRESETS[id];
  if (!preset) return false;
  let text = '';
  try { text = await fs.readFile(paths.options, 'utf8'); } catch { /* первый запуск */ }
  await fs.mkdir(path.dirname(paths.options), { recursive: true });
  // Без языка игра впервые откроется на английском. Без версии примет файл за старый и переделает часть настроек.
  const extra = text ? {} : { version: DATA_VERSION, lang: 'ru_ru' };
  await fs.writeFile(paths.options, mergeOptions(text, { ...extra, ...preset }));
  return true;
}

/** Полный экран игра хранит в своих настройках: так он работает и через официальный лаунчер. */
export async function setFullscreen(paths, on) {
  let text = '';
  try { text = await fs.readFile(paths.options, 'utf8'); } catch { return; }
  if (new RegExp(`^fullscreen:${on}\\r?$`, 'm').test(text)) return;
  await fs.writeFile(paths.options, mergeOptions(text, { fullscreen: String(on) }));
}

/** Переносит из обычного .minecraft управление, серверы и ресурспаки. Сам .minecraft не меняется. */
export async function importFrom(paths, dir) {
  const got = [];
  await fs.mkdir(paths.game, { recursive: true });
  for (const [name, label] of [['options.txt', 'настройки'], ['servers.dat', 'серверы'], ['resourcepacks', 'ресурспаки']]) {
    try {
      await fs.cp(path.join(dir, name), path.join(paths.game, name), { recursive: true, force: true });
      got.push(label);
    } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  return got;
}
