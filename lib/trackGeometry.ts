import { RAILWAY_LINES } from './railway';
import type { Line, LineTrack, Point, Track, Zone } from './types';

/**
 * Central sits at the middle of the coordinate space; Zones are concentric rings running
 * outward from it, nearest-to-furthest: city, suburbs, countryside (ADR 0002).
 */
export const CENTER: Point = { x: 500, y: 500 };

export const ZONE_RADIUS: Record<Zone, number> = { city: 160, suburbs: 320, countryside: 480 };

const LOOP_POINT_COUNT = 12;

/**
 * Each Line's compass heading out of Central, drawn by hand so Lines fan out without
 * overlapping. A new Line needs an entry here before its track can be drawn.
 */
const LINE_ANGLES: Record<string, number> = { projects: 0, engineering: 180 };

function pointOnRay(angleDegrees: number, radius: number): Point {
  const angle = (angleDegrees * Math.PI) / 180;
  return { x: CENTER.x + radius * Math.cos(angle), y: CENTER.y + radius * Math.sin(angle) };
}

function slotsAlongSegment(from: Point, to: Point, count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 1) / (count + 1);
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

function angleForLine(slug: string): number {
  const angle = LINE_ANGLES[slug];
  if (angle === undefined) {
    throw new Error(`No hand-drawn angle for Line "${slug}" — add one to LINE_ANGLES`);
  }
  return angle;
}

function buildLineTrack(line: Line): LineTrack {
  const angle = angleForLine(line.slug);
  const route = [0, ZONE_RADIUS.city, ZONE_RADIUS.suburbs, ZONE_RADIUS.countryside].map((radius) =>
    pointOnRay(angle, radius),
  );

  return {
    route,
    slots: {
      city: slotsAlongSegment(route[0], route[1], line.slotsPerZone.city),
      suburbs: slotsAlongSegment(route[1], route[2], line.slotsPerZone.suburbs),
      countryside: slotsAlongSegment(route[2], route[3], line.slotsPerZone.countryside),
    },
  };
}

function buildLoop(): Point[] {
  return Array.from({ length: LOOP_POINT_COUNT }, (_, index) =>
    pointOnRay((360 / LOOP_POINT_COUNT) * index, ZONE_RADIUS.city),
  );
}

/**
 * Distance from a point to the nearest point on a line segment.
 */
function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - a.x, point.y - a.y);

  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  const closest = { x: a.x + t * dx, y: a.y + t * dy };
  return Math.hypot(point.x - closest.x, point.y - closest.y);
}

/**
 * Whether a point lies on any segment of a polyline, within a small tolerance for
 * floating-point drift.
 */
export function isPointOnPolyline(point: Point, polyline: Point[], epsilon = 0.01): boolean {
  for (let i = 0; i < polyline.length - 1; i++) {
    if (distanceToSegment(point, polyline[i], polyline[i + 1]) <= epsilon) return true;
  }
  return false;
}

/**
 * The Railway's hand-drawn track: the Loop, plus each configured Line's route and the Slot
 * coordinates placed along it (ADR 0002). No Stops are placed here — that is `buildRailway()`.
 */
export const RAILWAY_TRACK: Track = {
  loop: buildLoop(),
  lines: Object.fromEntries(RAILWAY_LINES.map((line) => [line.slug, buildLineTrack(line)])),
};
