import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { allowed, clientJar, libraryFiles, osInfo } from './mojang.js';

/** Сколько памяти дать игре: больше 8 ГБ не ускоряет, а паузы сборщика растут. */
export function autoRam(totalBytes = os.totalmem()) {
  const gb = totalBytes / 1024 ** 3;
  if (gb >= 30) return 6144;
  if (gb >= 15) return 4096;
  if (gb >= 7.5) return 3072;
  return 2048;
}

export const GC_FLAGS = {
  g1: [
    '-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC', '-XX:MaxGCPauseMillis=37', '-XX:G1NewSizePercent=20',
    '-XX:G1ReservePercent=20', '-XX:G1HeapRegionSize=16M', '-XX:+ParallelRefProcEnabled', '-XX:+PerfDisableSharedMem'
  ],
  zgc: ['-XX:+UseZGC', '-XX:+ZGenerational'],
  none: []
};

/** Делит строку аргументов по пробелам, уважая кавычки. */
export function splitArgs(s) {
  return [...(s || '').matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

export function buildCommand({ paths, profile, account, settings, server, env = osInfo() }) {
  const sep = env.name === 'windows' ? ';' : ':';
  const classpath = [...new Set([...libraryFiles(profile, paths.libraries, env).map((f) => f.path), clientJar(paths, profile)])].join(sep);
  const vars = {
    auth_player_name: account.name,
    version_name: profile.id,
    game_directory: paths.game,
    assets_root: paths.assets,
    assets_index_name: profile.assetIndex.id,
    auth_uuid: account.uuid,
    auth_access_token: account.token || '0',
    clientid: '',
    auth_xuid: account.xuid || '',
    user_type: 'msa',
    version_type: 'Cove',
    resolution_width: String(settings.width),
    resolution_height: String(settings.height),
    natives_directory: path.join(paths.root, 'natives'),
    launcher_name: 'CoveLauncher',
    launcher_version: '1.0',
    classpath,
    classpath_separator: sep,
    library_directory: paths.libraries,
    quickPlayMultiplayer: server || ''
  };
  const features = {
    has_custom_resolution: !settings.fullscreen,
    has_quick_plays_support: false,
    is_quick_play_multiplayer: !!server
  };
  const expand = (list) => list
    .flatMap((a) => (typeof a === 'string' ? a : allowed(a.rules, env, features) ? a.value : []))
    .map((a) => a.replace(/\$\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)));

  const ram = settings.ram || autoRam();
  const jvm = [`-Xms${Math.min(ram, 1024)}M`, `-Xmx${ram}M`, ...(GC_FLAGS[settings.gc] || []), ...expand(profile.arguments.jvm)];
  const log = profile.logging?.client;
  if (log?.file) jvm.push(log.argument.replace('${path}', path.join(paths.assets, 'log_configs', log.file.id)));
  jvm.push(...splitArgs(settings.jvmArgs));
  const game = expand(profile.arguments.game);
  if (settings.fullscreen) game.push('--fullscreen');
  return [...jvm, profile.mainClass, ...game];
}

/** Убирает токен входа из всего, что попадает в журнал. */
export function maskSecrets(line, account) {
  return account?.token && account.token.length > 8 ? line.replaceAll(account.token, '•••') : line;
}

/** В журнал log4j пишет XML. Достаём из него обычные строки. */
export function makeLogParser(onLine) {
  let buf = '';
  let event = null;
  const flush = () => {
    const level = /level="(\w+)"/.exec(event)?.[1] || 'INFO';
    const thread = /thread="([^"]*)"/.exec(event)?.[1] || '';
    const cdata = [...event.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>/g)].map((m) => m[1]).join('\n');
    for (const l of cdata.split(/\r?\n/)) if (l.trim()) onLine({ level, text: thread && l === cdata.split(/\r?\n/)[0] ? `[${thread}] ${l}` : l });
    event = null;
  };
  return (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).replace(/\r$/, '');
      buf = buf.slice(i + 1);
      if (event !== null) {
        event += `\n${line}`;
        if (line.includes('</log4j:Event>')) flush();
      } else if (line.includes('<log4j:Event')) {
        event = line;
        if (line.includes('</log4j:Event>')) flush();
      } else if (line.trim()) {
        onLine({ level: /\bERROR\b|Exception/.test(line) ? 'ERROR' : /\bWARN/.test(line) ? 'WARN' : 'INFO', text: line });
      }
    }
  };
}

export function start({ java, args, cwd, priority, onLine, onExit }) {
  const env = { ...process.env };
  // Чужие переменные могут подменить настройки Java.
  if (process.platform === 'win32') { delete env._JAVA_OPTIONS; delete env.JAVA_TOOL_OPTIONS; delete env.JDK_JAVA_OPTIONS; }
  const child = spawn(java, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: false });
  for (const s of [child.stdout, child.stderr]) {
    s.setEncoding('utf8');
    s.on('data', makeLogParser(onLine));
  }
  let ended = false;
  const end = (code, err) => { if (!ended) { ended = true; onExit(code, err); } };
  child.on('error', (e) => end(-1, e));
  child.on('exit', (code, sig) => end(sig ? 0 : code));
  if (priority && child.pid) {
    try { os.setPriority(child.pid, os.constants.priority.PRIORITY_ABOVE_NORMAL); } catch { /* в Linux нужны права, это не беда */ }
  }
  return child;
}
