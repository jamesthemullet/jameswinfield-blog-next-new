import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: require('dompurify'),
}));

jest.mock('next/router', () => ({
  useRouter: () => ({ asPath: '/projects/pubdb-api' }),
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

import ProjectPage from '../pages/projects/[slug]';

const project = {
  name: 'PubDB API',
  builtAt: '2023-05-21',
  why: 'Why I built it.',
  learn: 'What I learnt.',
  different: 'What I would change.',
  zone: 'city' as const,
  url: 'https://example.com',
  repo: 'https://github.com/example/pubdb-api',
  status: 'live' as const,
  technologies: ['Node.js'],
};

describe('ProjectPage', () => {
  it('renders the project name, status, dates and links', () => {
    render(<ProjectPage project={project} socials={{ content: '' }} />);

    expect(screen.getByRole('heading', { name: 'PubDB API' })).toBeInTheDocument();
    expect(screen.getByText('live')).toBeInTheDocument();
    expect(screen.getByText('May 2023')).toBeInTheDocument();
    expect(screen.getByText('Why I built it.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Visit site/ })).toHaveAttribute(
      'href',
      'https://example.com',
    );
    expect(screen.getByRole('link', { name: /View code/ })).toHaveAttribute(
      'href',
      'https://github.com/example/pubdb-api',
    );
    expect(screen.getByRole('link', { name: /Back to all projects/ })).toHaveAttribute(
      'href',
      '/projects',
    );
  });

  it('omits the status badge and external links when the project has none', () => {
    const { url, repo, status, ...bare } = project;
    render(<ProjectPage project={bare} socials={{ content: '' }} />);

    expect(screen.queryByText('live')).not.toBeInTheDocument();
    expect(screen.queryByText('Visit site')).not.toBeInTheDocument();
    expect(screen.queryByText('View code')).not.toBeInTheDocument();
  });
});
