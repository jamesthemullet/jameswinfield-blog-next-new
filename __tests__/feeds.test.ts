import { buildRss, buildSitemap, escapeXml, fetchPosts } from '../scripts/generate-feeds';

describe('buildSitemap', () => {
  it('includes the static routes and one <url> entry per post slug', () => {
    const xml = buildSitemap(['hello-world', 'second-post']);
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/blog</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/projects</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/timeline</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/posts/hello-world</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/posts/second-post</loc>');
  });

  it('still renders the static routes when there are no posts', () => {
    const xml = buildSitemap([]);
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk</loc>');
    expect(xml).not.toContain('/posts/');
  });

  it('includes one <url> entry per project, slugified from its name', () => {
    const xml = buildSitemap([], [{ name: 'PubDB API' }, { name: '20Twenty Score!' }]);
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/projects/pubdb-api</loc>');
    expect(xml).toContain('<loc>https://www.jameswinfield.co.uk/projects/20twenty-score</loc>');
  });

  it('omits project entries when no projects are given', () => {
    const xml = buildSitemap(['hello-world']);
    expect(xml).not.toContain('/projects/pubdb-api');
  });
});

describe('buildRss', () => {
  it('renders one item per post with an escaped title and a tag-free excerpt', () => {
    const xml = buildRss([
      {
        title: 'Fish & <Chips>',
        slug: 'fish-and-chips',
        date: '2026-12-01T10:00:00',
        excerpt: '<p>A <strong>tasty</strong> post</p>',
      },
    ]);
    expect(xml).toContain('<title>Fish &amp; &lt;Chips&gt;</title>');
    expect(xml).toContain('<link>https://www.jameswinfield.co.uk/posts/fish-and-chips</link>');
    expect(xml).toContain('<description>A tasty post</description>');
    expect(xml).toContain('<pubDate>');
    expect(xml).toContain(
      '<atom:link href="https://www.jameswinfield.co.uk/rss.xml" rel="self" type="application/rss+xml" />',
    );
  });

  it('renders a valid empty channel when there are no posts', () => {
    const xml = buildRss([]);
    expect(xml).toContain('<channel>');
    expect(xml).not.toContain('<item>');
  });
});

describe('escapeXml', () => {
  it('escapes all five XML special characters', () => {
    expect(escapeXml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&apos;');
  });
});

describe('fetchPosts', () => {
  const originalFetch = global.fetch;
  const reply = (body: string, contentType: string) => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: () => contentType },
    text: async () => body,
  });
  const blocked = reply('<!DOCTYPE html>\n<title>Blocked</title>', 'text/html');
  const posts = [{ title: 'A', slug: 'a', date: '2026-01-01' }];
  const good = reply(JSON.stringify({ data: { posts: { nodes: posts } } }), 'application/json');

  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('retries when WordPress answers with an HTML page', async () => {
    const mock = jest.fn().mockResolvedValueOnce(blocked).mockResolvedValueOnce(good);
    global.fetch = mock as unknown as typeof fetch;
    await expect(fetchPosts('https://wp.test/graphql', [0])).resolves.toEqual(posts);
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it('fails with the start of the page once retries run out', async () => {
    const mock = jest.fn().mockResolvedValue(blocked);
    global.fetch = mock as unknown as typeof fetch;
    await expect(fetchPosts('https://wp.test/graphql', [0])).rejects.toThrow(
      '200 OK (text/html): <!DOCTYPE html> <title>Blocked</title>',
    );
    expect(mock).toHaveBeenCalledTimes(2);
  });
});
