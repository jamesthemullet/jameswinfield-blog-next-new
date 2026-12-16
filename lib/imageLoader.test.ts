import imageLoader from './imageLoader';

describe('imageLoader', () => {
  it('serves local images unchanged', () => {
    expect(imageLoader({ src: '/images/jameswinfieldcover.webp', width: 640 })).toBe(
      '/images/jameswinfieldcover.webp',
    );
  });

  it('sends WordPress uploads through the Jetpack image CDN at the requested width', () => {
    expect(
      imageLoader({
        src: 'https://blog.jameswinfield.co.uk/wp-content/uploads/2026/04/cover.png',
        width: 640,
      }),
    ).toBe(
      'https://i0.wp.com/blog.jameswinfield.co.uk/wp-content/uploads/2026/04/cover.png?w=640&q=75&strip=all',
    );
  });

  it('passes the requested quality through', () => {
    expect(imageLoader({ src: 'https://example.com/a.jpg', width: 320, quality: 50 })).toBe(
      'https://i0.wp.com/example.com/a.jpg?w=320&q=50&strip=all',
    );
  });

  it('sizes Gravatar avatars with their own size parameter', () => {
    expect(
      imageLoader({ src: 'https://secure.gravatar.com/avatar/abc?s=96&d=mm&r=g', width: 48 }),
    ).toBe('https://secure.gravatar.com/avatar/abc?s=48&d=mm&r=g');
  });
});
