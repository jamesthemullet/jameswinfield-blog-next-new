import { buildTimetable, type Timetable } from './timetable';
import { buildTrackGraph, type TrackGraph } from './trackGraph';
import type { Point } from './types';

export type TrainFrame = {
  lineSlug: string;
  sectionId: string;
  position: Point;
  heading: number;
};

export type SignalFrame = {
  sectionId: string;
  occupied: boolean;
};

export type PlaybackFrame = {
  trains: TrainFrame[];
  signals: SignalFrame[];
};

/**
 * The position and compass heading a given fraction of the way along a Signal section's
 * points, measured by distance so a Train moves at constant speed over unevenly spaced points.
 * A section with one point, or one of zero length, has no direction to face, so heading is 0.
 */
function positionAlong(points: Point[], progress: number): { position: Point; heading: number } {
  if (points.length === 1) return { position: points[0], heading: 0 };

  const segmentLengths = points
    .slice(1)
    .map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
  const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);

  if (totalLength === 0) return { position: points[0], heading: 0 };

  const target = progress * totalLength;
  let travelled = 0;
  for (let i = 0; i < segmentLengths.length; i++) {
    const segmentLength = segmentLengths[i];
    if (travelled + segmentLength >= target || i === segmentLengths.length - 1) {
      const from = points[i];
      const to = points[i + 1];
      const segmentProgress = segmentLength === 0 ? 0 : (target - travelled) / segmentLength;
      const position: Point = {
        x: from.x + (to.x - from.x) * segmentProgress,
        y: from.y + (to.y - from.y) * segmentProgress,
      };
      const heading = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
      return { position, heading: (heading + 360) % 360 };
    }
    travelled += segmentLength;
  }

  return { position: points[points.length - 1], heading: 0 };
}

/**
 * Every Train's position and heading, and every Signal section's occupied/clear state, at a
 * point in the Timetable's cycle (ADR 0003). `time` is measured in ticks and can be any real
 * number: its whole part selects the tick and its fractional part is how far through that tick
 * a Train has travelled along the section it holds. This is pure and stateless — the same
 * `time` always produces the same frame, so pausing and resuming the Railway is just calling
 * this again later with the time it was paused at.
 */
export function playbackAt(
  time: number,
  timetable: Timetable = buildTimetable(),
  graph: TrackGraph = buildTrackGraph(),
): PlaybackFrame {
  const { cycleLength, ticks } = timetable;
  if (cycleLength === 0) return { trains: [], signals: [] };

  const wrapped = ((time % cycleLength) + cycleLength) % cycleLength;
  const tickIndex = Math.floor(wrapped);
  const progress = wrapped - tickIndex;

  const entries = ticks[tickIndex];
  const heldSectionIds = new Set(entries.map((entry) => entry.sectionId));

  const trains = entries.map((entry) => {
    const section = graph.loopSections.find((candidate) => candidate.id === entry.sectionId);
    if (!section) {
      throw new Error(`Timetable references unknown Signal section "${entry.sectionId}"`);
    }
    const { position, heading } = positionAlong(section.points, progress);
    return { lineSlug: entry.lineSlug, sectionId: entry.sectionId, position, heading };
  });

  const signals = graph.loopSections.map((section) => ({
    sectionId: section.id,
    occupied: heldSectionIds.has(section.id),
  }));

  return { trains, signals };
}
