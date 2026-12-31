import {
  buildRailway,
  findInterchangeStopIds,
  getFeaturedPostsForBlogLines,
  getProjectsLineStops,
  RAILWAY_LINES,
} from '../lib/railway';
import type { Line, ProjectProps, Stop, StopKind, Zone } from '../lib/types';
import data from '../projects.json';

function mockFetchOnce(response: Partial<Response> & { json: () => Promise<unknown> }) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: new Headers({ 'content-type': 'application/json' }),
    ...response,
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

const VALID_ZONES: Zone[] = ['city', 'suburbs', 'countryside'];
const VALID_STOP_KINDS: StopKind[] = ['station', 'halt'];

describe('RAILWAY_LINES', () => {
  it('has at least one Line', () => {
    expect(RAILWAY_LINES.length).toBeGreaterThan(0);
  });

  it('has a unique slug for every Line', () => {
    const slugs = RAILWAY_LINES.map((line) => line.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('includes the Projects Line', () => {
    const projectsLine = RAILWAY_LINES.find((line) => line.source.kind === 'projects');
    expect(projectsLine).toBeDefined();
  });

  it('includes a Blog Line sourced from a WordPress category', () => {
    const blogLine = RAILWAY_LINES.find((line) => line.source.kind === 'wordpress-category');
    expect(blogLine).toBeDefined();
    expect(
      blogLine?.source.kind === 'wordpress-category' ? blogLine.source.category : undefined,
    ).toBeTruthy();
  });
});

describe('getProjectsLineStops', () => {
  const projects = data as ProjectProps[];
  const stops = getProjectsLineStops(projects);

  it('returns one Stop per project', () => {
    expect(stops.length).toBe(projects.length);
  });

  it('has a unique id for every Stop', () => {
    const ids = stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(stops.map((stop) => [stop.name, stop]))('%s is a valid Stop', (_name, stop) => {
    expect(VALID_STOP_KINDS).toContain(stop.kind);
    expect(VALID_ZONES).toContain(stop.zone);
    expect(stop.href).toBeTruthy();
  });

  it('marks every project Stop as a station', () => {
    expect(stops.every((stop) => stop.kind === 'station')).toBe(true);
  });

  it('carries over each project zone', () => {
    stops.forEach((stop, index) => {
      expect(stop.zone).toBe(projects[index].zone);
    });
  });
});

describe('getFeaturedPostsForBlogLines', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches featured posts for each Blog Line, keyed by Line slug', async () => {
    const posts = { edges: [{ node: { title: 'A post', slug: 'a-post', date: '2026-01-01' } }] };
    const fetchMock = mockFetchOnce({ json: async () => ({ data: { posts } }) });

    const result = await getFeaturedPostsForBlogLines();

    const blogLine = RAILWAY_LINES.find((line) => line.source.kind === 'wordpress-category');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ [blogLine.slug]: posts });
  });

  it('skips Lines not sourced from a WordPress category', async () => {
    const lines: Line[] = [
      { name: 'Projects Line', slug: 'projects', source: { kind: 'projects' } },
    ];

    const result = await getFeaturedPostsForBlogLines(lines);

    expect(result).toEqual({});
  });

  it('falls back to an empty connection when the API returns no posts', async () => {
    mockFetchOnce({ json: async () => ({ data: {} }) });
    const lines: Line[] = [
      { name: 'Blog Line', slug: 'blog', source: { kind: 'wordpress-category', category: 'Blog' } },
    ];

    const result = await getFeaturedPostsForBlogLines(lines);

    expect(result).toEqual({ blog: { edges: [] } });
  });
});

