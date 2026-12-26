// Writes public/rss.xml and public/sitemap.xml from WordPress before `next build`, so the feeds
// are plain files that work on any host (including a static export) instead of API routes.
// Runs as the `prebuild` script. Both files are build output and are git-ignored.
const fs = require('node:fs');
const path = require('node:path');

const SITE_URL = 'https://www.jameswinfield.co.uk';
const STATIC_ROUTES = ['', '/blog', '/projects', '/timeline'];
const RSS_ITEMS = 20;

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** @param {{ title?: string, slug: string, date: string, excerpt?: string }[]} posts newest first */
function buildRss(posts) {
  const items = posts
    .map((post) => {
      const url = `${SITE_URL}/posts/${post.slug}`;
      const pubDate = new Date(post.date).toUTCString();
      const excerpt = (post.excerpt ?? '').replace(/<[^>]*>/g, '');
      return `    <item>
      <title>${escapeXml(post.title ?? '')}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(excerpt)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>James Winfield</title>
    <link>${SITE_URL}</link>
    <description>Posts by James Winfield</description>
    <language>en-gb</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

/** Mirrors lib/utils.ts's projectSlug, kept local since this script runs outside the TS build. */
function projectSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * @param {string[]} slugs post slugs
 * @param {{ name: string }[]} projects
 */
function buildSitemap(slugs, projects = []) {
  const urls = [
    ...STATIC_ROUTES.map((route) => `${SITE_URL}${route}`),
    ...slugs.map((slug) => `${SITE_URL}/posts/${slug}`),
    ...projects.map((project) => `${SITE_URL}/projects/${projectSlug(project.name)}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>\n    <loc>${url}</loc>\n  </url>`).join('\n')}
</urlset>
`;
}

const POSTS_QUERY = `
  query FeedPosts {
    posts(first: 10000, where: { orderby: { field: DATE, order: DESC } }) {
      nodes {
        title
        slug
        date
        excerpt
      }
    }
  }
`;

async function requestPosts(apiUrl) {
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: POSTS_QUERY }),
  });
  const body = await res.text();
  const contentType = res.headers.get('content-type') ?? '';
  if (!res.ok || !contentType.includes('json')) {
    // A firewall or bot check can answer with an HTML page, even with a 200: show what it says.
    const preview = body.replace(/\s+/g, ' ').slice(0, 500);
    throw new Error(
      `generate-feeds: WordPress returned ${res.status} ${res.statusText} (${contentType}): ${preview}`,
    );
  }
  const json = JSON.parse(body);
  if (json.errors) {
    throw new Error(`generate-feeds: ${JSON.stringify(json.errors)}`);
  }
  return json.data?.posts?.nodes ?? [];
}

/** Retries, because WordPress intermittently blocks requests from CI build machines. */
async function fetchPosts(apiUrl, retryDelaysMs = [2000, 5000, 10000]) {
  for (const delay of retryDelaysMs) {
    try {
      return await requestPosts(apiUrl);
    } catch (error) {
      console.warn(`${error.message}\ngenerate-feeds: retrying in ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return requestPosts(apiUrl);
}

async function main() {
  const apiUrl = process.env.WORDPRESS_API_URL;
  if (!apiUrl) {
    throw new Error('generate-feeds: WORDPRESS_API_URL is not set');
  }
  const posts = await fetchPosts(apiUrl);
  const projects = require('../projects.json');
  const publicDir = path.join(__dirname, '..', 'public');
  fs.writeFileSync(path.join(publicDir, 'rss.xml'), buildRss(posts.slice(0, RSS_ITEMS)));
  fs.writeFileSync(
    path.join(publicDir, 'sitemap.xml'),
    buildSitemap(
      posts.map((p) => p.slug),
      projects,
    ),
  );
  console.log(`generate-feeds: wrote rss.xml and sitemap.xml (${posts.length} posts)`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { buildRss, buildSitemap, escapeXml, fetchPosts };
