import { playbackAt } from '../lib/playback';
import { buildTimetable } from '../lib/timetable';
import { buildTrackGraph, type TrackGraph } from '../lib/trackGraph';

describe('playbackAt', () => {
  it('places every scheduled Train at the start of its section at progress 0', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph);
    const frame = playbackAt(0, timetable, graph);

    expect(frame.trains).toHaveLength(timetable.ticks[0].length);
    frame.trains.forEach((train) => {
      const section = graph.loopSections.find((candidate) => candidate.id === train.sectionId);
      expect(train.position).toEqual(section?.points[0]);
    });
  });

  it('interpolates a Train halfway along a two-point section', () => {
    const graph: TrackGraph = {
      junctions: [],
      loopSections: [
        {
          id: 'loop-0',
          fromLoopIndex: 0,
          toLoopIndex: 1,
          points: [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
        },
      ],
    };
    const timetable = buildTimetable(graph, [
      {
        name: 'Test',
        slug: 'test',
        source: { kind: 'projects' },
        slotsPerZone: { city: 0, suburbs: 0, countryside: 0 },
      },
    ]);

    const frame = playbackAt(0.5, timetable, graph);

    expect(frame.trains).toEqual([
      { lineSlug: 'test', sectionId: 'loop-0', position: { x: 5, y: 0 }, heading: 0 },
    ]);
  });

  it('faces a Train in the direction of travel along its section', () => {
    const graph: TrackGraph = {
      junctions: [],
      loopSections: [
        {
          id: 'loop-0',
          fromLoopIndex: 0,
          toLoopIndex: 1,
          points: [
            { x: 0, y: 0 },
            { x: 0, y: 10 },
          ],
        },
      ],
    };
    const timetable = buildTimetable(graph, [
      {
        name: 'Test',
        slug: 'test',
        source: { kind: 'projects' },
        slotsPerZone: { city: 0, suburbs: 0, countryside: 0 },
      },
    ]);

    const frame = playbackAt(0.25, timetable, graph);

    expect(frame.trains[0].heading).toBe(90);
  });

  it('marks every section a Train currently holds as occupied, and every other as clear', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph);
    const frame = playbackAt(0, timetable, graph);

    const heldIds = new Set(timetable.ticks[0].map((entry) => entry.sectionId));
    frame.signals.forEach((signal) => {
      expect(signal.occupied).toBe(heldIds.has(signal.sectionId));
    });
    expect(frame.signals).toHaveLength(graph.loopSections.length);
  });

  it('wraps time before and after the cycle to the same frame', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph);

    const atZero = playbackAt(0, timetable, graph);
    expect(playbackAt(timetable.cycleLength, timetable, graph)).toEqual(atZero);
    expect(playbackAt(-timetable.cycleLength, timetable, graph)).toEqual(atZero);
  });

  it('gives the same frame when called again with the same time, so pausing and resuming picks up exactly where it was', () => {
    const graph = buildTrackGraph();
    const timetable = buildTimetable(graph);

    const first = playbackAt(2.7, timetable, graph);
    const second = playbackAt(2.7, timetable, graph);
    expect(second).toEqual(first);
  });

  it('returns no Trains or Signals for an empty Timetable', () => {
    const graph: TrackGraph = { junctions: [], loopSections: [] };
    const timetable = buildTimetable(graph, []);
    expect(playbackAt(0, timetable, graph)).toEqual({ trains: [], signals: [] });
  });

  it('throws if the Timetable references a section the graph does not have', () => {
    const graph: TrackGraph = { junctions: [], loopSections: [] };
    const timetable = {
      cycleLength: 1,
      ticks: [[{ lineSlug: 'test', sectionId: 'missing-section' }]],
    };
    expect(() => playbackAt(0, timetable, graph)).toThrow(
      'Timetable references unknown Signal section "missing-section"',
    );
  });
});
