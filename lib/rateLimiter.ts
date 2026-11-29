export type RateLimiter = {
  isLimited(key: string): boolean;
};

/**
 * Fixed-window rate limiter keyed by an arbitrary string (e.g. client IP).
 * State is kept in memory, so limits reset if the serverless instance recycles —
 * acceptable for slowing down scripted enumeration rather than guaranteeing a hard cap.
 */
export function createRateLimiter(windowMs: number, maxRequests: number): RateLimiter {
  const requestLog = new Map<string, { count: number; windowStart: number }>();

  return {
    isLimited(key: string): boolean {
      const now = Date.now();
      const entry = requestLog.get(key);

      if (!entry || now - entry.windowStart > windowMs) {
        requestLog.set(key, { count: 1, windowStart: now });
        return false;
      }

      entry.count += 1;
      return entry.count > maxRequests;
    },
  };
}
