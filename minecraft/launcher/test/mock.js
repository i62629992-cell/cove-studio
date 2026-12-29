// Поддельные серверы Mojang, Fabric, Modrinth и Microsoft для тестов без интернета.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { makePaths } from '../src/core/paths.js';
import { javaPlatform } from '../src/core/java.js';

export const sha = (b, a = 'sha1') => createHash(a).update(b).digest('hex');
export const FAST = { tries: 3, delay: 5 };

export async function startMock() {
  const files = new Map();
  const hits = [];
  const state = { failOnce: new Set(), polls: 0, owned: true, xsts: null, mc403: false, noProfile: false };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const url = req.url;
      hits.push(`${req.method} ${url}`);
      const json = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (state.failOnce.delete(url)) { res.writeHead(503); return res.end('busy'); }
      if (url === '/ms/devicecode') {
        if (!body.includes('client_id=good')) return json({ error: 'unauthorized_client' }, 400);
        return json({ device_code: 'DC', user_code: 'ABCD-1234', verification_uri: 'https://www.microsoft.com/link', interval: 1, expires_in: 60 });
      }
      if (url === '/ms/token') {
        if (body.includes('grant_type=refresh_token')) return body.includes('refresh_token=R1') ? json({ access_token: 'MS2', refresh_token: 'R2' }) : json({ error: 'invalid_grant' }, 400);
        return ++state.polls < 3 ? json({ error: 'authorization_pending' }, 400) : json({ access_token: 'MS', refresh_token: 'R1' });
      }
      if (url === '/xbl') return json({ Token: 'XBL' });
      if (url === '/xsts') return state.xsts ? json({ XErr: state.xsts }, 401) : json({ Token: 'XSTS', DisplayClaims: { xui: [{ uhs: 'UHS', xid: '77' }] } });
      if (url === '/mc/authentication/login_with_xbox') return state.mc403 ? json({}, 403) : json({ access_token: 'SECRET-TOKEN-123', expires_in: 86400 });
      if (url === '/mc/entitlements/mcstore') return json({ items: state.owned ? [{ name: 'game_minecraft' }] : [] });
      if (url === '/mc/minecraft/profile') return state.owned && !state.noProfile ? json({ id: '0123456789abcdef0123456789abcdef', name: 'CovePlayer' }) : json({}, 404);
      const f = files.get(url) ?? files.get(url.split('?')[0]);
      if (f === undefined) { res.writeHead(404); return res.end('{}'); }
      res.writeHead(200, { 'Content-Length': Buffer.byteLength(f) });
      res.end(f);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const put = (url, data) => {
    const buf = Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data);
    files.set(url, buf);
    return { url: base + url, sha1: sha(buf), size: Buffer.byteLength(buf) };
  };

  const lib = (name, data, extra = {}) => {
    const [g, a, v] = name.split(':');
    const p = `${g.replaceAll('.', '/')}/${a}/${v}/${a}-${v}.jar`;
    return { name, downloads: { artifact: { ...put(`/lib/${p}`, data), path: p } }, ...extra };
  };
  const objs = {};
  for (let i = 0; i < 30; i++) {
    const data = `asset ${i}`;
    const h = sha(data);
    put(`/assets/${h.slice(0, 2)}/${h}`, data);
    objs[`a/${i}`] = { hash: h, size: data.length };
  }
  const version = {
    id: '1.21.11', mainClass: 'net.minecraft.client.main.Main', javaVersion: { component: 'java-runtime-delta', majorVersion: 21 },
    assetIndex: { id: '29', ...put('/idx.json', { objects: objs }) },
    downloads: { client: put('/client.jar', 'CLIENT') },
    logging: { client: { argument: '-Dlog4j.configurationFile=${path}', file: { id: 'client.xml', ...put('/client.xml', '<x/>') } } },
    libraries: [
      lib('com.mojang:brigadier:1.3', 'brig'),
      lib('org.ow2.asm:asm:9.6', 'oldasm'),
      lib('org.lwjgl:lwjgl-win:3', 'win', { rules: [{ action: 'allow', os: { name: 'windows' } }] }),
      lib('org.lwjgl:lwjgl-lin:3', 'lin', { rules: [{ action: 'allow', os: { name: 'linux' } }] })
    ],
    arguments: {
      jvm: ['-Djava.library.path=${natives_directory}', { rules: [{ action: 'allow', os: { name: 'osx' } }], value: ['-XstartOnFirstThread'] }, '-cp', '${classpath}'],
      game: ['--username', '${auth_player_name}', '--uuid', '${auth_uuid}', '--accessToken', '${auth_access_token}', '--gameDir', '${game_directory}', '--assetIndex', '${assets_index_name}',
        { rules: [{ action: 'allow', features: { is_demo_user: true } }], value: '--demo' },
        { rules: [{ action: 'allow', features: { has_custom_resolution: true } }], value: ['--width', '${resolution_width}', '--height', '${resolution_height}'] },
        { rules: [{ action: 'allow', features: { is_quick_play_multiplayer: true } }], value: ['--quickPlayMultiplayer', '${quickPlayMultiplayer}'] }]
    }
  };
  put('/manifest.json', { versions: [{ id: '1.21.11', ...put('/1.21.11.json', version) }] });

  put('/fabric/v2/versions/loader/1.21.11', [{ loader: { version: '0.19.0-beta', stable: false } }, { loader: { version: '0.18.4', stable: true } }]);
  put('/maven/org/ow2/asm/asm/9.9/asm-9.9.jar', 'newasm');
  put('/maven/net/fabricmc/fabric-loader/0.18.4/fabric-loader-0.18.4.jar', 'loader');
  put('/fabric/v2/versions/loader/1.21.11/0.18.4/profile/json', {
    id: 'fabric-loader-0.18.4-1.21.11', inheritsFrom: '1.21.11', mainClass: 'net.fabricmc.loader.impl.launch.knot.KnotClient',
    arguments: { game: [], jvm: ['-DFabricMcEmu= net.minecraft.client.main.Main '] },
    libraries: [{ name: 'org.ow2.asm:asm:9.9', url: `${base}/maven/`, sha1: sha('newasm'), size: 6 }, { name: 'net.fabricmc:fabric-loader:0.18.4', url: `${base}/maven/` }]
  });

  const javaFiles = {
    bin: { type: 'directory' },
    'bin/java': { type: 'file', executable: true, downloads: { raw: put('/java/bin', '#!/bin/sh\necho hi\n') } },
    'bin/javaw.exe': { type: 'file', executable: true, downloads: { raw: put('/java/binw', 'exe') } },
    'jre.bundle/Contents/Home/bin/java': { type: 'file', executable: true, downloads: { raw: put('/java/binm', 'mac') } },
    'legal/a': { type: 'file', executable: false, downloads: { raw: put('/java/legal', 'text') } },
    'legal/b': { type: 'link', target: 'a' }
  };
  put('/java.json', { [javaPlatform()]: { 'java-runtime-delta': [{ manifest: put('/java-manifest.json', { files: javaFiles }) }] } });

  const mod = (slug, id, vers) => {
    const list = vers.map(({ v, type = 'release', date, deps = [] }) => {
      const data = `${slug} ${v}`;
      const f = put(`/cdn/${slug}-${v}.jar`, data);
      return { project_id: id, version_number: v, version_type: type, date_published: date, dependencies: deps.map((d) => ({ project_id: d, dependency_type: 'required' })), files: [{ primary: true, filename: `${slug}-${v}.jar`, url: f.url, size: f.size, hashes: { sha1: f.sha1, sha512: sha(data, 'sha512') } }] };
    });
    put(`/modrinth/v2/project/${slug}/version`, list);
    put(`/modrinth/v2/project/${id}/version`, list);
  };
  mod('fabric-api', 'FAPI', [{ v: '0.139', date: '2025-12-01' }]);
  mod('sodium', 'SOD', [{ v: '0.9-beta', type: 'beta', date: '2026-02-01' }, { v: '0.8', date: '2026-01-01', deps: ['FAPI'] }]);
  mod('modmenu', 'MM', [{ v: '17', date: '2026-01-01', deps: ['FAPI', 'PLACE'] }]);
  mod('placeholder', 'PLACE', [{ v: '2', date: '2026-01-01' }]);

  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'cove-test-'));
  return {
    base, files, hits, state, put, mod, version, root,
    paths: makePaths(root),
    endpoints: {
      versionManifest: `${base}/manifest.json`, javaManifest: `${base}/java.json`, assets: `${base}/assets`, fabricMeta: `${base}/fabric/v2`,
      modrinth: `${base}/modrinth/v2`, msLogin: `${base}/ms`, xbl: `${base}/xbl`, xsts: `${base}/xsts`, mcServices: `${base}/mc`
    },
    close: async () => { server.close(); server.closeAllConnections(); await fs.rm(root, { recursive: true, force: true }); }
  };
}
