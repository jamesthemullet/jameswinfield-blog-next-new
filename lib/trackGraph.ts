import { RAILWAY_LINES } from './railway';
import { RAILWAY_TRACK } from './trackGeometry';
import type { Line, Point, Track } from './types';

const JUNCTION_EPSILON = 0.01;

export type Junction = {
  lineSlug: string;
  loopIndex: number;
  point: Point;
};

export type SignalSection = {
  id: string;
  fromLoopIndex: number;
  toLoopIndex: number;
  points: Point[];
};

export type TrackGraph = {
  junctions: Junction[];
  loopSections: SignalSection[];
};

function isSamePoint(a: Point, b: Point, epsilon = JUNCTION_EPSILON): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) <= epsilon;
}

/**
 * Where each Line's route first reaches the Loop (the city-Zone end of the route, before it
 * continues out to the suburbs and countryside) — the Junction that Loop section belongs to.
 */
function findJunctions(track: Track, lines: Line[]): Junction[] {
  return lines.map((line) => {
    const lineTrack = track.lines[line.slug];
    if (!lineTrack) {
      throw new Error(`No track drawn for Line "${line.slug}" — check trackGeometry.ts`);
    }

    const cityPoint = lineTrack.route[1];
    const loopIndex = track.loop.findIndex((point) => isSamePoint(point, cityPoint));
    if (loopIndex === -1) {
      throw new Error(
        `Line "${line.slug}" doesn't meet the Loop — its hand-drawn angle must land on a Loop point`,
      );
    }

    return { lineSlug: line.slug, loopIndex, point: track.loop[loopIndex] };
  });
}

/**
 * The Loop's points, going forward from `fromIndex` to `toIndex`, wrapping around the end of
 * the array when `toIndex` comes before `fromIndex`.
 */
function loopArc(loop: Point[], fromIndex: number, toIndex: number): Point[] {
  if (fromIndex === toIndex) return [...loop, loop[fromIndex]];
  if (fromIndex < toIndex) return loop.slice(fromIndex, toIndex + 1);
  return [...loop.slice(fromIndex), ...loop.slice(0, toIndex + 1)];
}

/**
 * Splits the Loop into Signal sections at every Junction, since the Loop is the Railway's only
 * shared track (ADR 0003) — a Line's own route out to its terminus is exclusive and needs no
 * Signal. With no Junctions, or just one, the whole Loop is a single section.
 */
function buildLoopSections(loop: Point[], junctionIndices: number[]): SignalSection[] {
  const sorted = Array.from(new Set(junctionIndices)).sort((a, b) => a - b);

  if (sorted.length <= 1) {
    const index = sorted[0] ?? 0;
    return [
      {
        id: 'loop-0',
        fromLoopIndex: index,
        toLoopIndex: index,
        points: loopArc(loop, index, index),
      },
    ];
  }

  return sorted.map((fromIndex, i) => {
    const toIndex = sorted[(i + 1) % sorted.length];
    return {
      id: `loop-${i}`,
      fromLoopIndex: fromIndex,
      toLoopIndex: toIndex,
      points: loopArc(loop, fromIndex, toIndex),
    };
  });
}

/**
 * The Railway's track as a graph: the Loop split into Signal sections at the Junction where
 * each Line joins it. Built from the hand-drawn geometry (`trackGeometry.ts`), ready for the
 * Timetable to schedule Trains over.
 */
export function buildTrackGraph(
  track: Track = RAILWAY_TRACK,
  lines: Line[] = RAILWAY_LINES,
): TrackGraph {
  const junctions = findJunctions(track, lines);
  const loopSections = buildLoopSections(
    track.loop,
    junctions.map((junction) => junction.loopIndex),
  );
  return { junctions, loopSections };
}
