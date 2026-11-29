import { createRateLimiter } from '../lib/rateLimiter';

describe('createRateLimiter', () => {
  it('allows requests up to the configured maximum', () => {
    const limiter = createRateLimiter(60_000, 3);

    expect(limiter.isLimited('a')).toBe(false);
    expect(limiter.isLimited('a')).toBe(false);
    expect(limiter.isLimited('a')).toBe(false);
  });

  it('limits requests once the maximum is exceeded within the window', () => {
    const limiter = createRateLimiter(60_000, 2);

    limiter.isLimited('a');
    limiter.isLimited('a');

    expect(limiter.isLimited('a')).toBe(true);
  });

  it('tracks keys independently', () => {
    const limiter = createRateLimiter(60_000, 1);

    limiter.isLimited('a');

    expect(limiter.isLimited('a')).toBe(true);
    expect(limiter.isLimited('b')).toBe(false);
  });

  it('resets the count once the window has elapsed', () => {
    const limiter = createRateLimiter(1_000, 1);
    const nowSpy = jest.spyOn(Date, 'now');

    nowSpy.mockReturnValue(0);
    expect(limiter.isLimited('a')).toBe(false);
    expect(limiter.isLimited('a')).toBe(true);

    nowSpy.mockReturnValue(2_000);
    expect(limiter.isLimited('a')).toBe(false);

    nowSpy.mockRestore();
  });
});
