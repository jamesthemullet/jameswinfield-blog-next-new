export const SITE_URL = 'https://www.jameswinfield.co.uk';
export const CONTACT_EMAIL = 'hello@jameswinfield.co.uk';
// The site is a static export on Cloudflare, rebuilt when WordPress content changes, so it has no
// ISR (`false`). Vercel still builds the server version until the domain moves, and keeps ISR there.
// Remove the VERCEL checks once the Vercel project is gone.
const onVercel = Boolean(process.env.VERCEL);

/** ISR revalidation period, in seconds, for pages backed by frequently-changing content (home, blog). */
export const REVALIDATE_FREQUENT: number | false = onVercel ? 3600 : false;

/** ISR revalidation period, in seconds, for pages backed by rarely-changing content (timeline, projects, posts). */
export const REVALIDATE_INFREQUENT: number | false = onVercel ? 86400 : false;

/** Posts not built ahead of time: rendered on demand on Vercel, a 404 on the static export. */
export const POST_FALLBACK: 'blocking' | false = onVercel ? 'blocking' : false;

/** Average adult reading speed, in words per minute, used to estimate a post's reading time. */
export const WORDS_PER_MINUTE = 230;
