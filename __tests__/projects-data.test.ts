import type { ProjectProps, ProjectStatus, Zone } from '../lib/types';
import data from '../projects.json';

const VALID_ZONES: Zone[] = ['city', 'suburbs', 'countryside'];
const VALID_STATUSES: ProjectStatus[] = ['live', 'in progress', 'retired'];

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

describe('projects.json status', () => {
  const projects = data as ProjectProps[];
  const projectsWithStatus = projects.filter((project) => project.status !== undefined);

  it('has at least one project with a status set', () => {
    expect(projectsWithStatus.length).toBeGreaterThan(0);
  });

  it.each(projectsWithStatus.map((project) => [project.name, project.status]))(
    '%s has a valid status when set',
    (_name, status) => {
      expect(VALID_STATUSES).toContain(status);
    },
  );
});
