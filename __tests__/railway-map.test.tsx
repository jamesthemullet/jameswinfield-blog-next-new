import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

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

import RailwayMap from '../components/railway-map';
import { buildRailway } from '../lib/railway';
import type { TrackGraph } from '../lib/trackGraph';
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
  summary: 'A database of pubs.',
  image: '/images/pubdb.png',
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

  it('renders a button for each placed Stop, named for its Line and the Stop', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.getByRole('button', { name: 'Projects Line: PubDB' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('renders no button for a Stop that overflowed its Zone', () => {
    const fullLine: Line = { ...line, slotsPerZone: { city: 0, suburbs: 0, countryside: 0 } };
    const railway = buildRailway([fullLine], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('draws the route for every configured Line', () => {
    const railway = buildRailway([line], { projects: [] });

    const { container } = render(<RailwayMap railway={railway} track={track} />);

    expect(container.querySelectorAll('polyline').length).toBe(1);
  });

  it('shows no summary card until a Stop is activated', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('opens a summary card with the screenshot, why text and a link through on click', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Projects Line: PubDB' }));

    const card = screen.getByRole('region', { name: 'PubDB summary' });
    expect(card).toBeInTheDocument();
    expect(screen.getByText('A database of pubs.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'PubDB screenshot' })).toHaveAttribute(
      'src',
      '/images/pubdb.png',
    );
    expect(screen.getByRole('link', { name: 'View PubDB →' })).toHaveAttribute('href', '/projects');
    expect(screen.getByRole('button', { name: 'Projects Line: PubDB' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('opens the summary card when a Stop is activated with the keyboard', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Projects Line: PubDB' }), {
      key: 'Enter',
    });

    expect(screen.getByRole('region', { name: 'PubDB summary' })).toBeInTheDocument();
  });

  it('moves focus to the close button when the card opens', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Projects Line: PubDB' }));

    expect(screen.getByRole('button', { name: 'Close PubDB summary' })).toHaveFocus();
  });

  it('closes the card and returns focus to the Stop on Escape', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);
    const stopButton = screen.getByRole('button', { name: 'Projects Line: PubDB' });
    fireEvent.click(stopButton);
    fireEvent.keyDown(screen.getByRole('region', { name: 'PubDB summary' }), { key: 'Escape' });

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(stopButton).toHaveFocus();
  });

  it('closes the card when its close button is clicked', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Projects Line: PubDB' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close PubDB summary' }));

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('draws no Junctions or Signals without a trackGraph', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    const { container } = render(<RailwayMap railway={railway} track={track} />);

    expect(
      container.querySelectorAll('[data-testid="junction"], [data-testid="signal"]'),
    ).toHaveLength(0);
  });

  it('draws a Junction for every Line and a Signal for every shared track section', () => {
    const railway = buildRailway([line], { projects: [pubdb] });
    const trackGraph: TrackGraph = {
      junctions: [{ lineSlug: 'projects', loopIndex: 0, point: { x: 10, y: 0 } }],
      loopSections: [
        {
          id: 'loop-0',
          fromLoopIndex: 0,
          toLoopIndex: 1,
          points: [
            { x: 10, y: 0 },
            { x: 10, y: 10 },
          ],
        },
        {
          id: 'loop-1',
          fromLoopIndex: 1,
          toLoopIndex: 0,
          points: [
            { x: 10, y: 10 },
            { x: 0, y: 0 },
          ],
        },
      ],
    };

    const { container } = render(
      <RailwayMap railway={railway} track={track} trackGraph={trackGraph} />,
    );

    const junctions = container.querySelectorAll('[data-testid="junction"]');
    expect(junctions).toHaveLength(1);
    expect(junctions[0]).toHaveAttribute('data-line', 'Projects Line');
    expect(container.querySelectorAll('[data-testid="signal"]')).toHaveLength(2);
  });

  it('draws no Signals when the shared track is a single section', () => {
    const railway = buildRailway([line], { projects: [pubdb] });
    const trackGraph: TrackGraph = {
      junctions: [{ lineSlug: 'projects', loopIndex: 0, point: { x: 10, y: 0 } }],
      loopSections: [{ id: 'loop-0', fromLoopIndex: 0, toLoopIndex: 0, points: [{ x: 10, y: 0 }] }],
    };

    const { container } = render(
      <RailwayMap railway={railway} track={track} trackGraph={trackGraph} />,
    );

    expect(container.querySelectorAll('[data-testid="signal"]')).toHaveLength(0);
  });

  it("names an Interchange Stop's button with (Interchange)", () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} interchangeStopIds={new Set(['pubdb'])} />);

    expect(
      screen.getByRole('button', { name: 'Projects Line: PubDB (Interchange)' }),
    ).toBeInTheDocument();
  });

  it('does not mark a Stop as an Interchange when it is not in interchangeStopIds', () => {
    const railway = buildRailway([line], { projects: [pubdb] });

    render(<RailwayMap railway={railway} track={track} interchangeStopIds={new Set()} />);

    expect(screen.getByRole('button', { name: 'Projects Line: PubDB' })).toBeInTheDocument();
  });
});