describe('buildRailway', () => {
  function stop(id: string, zone: Zone): Stop {
    return { id, name: id, kind: 'station', zone, href: `/projects#${id}` };
  }

  const line: Line = {
    name: 'Projects Line',
    slug: 'projects',
    source: { kind: 'projects' },
    slotsPerZone: { city: 2, suburbs: 1, countryside: 0 },
  };

  it('places Stops into Slots by Zone, in order, starting at index 0', () => {
    const stops = [stop('a', 'city'), stop('b', 'city')];

    const { lines } = buildRailway([line], { projects: stops });

    expect(lines[0].stops).toEqual([
      { ...stops[0], slot: { zone: 'city', index: 0 } },
      { ...stops[1], slot: { zone: 'city', index: 1 } },
    ]);
    expect(lines[0].overflow).toEqual([]);
  });

  it('overflows a Stop once its Zone is full, and warns about that Line and Zone', () => {
    const stops = [stop('a', 'city'), stop('b', 'city'), stop('c', 'city')];

    const { lines, warnings } = buildRailway([line], { projects: stops });

    expect(lines[0].stops.map((placedStop) => placedStop.id)).toEqual(['a', 'b']);
    expect(lines[0].overflow).toEqual([stops[2]]);
    expect(warnings).toEqual([{ line: 'projects', zone: 'city' }]);
  });

  it('warns for a Zone with no Slots as soon as it has any Stop', () => {
    const stops = [stop('a', 'countryside')];

    const { lines, warnings } = buildRailway([line], { projects: stops });

    expect(lines[0].stops).toEqual([]);
    expect(lines[0].overflow).toEqual(stops);
    expect(warnings).toEqual([{ line: 'projects', zone: 'countryside' }]);
  });

  it('keeps each Line, and each Zone within a Line, independent', () => {
    const otherLine: Line = {
      name: 'Engineering Line',
      slug: 'engineering',
      source: { kind: 'wordpress-category', category: 'Engineering' },
      slotsPerZone: { city: 0, suburbs: 1, countryside: 1 },
    };

    const { lines, warnings } = buildRailway([line, otherLine], {
      projects: [stop('a', 'city'), stop('b', 'suburbs')],
      engineering: [stop('c', 'suburbs')],
    });

    expect(lines[0].stops.map((placedStop) => placedStop.id)).toEqual(['a', 'b']);
    expect(lines[1].stops.map((placedStop) => placedStop.id)).toEqual(['c']);
    expect(warnings).toEqual([]);
  });

  it('builds every configured Line even with no Stops for it', () => {
    const { lines, warnings } = buildRailway([line], {});

    expect(lines[0].stops).toEqual([]);
    expect(lines[0].overflow).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('places real Stops from getProjectsLineStops within RAILWAY_LINES capacity', () => {
    const projects = data as ProjectProps[];
    const stops = getProjectsLineStops(projects);
    const projectsLine = RAILWAY_LINES.find(
      (railwayLine) => railwayLine.source.kind === 'projects',
    );
    if (!projectsLine) throw new Error('expected a Projects Line in RAILWAY_LINES');

    const { lines, warnings } = buildRailway(RAILWAY_LINES, { [projectsLine.slug]: stops });

    const projectsResult = lines.find((result) => result.line.slug === projectsLine.slug);
    if (!projectsResult) throw new Error('expected a result for the Projects Line');

    expect(projectsResult.stops.length + projectsResult.overflow.length).toBe(stops.length);
    expect(Array.isArray(warnings)).toBe(true);
  });
});

describe('findInterchangeStopIds', () => {
  function halt(id: string, name: string): Stop {
    return { id, name, kind: 'halt', zone: 'city', href: `/blog/${id}` };
  }

  function station(id: string, name: string): Stop {
    return { id, name, kind: 'station', zone: 'city', href: '/projects' };
  }

  const project: ProjectProps = {
    name: 'PubDB',
    why: 'A database of pubs.',
    learn: 'Lots.',
    different: 'Nothing else maps pubs like this.',
    zone: 'city',
  };

  const projectsLine: Line = {
    name: 'Projects Line',
    slug: 'projects',
    source: { kind: 'projects' },
    slotsPerZone: { city: 1, suburbs: 0, countryside: 0 },
  };

  const blogLine: Line = {
    name: 'Engineering Line',
    slug: 'engineering',
    source: { kind: 'wordpress-category', category: 'Engineering' },
    slotsPerZone: { city: 1, suburbs: 0, countryside: 0 },
  };

  it('marks a Halt and its matching Station as Interchanges', () => {
    const railway = buildRailway([projectsLine, blogLine], {
      projects: [station('pubdb', 'PubDB')],
      engineering: [halt('building-pubdb', 'Building PubDB')],
    });

    const interchangeIds = findInterchangeStopIds(railway, [project]);

    expect(interchangeIds).toEqual(new Set(['pubdb', 'building-pubdb']));
  });

  it('leaves a Halt that matches no project out of the result', () => {
    const railway = buildRailway([projectsLine, blogLine], {
      projects: [station('pubdb', 'PubDB')],
      engineering: [halt('a-post', 'Something unrelated')],
    });

    const interchangeIds = findInterchangeStopIds(railway, [project]);

    expect(interchangeIds).toEqual(new Set());
  });

  it('leaves a matching Halt out when its project has no Station on the Railway', () => {
    const railway = buildRailway([blogLine], {
      engineering: [halt('building-pubdb', 'Building PubDB')],
    });

    const interchangeIds = findInterchangeStopIds(railway, [project]);

    expect(interchangeIds).toEqual(new Set());
  });

  it('returns an empty set when there are no Halts', () => {
    const railway = buildRailway([projectsLine], { projects: [station('pubdb', 'PubDB')] });

    const interchangeIds = findInterchangeStopIds(railway, [project]);

    expect(interchangeIds).toEqual(new Set());
  });
});
