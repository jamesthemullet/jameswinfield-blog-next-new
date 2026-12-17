export const SITE_URL = 'https://www.jameswinfield.co.uk';
export const CONTACT_EMAIL = 'hello@jameswinfield.co.uk';
// The site is a static export on Cloudflare, rebuilt when WordPress content changes (see
// docs/wordpress/rebuild-on-save.php), so there is no ISR and no on-demand rendering.
export const REVALIDATE_FREQUENT = false;
export const REVALIDATE_INFREQUENT = false;
export const POST_FALLBACK = false;

/** Average adult reading speed, in words per minute, used to estimate a post's reading time. */
export const WORDS_PER_MINUTE = 230;
