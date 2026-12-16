import type { ImageLoaderProps } from 'next/image';

// Resizes images without Vercel's paid image optimisation, and works on any host (including a
// static export). Local files in /public are served as they are; they're already small WebPs.
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (src.startsWith('/')) {
    return src;
  }
  const url = new URL(src);
  // Gravatar resizes avatars itself with `s`.
  if (url.hostname.endsWith('gravatar.com')) {
    url.searchParams.set('s', String(width));
    return url.toString();
  }
  // Everything else (WordPress uploads) goes through Jetpack's free image CDN, which resizes,
  // strips metadata and serves WebP to browsers that accept it.
  const withoutProtocol = src.replace(/^https?:\/\//, '');
  return `https://i0.wp.com/${withoutProtocol}?w=${width}&q=${quality ?? 75}&strip=all`;
}
