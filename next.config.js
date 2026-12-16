if (!process.env.WORDPRESS_API_URL) {
  throw new Error(`
    Please provide a valid WordPress instance URL. 
    Add to your environment variables WORDPRESS_API_URL.
  `);
}

/** @type {import('next').NextConfig} */
module.exports = {
  // The feeds used to be API routes. Keep the old URLs working for existing subscribers.
  async redirects() {
    return [
      { source: '/api/rss', destination: '/rss.xml', permanent: true },
      { source: '/api/sitemap', destination: '/sitemap.xml', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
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
