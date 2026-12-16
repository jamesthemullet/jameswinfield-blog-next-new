import { buildRss, buildSitemap, escapeXml } from '../scripts/generate-feeds';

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
