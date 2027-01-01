import { getFeaturedPostsByCategory, type PostsConnection } from './api';
import type { Line, PlacedStop, ProjectProps, Railway, RailwayWarning, Stop, Zone } from './types';
import { getMatchingProject } from './utils';

/**
 * Placeholder capacity until feature 6 draws each Line's real track geometry and Slots.
 */
const DEFAULT_SLOTS_PER_ZONE: Record<Zone, number> = { city: 4, suburbs: 6, countryside: 8 };

/**
 * Lines on the Railway. The Projects Line's Stops come from `projects.json` (see
 * `getProjectsLineStops`); the Blog Line's Stops come from a WordPress category and are
 * resolved once the featured-posts query (a later roadmap step) exists.
 */
export const RAILWAY_LINES: Line[] = [
  {
    name: 'Projects Line',
    slug: 'projects',
    source: { kind: 'projects' },
    slotsPerZone: DEFAULT_SLOTS_PER_ZONE,
  },
  {
    name: 'Engineering Line',
    slug: 'engineering',
    source: { kind: 'wordpress-category', category: 'Engineering' },
    slotsPerZone: DEFAULT_SLOTS_PER_ZONE,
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
    summary: project.why,
    image: project.screenshot,
  }));
}

/**
 * Fetches the `featured`-tagged posts for every Blog Line's WordPress category, newest first,
 * at most 8 per Line. Placing these into Stops happens in `buildRailway()` (a later roadmap step).
 */
export async function getFeaturedPostsForBlogLines(
  lines: Line[] = RAILWAY_LINES,
): Promise<Record<string, PostsConnection>> {
  const blogLines = lines.filter((line) => line.source.kind === 'wordpress-category');

  const entries = await Promise.all(
    blogLines.map(async (line) => {
      const source = line.source as { kind: 'wordpress-category'; category: string };
      const posts = await getFeaturedPostsByCategory(source.category);
      return [line.slug, posts ?? { edges: [] }] as const;
    }),
  );

  return Object.fromEntries(entries);
}

/**
 * Places each Line's Stops into Slots by Zone, in the order given, up to each Zone's capacity
 * (`line.slotsPerZone`). A Stop beyond its Zone's Slots is left in `overflow`: not on the
 * Railway, but still reachable through the site's ordinary pages (ADR 0002). `warnings` lists
 * every Line/Zone that is full, so a Line running out of Slots doesn't fail silently.
 *
 * Takes each Line's Stops as already-built content (e.g. `getProjectsLineStops`); converting
 * featured posts into Halt Stops, including which Zone each Halt belongs to, is not yet wired in.
 */
export function buildRailway(lines: Line[], stopsByLine: Record<string, Stop[]>): Railway {
  const warnings: RailwayWarning[] = [];

  const railwayLines = lines.map((line) => {
    const stops = stopsByLine[line.slug] ?? [];
    const placed: PlacedStop[] = [];
    const overflow: Stop[] = [];
    const usedPerZone: Partial<Record<Zone, number>> = {};
    const fullZones = new Set<Zone>();

    for (const stop of stops) {
      const capacity = line.slotsPerZone[stop.zone];
      const index = usedPerZone[stop.zone] ?? 0;
      if (index >= capacity) {
        overflow.push(stop);
        fullZones.add(stop.zone);
        continue;
      }
      placed.push({ ...stop, slot: { zone: stop.zone, index } });
      usedPerZone[stop.zone] = index + 1;
    }

    for (const zone of fullZones) {
      warnings.push({ line: line.slug, zone });
    }

    return { line, stops: placed, overflow };
  });

  return { lines: railwayLines, warnings };
}

/**
 * Ids of every Stop that is an Interchange: a Halt whose content matches a project also shown
 * as a Station (feature 2's matcher, run on the Stop's own name), plus that Station itself.
 */
export function findInterchangeStopIds(railway: Railway, projects: ProjectProps[]): Set<string> {
  const stationIdsByProjectName = new Map<string, string>();
  for (const { stops } of railway.lines) {
    for (const stop of stops) {
      if (stop.kind === 'station') stationIdsByProjectName.set(stop.name, stop.id);
    }
  }

  const interchangeIds = new Set<string>();
  for (const { stops } of railway.lines) {
    for (const stop of stops) {
      if (stop.kind !== 'halt') continue;
      const match = getMatchingProject({ slug: stop.id, title: stop.name }, projects);
      const stationId = match && stationIdsByProjectName.get(match.name);
      if (!stationId) continue;
      interchangeIds.add(stop.id);
      interchangeIds.add(stationId);
    }
  }
  return interchangeIds;
}
