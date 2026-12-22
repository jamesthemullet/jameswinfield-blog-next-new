import type { ProjectProps, Zone } from '../lib/types';
import data from '../projects.json';

const VALID_ZONES: Zone[] = ['city', 'suburbs', 'countryside'];

describe('projects.json zones', () => {
  const projects = data as ProjectProps[];

  it('has at least one project to check', () => {
    expect(projects.length).toBeGreaterThan(0);
  });

  it.each(projects.map((project) => [project.name, project.zone]))(
    '%s has a valid zone',
    (_name, zone) => {
      expect(VALID_ZONES).toContain(zone);
    },
  );
});
