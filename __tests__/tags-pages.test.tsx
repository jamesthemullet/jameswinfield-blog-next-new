import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// isomorphic-dompurify eagerly constructs a jsdom window for its Node.js
// fallback path, which pulls in an ESM-only transitive dependency Jest
// can't load. In this test environment (`jest-environment-jsdom`) a real
// `window` already exists, so mock in the real `dompurify` package bound
// to it directly — same sanitization logic, without the broken fallback.
jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: require('dompurify'),
}));

import TagsIndex from '../pages/tags/index';
import TagPage from '../pages/tags/[slug]';

jest.mock('next/router', () => ({
  useRouter: () => ({ asPath: '/tags' }),
}));

describe('Tags index page', () => {
  it('lists every tag as a link to its tag page', () => {
    render(
      <TagsIndex
        tags={[
          { name: 'Next.js', slug: 'nextjs' },
          { name: 'Testing', slug: 'testing' },
        ]}
        socials={{ content: '' }}
      />,
    );

    const nextLink = screen.getByRole('link', { name: 'Next.js' });
    expect(nextLink).toHaveAttribute('href', '/tags/nextjs');
    const testingLink = screen.getByRole('link', { name: 'Testing' });
    expect(testingLink).toHaveAttribute('href', '/tags/testing');
  });
});

describe('Tag page', () => {
  it('renders the tag name and its posts', () => {
    render(
      <TagPage
        tag={{ name: 'Next.js', slug: 'nextjs' }}
        posts={[
          {
            node: {
              title: 'A post about Next.js',
              slug: 'a-post',
              date: '2026-01-01',
              excerpt: 'An excerpt',
              author: { node: { name: 'James', firstName: 'James', lastName: 'Winfield', avatar: { url: '' } } },
              featuredImage: undefined,
            },
          },
        ]}
        socials={{ content: '' }}
      />,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Next.js');
    expect(screen.getByRole('link', { name: /A post about Next.js/ })).toHaveAttribute(
      'href',
      '/posts/a-post',
    );
  });
});
