import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { enforceRateLimit } from './apiGuard';

const makeRequest = (headers: Record<string, string> = {}) =>
  new NextRequest('https://kanadojo.com/api/indexnow', {
    method: 'POST',
    headers,
  });

const allowed = async () => ({
  allowed: true,
  remaining: 10,
  resetAt: Date.now() + 60_000,
});

const blocked = async () => ({
  allowed: false,
  remaining: 0,
  resetAt: Date.now() + 30_000,
  retryAfter: 30,
});

describe('enforceRateLimit', () => {
  it('lets the request through when the limiter allows it', async () => {
    const seen: string[] = [];
    const result = await enforceRateLimit(makeRequest(), async (id) => {
      seen.push(id);
      return allowed();
    });

    expect(result).toBeNull();
    expect(seen).toHaveLength(1);
  });

  it('returns a 429 with retry metadata when over the limit', async () => {
    const result = await enforceRateLimit(makeRequest(), blocked);

    expect(result?.status).toBe(429);
    expect(result?.headers.get('Retry-After')).toBe('30');
    const body = await result?.json();
    expect(body).toMatchObject({ error: 'Too many requests', retryAfter: 30 });
  });

  it('keys the limiter by client IP from the forwarded headers', async () => {
    let seen = '';
    await enforceRateLimit(
      makeRequest({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }),
      async (id) => {
        seen = id;
        return allowed();
      },
    );

    expect(seen).toBe('203.0.113.7');
  });
});
