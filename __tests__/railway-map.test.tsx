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

import RailwayMap from '../components/railway-map';
import { buildRailway } from '../lib/railway';
import type { Line, Stop, Track } from '../lib/types';

const line: Line = {
  name: 'Projects Line',
  slug: 'projects',
  source: { kind: 'projects' },
  slotsPerZone: { city: 1, suburbs: 0, countryside: 0 },
};

const pubdb: Stop = {
  id: 'pubdb',
  name: 'PubDB',
  kind: 'station',
  zone: 'city',
  href: '/projects',
};

const track: Track = {
  loop: [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ],
  lines: {
    projects: {
      route: [
        { x: 500, y: 500 },
        { x: 660, y: 500 },
      ],
      slots: { city: [{ x: 580, y: 500 }], suburbs: [], countryside: [] },
    },
  },
};

describe('RailwayMap', () => {
  it('renders Central', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.getByText('Central')).toBeInTheDocument();
  });

  it('renders a link for each placed Stop, named for its Line and the Stop', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.getByRole('link', { name: 'Projects Line: PubDB' })).toHaveAttribute(
      'href',
      '/projects',
    );
  });

  it('renders no link for a Stop that overflowed its Zone', () => {
    const fullLine: Line = { ...line, slotsPerZone: { city: 0, suburbs: 0, countryside: 0 } };
    const railway = buildRailway([fullLine], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('draws the route for every configured Line', () => {
    const railway = buildRailway([line], { projects: [] });

    const { container } = render(<RailwayMap railway={railway} track={track} />);

    expect(container.querySelectorAll('polyline').length).toBe(1);
  });
});
