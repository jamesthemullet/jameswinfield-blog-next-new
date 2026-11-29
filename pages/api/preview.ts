import { timingSafeEqual } from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getPreviewPost } from '../../lib/api';
import { createRateLimiter } from '../../lib/rateLimiter';

// Scoped to this module so repeated id/slug guesses from one client are throttled
// even though the preview secret is shared across every post on the site.
const previewRateLimiter = createRateLimiter(60_000, 10);

function getClientIp(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress ?? 'unknown';
}

function isValidSecret(provided: unknown, expected: string): boolean {
  if (typeof provided !== 'string') {
    return false;
  }

  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  // timingSafeEqual throws on mismatched lengths, so that case must be
  // rejected before comparing rather than via a length check on the inputs.
  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

export default async function preview(req: NextApiRequest, res: NextApiResponse) {
  if (previewRateLimiter.isLimited(getClientIp(req))) {
    return res.status(429).json({ message: 'Too many preview requests, please try again later' });
  }

  const { secret, id, slug } = req.query;

  // Check the secret and next parameters
  // This secret should only be known by this API route
  if (
    !process.env.WORDPRESS_PREVIEW_SECRET ||
    !isValidSecret(secret, process.env.WORDPRESS_PREVIEW_SECRET) ||
    (!id && !slug)
  ) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  // Fetch WordPress to check if the provided `id` or `slug` exists
  const post = await getPreviewPost((id || slug) as string, id ? 'DATABASE_ID' : 'SLUG');

  // If the post doesn't exist prevent preview mode from being enabled
  if (!post) {
    return res.status(401).json({ message: 'Post not found' });
  }

  // Enable Preview Mode by setting the cookies
  res.setPreviewData({
    post: {
      id: post.databaseId,
      slug: post.slug,
      status: post.status,
    },
  });

  // Redirect to the path from the fetched post
  // We don't redirect to `req.query.slug` as that might lead to open redirect vulnerabilities
  res.writeHead(307, { Location: `/posts/${post.slug || post.databaseId}` });
  res.end();
}
