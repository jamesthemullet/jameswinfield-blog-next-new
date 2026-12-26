import type { Line, ProjectProps, Stop } from './types';

/**
 * Lines on the Railway. The Projects Line's Stops come from `projects.json` (see
 * `getProjectsLineStops`); the Blog Line's Stops come from a WordPress category and are
 * resolved once the featured-posts query (a later roadmap step) exists.
 */
export const RAILWAY_LINES: Line[] = [
  { name: 'Projects Line', slug: 'projects', source: { kind: 'projects' } },
  {
    name: 'Engineering Line',
    slug: 'engineering',
    source: { kind: 'wordpress-category', category: 'Engineering' },
  },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getProjectsLineStops(projects: ProjectProps[]): Stop[] {
  return projects.map((project) => ({
    id: slugify(project.name),
    name: project.name,
    kind: 'station',
    zone: project.zone,
    href: '/projects',
  }));
}
