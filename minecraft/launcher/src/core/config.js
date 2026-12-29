// Версия игры и адреса. Всё, что может понадобиться поменять, собрано здесь.
export const GAME_VERSION = '1.21.11';

export const DEFAULT_ENDPOINTS = {
  versionManifest: 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
  javaManifest: 'https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json',
  assets: 'https://resources.download.minecraft.net',
  fabricMeta: 'https://meta.fabricmc.net/v2',
  modrinth: 'https://api.modrinth.com/v2',
  msLogin: 'https://login.microsoftonline.com/consumers/oauth2/v2.0',
  xbl: 'https://user.auth.xboxlive.com/user/authenticate',
  xsts: 'https://xsts.auth.xboxlive.com/xsts/authorize',
  mcServices: 'https://api.minecraftservices.com'
};

// Моды для FPS. Версии под игру подбираются через Modrinth во время установки.
export const FPS_MODS = [
  { slug: 'fabric-api', name: 'Fabric API', desc: 'Нужен для визуалов', required: true },
  { slug: 'sodium', name: 'Sodium', desc: 'Новый движок отрисовки, главный прирост FPS', on: true },
  { slug: 'lithium', name: 'Lithium', desc: 'Ускоряет логику игры и мобов', on: true },
  { slug: 'immediatelyfast', name: 'ImmediatelyFast', desc: 'Быстрее интерфейс, текст и сущности', on: true },
  { slug: 'entityculling', name: 'Entity Culling', desc: 'Не рисует сущности за стенами', on: true },
  { slug: 'ferrite-core', name: 'FerriteCore', desc: 'Меньше расход памяти', on: true },
  { slug: 'moreculling', name: 'More Culling', desc: 'Не рисует скрытые грани листвы и блоков', on: false },
  { slug: 'dynamic-fps', name: 'Dynamic FPS', desc: 'Снижает нагрузку, когда игра свёрнута', on: true },
  { slug: 'modmenu', name: 'Mod Menu', desc: 'Список модов в главном меню', on: true },
  { slug: 'iris', name: 'Iris', desc: 'Шейдеры. FPS ниже, картинка красивее', on: false }
];

export const DEFAULT_SETTINGS = {
  ram: 0, // 0 = подобрать по памяти компьютера
  javaPath: '',
  jvmArgs: '',
  gc: 'g1',
  width: 1280,
  height: 720,
  fullscreen: false,
  priority: true,
  discreteGpu: true,
  hideOnPlay: true,
  videoPreset: 'balance', // ставится один раз при первой установке, потом становится 'keep'
  clientId: '',
  mods: Object.fromEntries(FPS_MODS.map((m) => [m.slug, !!(m.required || m.on)])),
  servers: []
};
