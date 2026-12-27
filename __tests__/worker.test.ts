import { hasRailwayCookie, resolveRailwayAccess, timingSafeEqual } from '../cloudflare/worker';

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
