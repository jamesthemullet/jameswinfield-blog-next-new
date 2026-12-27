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

import RelatedProject from '../components/related-project';

describe('RelatedProject', () => {
  it('links to the projects page, naming the matched project', () => {
    render(<RelatedProject project={{ name: 'PubDB' }} />);

    const link = screen.getByRole('link', { name: /PubDB/ });
    expect(link).toHaveAttribute('href', '/projects');
  });
});
