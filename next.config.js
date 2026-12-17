if (!process.env.WORDPRESS_API_URL) {
  throw new Error(`
    Please provide a valid WordPress instance URL. 
    Add to your environment variables WORDPRESS_API_URL.
  `);
}

// The site is a static export served from Cloudflare. Headers and redirects live in
// public/_headers and public/_redirects, because Next's headers()/redirects() need a server.
/** @type {import('next').NextConfig} */
module.exports = {
  output: 'export',
  typescript: {
    // Disable type checking during dev builds for faster performance
    ignoreBuildErrors: true,
  },
  images: {
    // Resized by WordPress's free image CDN rather than Vercel's paid image optimisation.
    loader: 'custom',
    loaderFile: './lib/imageLoader.ts',
  },
};
