import { RAILWAY_LINES } from './railway';
import { buildTrackGraph, type TrackGraph } from './trackGraph';
import type { Line } from './types';

export type TimetableEntry = {
  lineSlug: string;
  sectionId: string;
};

export type Timetable = {
  cycleLength: number;
  ticks: TimetableEntry[][];
};

/**
 * One Train per Line takes a turn in the Loop's Signal sections, each Train offset from the
 * next by one section and all moving the same direction at the same speed. That offset stays
 * constant forever, so two Trains can never land on the same section at the same tick — this
 * holds by construction and needs no simulation to prove (ADR 0003). It only works with at most
 * one Train per section, so with more Trains than sections it fails loudly instead of shipping
 * a Timetable that can't be collision-free.
 */
export function buildTimetable(
  graph: TrackGraph = buildTrackGraph(),
  lines: Line[] = RAILWAY_LINES,
): Timetable {
  const sectionCount = graph.loopSections.length;
  if (lines.length > sectionCount) {
    throw new Error(
      `Timetable needs one Signal section per Train: ${lines.length} Lines but only ${sectionCount} Loop section(s)`,
    );
  }

  const cycleLength = sectionCount;
  const ticks = Array.from({ length: cycleLength }, (_, tick) =>
    lines.map((line, lineOffset) => ({
      lineSlug: line.slug,
      sectionId: graph.loopSections[(tick + lineOffset) % cycleLength].id,
    })),
  );

  return { cycleLength, ticks };
}

/**
 * The Signal section a Line's Train holds at a given tick, wrapping around the cycle.
 */
export function sectionForLineAt(timetable: Timetable, lineSlug: string, tick: number): string {
  const index = ((tick % timetable.cycleLength) + timetable.cycleLength) % timetable.cycleLength;
  const entry = timetable.ticks[index].find((candidate) => candidate.lineSlug === lineSlug);
  if (!entry) {
    throw new Error(`No Train scheduled for Line "${lineSlug}"`);
  }
  return entry.sectionId;
}
