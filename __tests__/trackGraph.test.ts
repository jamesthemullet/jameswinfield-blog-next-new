import { RAILWAY_LINES } from '../lib/railway';
import { isPointOnPolyline, RAILWAY_TRACK } from '../lib/trackGeometry';
import { buildTrackGraph } from '../lib/trackGraph';
import type { Line, Track } from '../lib/types';

describe('buildTrackGraph', () => {
  it('finds a Junction for every configured Line', () => {
    const { junctions } = buildTrackGraph();
    expect(junctions.map((junction) => junction.lineSlug).sort()).toEqual(
      RAILWAY_LINES.map((line) => line.slug).sort(),
    );
  });

  it('places every Junction on the Loop', () => {
    const { junctions } = buildTrackGraph();
    junctions.forEach((junction) => {
      expect(RAILWAY_TRACK.loop[junction.loopIndex]).toEqual(junction.point);
    });
  });

  it('splits the Loop into one Signal section per Junction', () => {
    const { junctions, loopSections } = buildTrackGraph();
    expect(loopSections).toHaveLength(junctions.length);
  });

  it('covers the whole Loop with no gaps, each section ending where the next begins', () => {
    const { loopSections } = buildTrackGraph();
    loopSections.forEach((section, index) => {
      const next = loopSections[(index + 1) % loopSections.length];
      expect(section.toLoopIndex).toBe(next.fromLoopIndex);
    });
  });

  it('keeps every Signal section point on the Loop', () => {
    const { loopSections } = buildTrackGraph();
    loopSections.forEach((section) => {
      section.points.forEach((point) => {
        expect(isPointOnPolyline(point, RAILWAY_TRACK.loop.concat(RAILWAY_TRACK.loop[0]))).toBe(
          true,
        );
      });
    });
  });

  it('throws when a Line has no track drawn for it', () => {
    const missingLine: Line = {
      name: 'Missing Line',
      slug: 'missing',
      source: { kind: 'projects' },
      slotsPerZone: { city: 1, suburbs: 1, countryside: 1 },
    };
    expect(() => buildTrackGraph(RAILWAY_TRACK, [missingLine])).toThrow('No track drawn');
  });

  it('treats the whole Loop as one Signal section when there are no Lines', () => {
    const { junctions, loopSections } = buildTrackGraph(RAILWAY_TRACK, []);
    expect(junctions).toHaveLength(0);
    expect(loopSections).toHaveLength(1);
  });

  it('treats the whole Loop as one Signal section with a single Line', () => {
    const track: Track = RAILWAY_TRACK;
    const [firstLine] = RAILWAY_LINES;
    const { loopSections } = buildTrackGraph(track, [firstLine]);
    expect(loopSections).toHaveLength(1);
  });
});
