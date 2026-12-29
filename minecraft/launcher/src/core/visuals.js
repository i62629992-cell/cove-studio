import { readJson, writeJson } from './net.js';

const HEX = /^#[0-9A-Fa-f]{6}$/;

function clean(setting, value) {
  switch (setting.type) {
    case 'bool': return typeof value === 'boolean' ? value : setting.def;
    case 'num': return Number.isFinite(value) ? Math.min(setting.max, Math.max(setting.min, value)) : setting.def;
    case 'enum': return setting.options.some(([id]) => id === value) ? value : setting.def;
    case 'color': return value === 'theme' || value === 'theme2' || HEX.test(value) ? value : setting.def;
    default: return setting.def;
  }
}

/** Собирает полный конфиг: неизвестное отбрасывает, недостающее берёт из схемы. */
export function normalize(schema, raw) {
  const out = {
    schema: schema.schema,
    theme: {
      accent: HEX.test(raw?.theme?.accent) ? raw.theme.accent : schema.themes[0].accent,
      accent2: HEX.test(raw?.theme?.accent2) ? raw.theme.accent2 : schema.themes[0].accent2
    },
    modules: {},
    hud: raw?.hud && typeof raw.hud === 'object' ? raw.hud : {}
  };
  // Избранное и музыка настраиваются в игре: лаунчер их не трогает, но и не теряет
  for (const k of ['pins', 'music']) if (raw?.[k] && typeof raw[k] === 'object') out[k] = raw[k];
  for (const m of schema.modules) {
    const r = raw?.modules?.[m.id] || {};
    const o = { on: typeof r.on === 'boolean' ? r.on : m.on };
    if (Number.isInteger(r.key)) o.key = r.key; // клавиша назначается в игре
    for (const s of m.settings) o[s.id] = clean(s, r[s.id]);
    out.modules[m.id] = o;
  }
  return out;
}

export function applyPreset(schema, cfg, id) {
  const p = schema.presets.find((x) => x.id === id);
  if (!p) throw new Error('Такого набора нет.');
  const theme = schema.themes.find((t) => t.id === p.theme) || schema.themes[0];
  const next = normalize(schema, { ...cfg, theme });
  for (const m of schema.modules) next.modules[m.id].on = p.on.includes(m.id);
  for (const [k, v] of Object.entries(p.values)) {
    const [mod, set] = k.split('.');
    next.modules[mod][set] = v;
  }
  return next;
}

export const loadVisuals = async (schema, paths) => normalize(schema, await readJson(paths.visuals));
/** Клавиши и места на экране меняются только в игре, поэтому их берём из файла, а не из окна лаунчера. */
export const saveVisuals = async (schema, paths, cfg) => {
  const n = normalize(schema, cfg);
  const disk = await readJson(paths.visuals);
  if (disk) {
    const d = normalize(schema, disk);
    n.hud = d.hud;
    for (const k of ['pins', 'music']) if (d[k]) n[k] = d[k];
    for (const [id, m] of Object.entries(n.modules)) {
      delete m.key;
      if (d.modules[id].key !== undefined) m.key = d.modules[id].key;
    }
  }
  await writeJson(paths.visuals, n);
  return n;
};
