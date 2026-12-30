import { RAILWAY_LINES } from '../lib/railway';
import { buildTimetable, sectionForLineAt } from '../lib/timetable';
import type { TrackGraph } from '../lib/trackGraph';
import { buildTrackGraph } from '../lib/trackGraph';

describe('buildTimetable', () => {
  it('runs one cycle per Loop section', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph, RAILWAY_LINES);
    expect(timetable.cycleLength).toBe(graph.loopSections.length);
    expect(timetable.ticks).toHaveLength(graph.loopSections.length);
  });

  it('never puts two Trains on the same Signal section at the same tick', () => {
    const timetable = buildTimetable();
    timetable.ticks.forEach((entries) => {
      const sectionIds = entries.map((entry) => entry.sectionId);
      expect(new Set(sectionIds).size).toBe(sectionIds.length);
    });
  });

  it('cycles every Train through every section exactly once per cycle', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph, RAILWAY_LINES);
    RAILWAY_LINES.forEach((line) => {
      const visited = timetable.ticks.map(
        (entries) => entries.find((entry) => entry.lineSlug === line.slug)?.sectionId,
      );
      expect(new Set(visited).size).toBe(graph.loopSections.length);
    });
  });

  it('fails loudly instead of shipping a Timetable that cannot be collision-free', () => {
    const oneSection: TrackGraph = {
      junctions: [],
      loopSections: [{ id: 'loop-0', fromLoopIndex: 0, toLoopIndex: 0, points: [] }],
    };
    expect(() => buildTimetable(oneSection, RAILWAY_LINES)).toThrow(
      'Timetable needs one Signal section per Train',
    );
  });

  it('builds an empty Timetable with no Lines', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph, []);
    expect(timetable.cycleLength).toBe(graph.loopSections.length);
    timetable.ticks.forEach((entries) => {
      expect(entries).toHaveLength(0);
    });
  });
});

describe('sectionForLineAt', () => {
  it('matches the Timetable entry for that tick', () => {
    const timetable = buildTimetable();
    const [firstLine] = RAILWAY_LINES;
    timetable.ticks.forEach((_, tick) => {
      const expected = timetable.ticks[tick].find(
        (entry) => entry.lineSlug === firstLine.slug,
      )?.sectionId;
      expect(sectionForLineAt(timetable, firstLine.slug, tick)).toBe(expected);
    });
  });

  it('wraps ticks before and after the cycle', () => {
    const timetable = buildTimetable();
    const [firstLine] = RAILWAY_LINES;
    const atZero = sectionForLineAt(timetable, firstLine.slug, 0);
    expect(sectionForLineAt(timetable, firstLine.slug, timetable.cycleLength)).toBe(atZero);
    expect(sectionForLineAt(timetable, firstLine.slug, -timetable.cycleLength)).toBe(atZero);
  });

  it('throws for a Line with no scheduled Train', () => {
    const timetable = buildTimetable();
    expect(() => sectionForLineAt(timetable, 'not-a-line', 0)).toThrow(
      'No Train scheduled for Line "not-a-line"',
    );
  });
});
