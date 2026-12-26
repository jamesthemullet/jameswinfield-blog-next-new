import { getProjectsLineStops, RAILWAY_LINES } from '../lib/railway';
import type { ProjectProps, StopKind, Zone } from '../lib/types';
import data from '../projects.json';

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
