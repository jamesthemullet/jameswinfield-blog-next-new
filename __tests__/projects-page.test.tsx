import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: require('dompurify'),
}));

jest.mock('next/router', () => ({
  useRouter: () => ({ asPath: '/projects' }),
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

jest.mock('../projects.json', () => [
  {
    name: 'Live Project With Links',
    why: '',
    learn: '',
    different: '',
    zone: 'city',
    url: 'https://example.com',
    repo: 'https://github.com/example/example',
    status: 'live',
  },
  {
    name: 'Bare Project',
    why: '',
    learn: '',
    different: '',
    zone: 'suburbs',
  },
]);

import Projects from '../pages/projects';

describe('Projects page', () => {
  it('shows a status badge, site link and repo link when the project has them', () => {
    render(<Projects page={{ content: '', seo: {} }} socials={[]} posts={[]} />);

    expect(screen.getByText('live')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Visit site/ })).toHaveAttribute(
      'href',
      'https://example.com',
    );
    expect(screen.getByRole('link', { name: /View code/ })).toHaveAttribute(
      'href',
      'https://github.com/example/example',
    );
  });

  it('omits the status badge and links when a project has none', () => {
    render(<Projects page={{ content: '', seo: {} }} socials={[]} posts={[]} />);

    const bareProjectHeading = screen.getByRole('heading', { name: 'Bare Project' });
    const bareProjectArticle = bareProjectHeading.closest('article');

    expect(bareProjectArticle).not.toBeNull();
    expect(screen.queryByText('Visit site')).not.toBeInTheDocument();
    expect(bareProjectArticle).not.toHaveTextContent('Visit site');
  });

  it('links each project to its own project page', () => {
    render(<Projects page={{ content: '', seo: {} }} socials={[]} posts={[]} />);

    const links = screen.getAllByRole('link', { name: 'View project page →' });
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/projects/live-project-with-links',
      '/projects/bare-project',
    ]);
  });
});
