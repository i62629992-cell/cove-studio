import os from 'node:os';
import path from 'node:path';

/** Все папки лаунчера. Игра живёт отдельно и не трогает ваш обычный .minecraft. */
export function makePaths(root) {
  return {
    root,
    versions: path.join(root, 'versions'),
    libraries: path.join(root, 'libraries'),
    assets: path.join(root, 'assets'),
    java: path.join(root, 'java'),
    game: path.join(root, 'game'),
    mods: path.join(root, 'game', 'mods'),
    visuals: path.join(root, 'game', 'config', 'cove-visuals.json'),
    playtime: path.join(root, 'game', 'config', 'cove-playtime.json'),
    options: path.join(root, 'game', 'options.txt'),
    managed: path.join(root, 'managed-mods.json'),
    settings: path.join(root, 'settings.json'),
    account: path.join(root, 'account.bin')
  };
}

export function officialMinecraftDir(platform = process.platform, env = process.env, home = os.homedir()) {
  if (platform === 'win32') return path.join(env.APPDATA || path.join(home, 'AppData', 'Roaming'), '.minecraft');
  if (platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'minecraft');
  return path.join(home, '.minecraft');
}
