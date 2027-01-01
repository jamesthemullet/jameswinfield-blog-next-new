/**
 * @jest-environment node
 *
 * jsdom has no Request/Response globals; this worker module needs the real (Node) ones.
 */
import worker, {
  hasRailwayCookie,
  resolveRailwayAccess,
  timingSafeEqual,
} from '../cloudflare/worker';

function fakeAssets() {
  const fetch = jest.fn(async (request: Request) => new Response(`served: ${request.url}`));
  return { ASSETS: { fetch }, fetchMock: fetch };
}

describe('timingSafeEqual', () => {
  it('is true for identical strings', () => {
    expect(timingSafeEqual('correct-horse', 'correct-horse')).toBe(true);
  });

  it('is false for different strings of the same length', () => {
    expect(timingSafeEqual('correct-horse', 'wrong--horse')).toBe(false);
  });

  it('is false for strings of different lengths', () => {
    expect(timingSafeEqual('short', 'a-lot-longer')).toBe(false);
  });

  it('is false when compared against an empty string', () => {
    expect(timingSafeEqual('correct-horse', '')).toBe(false);
  });
});

describe('hasRailwayCookie', () => {
  it('is false when there is no Cookie header', () => {
    expect(hasRailwayCookie(null)).toBe(false);
  });

  it('is false when the cookie is missing', () => {
    expect(hasRailwayCookie('other=1')).toBe(false);
  });

  it('is true when the cookie is present alone', () => {
    expect(hasRailwayCookie('railway=on')).toBe(true);
  });

  it('is true when the cookie is alongside others, with varied spacing', () => {
    expect(hasRailwayCookie('other=1; railway=on;theme=dark')).toBe(true);
  });

  it('is false when the cookie has the wrong value', () => {
    expect(hasRailwayCookie('railway=off')).toBe(false);
  });
});

describe('resolveRailwayAccess', () => {
  const unlockWord = 'choo-choo';

  it('ignores paths outside /railway', () => {
    const access = resolveRailwayAccess(new URL('https://example.com/blog'), null, unlockWord);
    expect(access).toEqual({ type: 'not-railway' });
  });

  it('denies /railway with no cookie and no unlock word', () => {
    const access = resolveRailwayAccess(new URL('https://example.com/railway'), null, unlockWord);
    expect(access).toEqual({ type: 'deny' });
  });

  it('allows /railway when the cookie is already set', () => {
    const access = resolveRailwayAccess(
      new URL('https://example.com/railway'),
      'railway=on',
      unlockWord,
    );
    expect(access).toEqual({ type: 'allow' });
  });

  it('unlocks /railway when the correct word is given', () => {
    const access = resolveRailwayAccess(
      new URL('https://example.com/railway?unlock=choo-choo'),
      null,
      unlockWord,
    );
    expect(access.type).toBe('unlock');
  });

  it('denies /railway when the wrong word is given', () => {
    const access = resolveRailwayAccess(
      new URL('https://example.com/railway?unlock=wrong-word'),
      null,
      unlockWord,
    );
    expect(access).toEqual({ type: 'deny' });
  });

  it('denies an unlock attempt when no secret is configured', () => {
    const access = resolveRailwayAccess(
      new URL('https://example.com/railway?unlock=choo-choo'),
      null,
      undefined,
    );
    expect(access).toEqual({ type: 'deny' });
  });

  it('matches nested /railway paths', () => {
    const access = resolveRailwayAccess(
      new URL('https://example.com/railway/map'),
      'railway=on',
      unlockWord,
    );
    expect(access).toEqual({ type: 'allow' });
  });
});

describe('worker fetch handler', () => {
  it('returns 404 for /railway with no cookie', async () => {
    const { ASSETS, fetchMock } = fakeAssets();
    const request = new Request('https://example.com/railway');

    const response = await worker.fetch(request, { ASSETS, RAILWAY_UNLOCK_WORD: 'choo-choo' });

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('serves the asset for /railway when the cookie is set', async () => {
    const { ASSETS, fetchMock } = fakeAssets();
    const request = new Request('https://example.com/railway', {
      headers: { Cookie: 'railway=on' },
    });

    const response = await worker.fetch(request, { ASSETS, RAILWAY_UNLOCK_WORD: 'choo-choo' });

    expect(await response.text()).toBe('served: https://example.com/railway');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('serves any other path straight through, cookie or not', async () => {
    const { ASSETS, fetchMock } = fakeAssets();
    const request = new Request('https://example.com/blog/some-post');

    const response = await worker.fetch(request, { ASSETS, RAILWAY_UNLOCK_WORD: 'choo-choo' });

    expect(response.status).not.toBe(404);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('unlocks with the right word and sets the cookie on the response', async () => {
    const { ASSETS } = fakeAssets();
    const request = new Request('https://example.com/railway?unlock=choo-choo');

    const response = await worker.fetch(request, { ASSETS, RAILWAY_UNLOCK_WORD: 'choo-choo' });

    expect(response.headers.get('Set-Cookie')).toContain('railway=on');
  });
});
