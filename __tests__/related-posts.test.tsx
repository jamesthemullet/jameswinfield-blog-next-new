import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: require('dompurify'),
}));

jest.mock('next/link', () => {
  const MockLink = ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

jest.mock('next/image', () => {
  const MockImage = (props: Record<string, unknown>) => {
    // biome-ignore lint/a11y/useAltText: alt is forwarded from the real component's props
    // biome-ignore lint/performance/noImgElement: test mock, not the real next/image component
    return <img {...props} />;
  };
  MockImage.displayName = 'MockImage';
  return MockImage;
});

import RelatedPosts from '../components/related-posts';

function author() {
  return {
    node: { firstName: 'James', lastName: 'Winfield', name: 'James Winfield', avatar: { url: '' } },
  };
}

function postNode(slug: string, title: string, tags: string[] = [], categories: string[] = []) {
  return {
    node: {
      title,
      slug,
      excerpt: `Excerpt for ${title}`,
      date: '2026-01-01T00:00:00Z',
      author: author(),
      featuredImage: {
        node: { sourceUrl: '', featuredImage: '', mediaDetails: { width: 1, height: 1 } },
      },
      content: '',
      id: slug,
      tags: { edges: tags.map((name) => ({ node: { name } })) },
      categories: { edges: categories.map((name) => ({ node: { name } })) },
    },
  };
}

describe('RelatedPosts', () => {
  it('renders nothing when no candidate shares a tag or category', () => {
    const post = { slug: 'current', tags: { edges: [{ node: { name: 'nextjs' } }] } };
    const posts = [postNode('unrelated', 'Unrelated Post', ['cooking'])];

    const { container } = render(<RelatedPosts post={post} posts={posts} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders a heading and links to posts that share a tag', () => {
    const post = { slug: 'current', tags: { edges: [{ node: { name: 'nextjs' } }] } };
    const posts = [
      postNode('match', 'Matching Post', ['nextjs']),
      postNode('unrelated', 'Unrelated Post', ['cooking']),
    ];

    render(<RelatedPosts post={post} posts={posts} />);

    expect(screen.getByRole('heading', { name: 'You might also like' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Matching Post' })).toHaveAttribute(
      'href',
      '/posts/match',
    );
    expect(screen.queryByText('Unrelated Post')).not.toBeInTheDocument();
  });

  it('excludes the current post from its own related list', () => {
    const post = { slug: 'current', tags: { edges: [{ node: { name: 'nextjs' } }] } };
    const posts = [postNode('current', 'Current Post', ['nextjs'])];

    const { container } = render(<RelatedPosts post={post} posts={posts} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('normalises a single-object categories edge, matching the WPGraphQL shape', () => {
    const post = { slug: 'current', categories: { edges: { node: { name: 'travel' } } } };
    const posts = [postNode('match', 'Matching Post', [], ['travel'])];

    render(<RelatedPosts post={post} posts={posts} />);

    expect(screen.getByRole('link', { name: 'Matching Post' })).toBeInTheDocument();
  });
});
