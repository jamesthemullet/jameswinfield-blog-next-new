import { getFeaturedPostsForBlogLines, getProjectsLineStops, RAILWAY_LINES } from '../lib/railway';
import type { Line, ProjectProps, StopKind, Zone } from '../lib/types';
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
