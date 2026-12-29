import { getJson, rawFetch } from './net.js';

const SCOPE = 'XboxLive.signin offline_access';
const post = (url, body, extra = {}) => getJson(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  ...extra
});

async function form(url, data) {
  const res = await rawFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(data).toString()
  });
  return { ok: res.ok, body: await res.json().catch(() => ({})) };
}

const XSTS_ERRORS = {
  2148916233: 'У этого аккаунта Microsoft нет профиля Xbox. Создайте его на xbox.com и войдите снова.',
  2148916235: 'Xbox Live не работает в стране, указанной в аккаунте Microsoft.',
  2148916236: 'Аккаунту нужно подтверждение возраста на xbox.com.',
  2148916237: 'Аккаунту нужно подтверждение возраста на xbox.com.',
  2148916238: 'Это детский аккаунт. Взрослый должен добавить его в семейную группу Microsoft.'
};

/** Шаг 1: код, который человек вводит на microsoft.com/link. Пароль лаунчер не видит. */
export async function requestCode(endpoints, clientId) {
  const { ok, body } = await form(`${endpoints.msLogin}/devicecode`, { client_id: clientId, scope: SCOPE });
  if (!ok) throw new Error(body.error === 'unauthorized_client' || body.error === 'invalid_client'
    ? 'Microsoft не принял Client ID. Проверьте его в настройках.'
    : `Microsoft: ${body.error_description?.split('\n')[0] || 'вход не удался'}`);
  return { deviceCode: body.device_code, userCode: body.user_code, url: body.verification_uri, interval: body.interval || 5, expiresIn: body.expires_in };
}

/** Шаг 2: ждём, пока код подтвердят в браузере. */
export async function pollToken(endpoints, clientId, code, { signal, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let wait = code.interval;
  const until = Date.now() + code.expiresIn * 1000;
  while (Date.now() < until) {
    await sleep(wait * 1000);
    if (signal?.aborted) throw new Error('Вход отменён.');
    const { ok, body } = await form(`${endpoints.msLogin}/token`, {
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: clientId, device_code: code.deviceCode
    });
    if (ok) return { access: body.access_token, refresh: body.refresh_token };
    if (body.error === 'slow_down') wait += 5;
    else if (body.error === 'authorization_declined') throw new Error('Вход отклонён в браузере.');
    else if (body.error === 'expired_token') break;
    else if (body.error !== 'authorization_pending') throw new Error(`Microsoft: ${body.error_description?.split('\n')[0] || body.error}`);
  }
  throw new Error('Код устарел. Начните вход заново.');
}

export async function refreshToken(endpoints, clientId, refresh) {
  const { ok, body } = await form(`${endpoints.msLogin}/token`, { grant_type: 'refresh_token', client_id: clientId, refresh_token: refresh, scope: SCOPE });
  if (!ok) throw Object.assign(new Error('Сессия закончилась. Войдите в аккаунт заново.'), { relogin: true });
  return { access: body.access_token, refresh: body.refresh_token || refresh };
}

/** Шаг 3: Microsoft → Xbox → Minecraft, затем проверка, что игра куплена. */
export async function loginMinecraft(endpoints, ms, net) {
  const xbl = await post(endpoints.xbl, {
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${ms.access}` },
    RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT'
  }, net);
  let xsts;
  try {
    xsts = await post(endpoints.xsts, {
      Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.Token] },
      RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT'
    }, net);
  } catch (e) {
    throw new Error(XSTS_ERRORS[e.body?.XErr] || 'Xbox не пустил в аккаунт. Попробуйте позже.');
  }
  const { uhs, xid } = xsts.DisplayClaims.xui[0];
  let mc;
  try {
    mc = await post(`${endpoints.mcServices}/authentication/login_with_xbox`, { identityToken: `XBL3.0 x=${uhs};${xsts.Token}` }, net);
  } catch (e) {
    if (e.status === 403) throw new Error('Mojang ещё не одобрил ваш Client ID. Пока он на проверке, играйте через официальный лаунчер.');
    throw e;
  }
  const headers = { Authorization: `Bearer ${mc.access_token}` };
  const owned = await getJson(`${endpoints.mcServices}/entitlements/mcstore`, { ...net, headers });
  let profile;
  try {
    profile = await getJson(`${endpoints.mcServices}/minecraft/profile`, { ...net, headers });
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  if (!profile?.id) {
    throw new Error(owned?.items?.length
      ? 'Игра куплена, но ник ещё не создан. Создайте его на minecraft.net и войдите снова.'
      : 'На этом аккаунте нет Minecraft: Java Edition.');
  }
  return {
    name: profile.name,
    uuid: profile.id,
    token: mc.access_token,
    xuid: xid || '',
    refresh: ms.refresh,
    expires: Date.now() + (mc.expires_in - 300) * 1000
  };
}
