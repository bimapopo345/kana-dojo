import { NextRequest, NextResponse } from 'next/server';
import {
  checkAnalyzeRateLimit,
  createRateLimitHeaders,
  getClientIP,
} from '@/shared/infra/server/rateLimit';

/**
 * Rate limit a request by client IP.
 *
 * Returns a ready-to-send 429 response when the caller is over the limit,
 * or null when the request may continue.
 */
export async function enforceRateLimit(
  request: NextRequest,
  check: typeof checkAnalyzeRateLimit = checkAnalyzeRateLimit,
): Promise<NextResponse | null> {
  const result = await check(getClientIP(request));
  if (result.allowed) return null;

  return NextResponse.json(
    {
      error: 'Too many requests',
      retryAfter: result.retryAfter,
    },
    { status: 429, headers: createRateLimitHeaders(result) },
  );
}
