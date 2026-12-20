// Gates /railway behind a cookie, since the site is a static export and Next's `proxy.ts`
// can't run. Every other path is served straight from the static assets.
const COOKIE_NAME = 'railway';
const COOKIE_VALUE = 'on';
const COOKIE_HEADER = `${COOKIE_NAME}=${COOKIE_VALUE}; Path=/; Max-Age=31536000; SameSite=Lax`;
const RAILWAY_PATH_PREFIX = '/railway';

export function timingSafeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length, 1);
  let result = a.length === b.length ? 0 : 1;
  for (let i = 0; i < length; i++) {
    result |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return result === 0;
}

export function hasRailwayCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(';')
    .map((part) => part.trim())
    .includes(`${COOKIE_NAME}=${COOKIE_VALUE}`);
}

export type RailwayAccess =
  | { type: 'not-railway' }
  | { type: 'unlock'; setCookie: string }
  | { type: 'allow' }
  | { type: 'deny' };

export function resolveRailwayAccess(
  url: URL,
  cookieHeader: string | null,
  unlockWord: string | undefined,
): RailwayAccess {
  if (!url.pathname.startsWith(RAILWAY_PATH_PREFIX)) {
    return { type: 'not-railway' };
  }

  const providedWord = url.searchParams.get('unlock');
  if (providedWord !== null && unlockWord && timingSafeEqual(providedWord, unlockWord)) {
    return { type: 'unlock', setCookie: COOKIE_HEADER };
  }

  if (hasRailwayCookie(cookieHeader)) {
    return { type: 'allow' };
  }

  return { type: 'deny' };
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  RAILWAY_UNLOCK_WORD?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const access = resolveRailwayAccess(
      url,
      request.headers.get('Cookie'),
      env.RAILWAY_UNLOCK_WORD,
    );

    if (access.type === 'not-railway' || access.type === 'allow') {
      return env.ASSETS.fetch(request);
    }

    if (access.type === 'unlock') {
      const response = await env.ASSETS.fetch(request);
      const unlocked = new Response(response.body, response);
      unlocked.headers.append('Set-Cookie', access.setCookie);
      return unlocked;
    }

    return new Response('Not found', { status: 404 });
  },
};
