import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('next/link', () => {
  const MockLink = ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

import Tags from '../components/tags';

describe('Tags', () => {
  it('renders each tag as a chip linking to its tag page', () => {
    const tags = {
      edges: [
        { node: { name: 'Next.js', slug: 'nextjs' } },
        { node: { name: 'Testing', slug: 'testing' } },
      ],
    };

    render(<Tags tags={tags} />);

    const nextjsLink = screen.getByRole('link', { name: 'Next.js' });
    expect(nextjsLink).toHaveAttribute('href', '/tags/nextjs');

    const testingLink = screen.getByRole('link', { name: 'Testing' });
    expect(testingLink).toHaveAttribute('href', '/tags/testing');
  });

  it('renders nothing when there are no tags', () => {
    render(<Tags tags={{ edges: [] }} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
