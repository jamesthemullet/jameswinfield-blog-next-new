import { RAILWAY_LINES } from '../lib/railway';
import { isPointOnPolyline, RAILWAY_TRACK } from '../lib/trackGeometry';
import type { Zone } from '../lib/types';

const VALID_ZONES: Zone[] = ['city', 'suburbs', 'countryside'];

describe('isPointOnPolyline', () => {
  const polyline = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ];

  it('is true for a point on a segment', () => {
    expect(isPointOnPolyline({ x: 5, y: 0 }, polyline)).toBe(true);
  });

  it('is true for a point on a later segment', () => {
    expect(isPointOnPolyline({ x: 10, y: 5 }, polyline)).toBe(true);
  });

  it('is true for a point within the tolerance of a segment', () => {
    expect(isPointOnPolyline({ x: 5, y: 0.005 }, polyline)).toBe(true);
  });

  it('is false for a point off every segment', () => {
    expect(isPointOnPolyline({ x: 5, y: 5 }, polyline)).toBe(false);
  });
});

describe('RAILWAY_TRACK', () => {
  it('draws the Loop as a closed shape with at least three points', () => {
    expect(RAILWAY_TRACK.loop.length).toBeGreaterThanOrEqual(3);
  });

  it('draws a route for every configured Line', () => {
    RAILWAY_LINES.forEach((line) => {
      expect(RAILWAY_TRACK.lines[line.slug]).toBeDefined();
    });
  });

  describe.each(RAILWAY_LINES)('$name', (line) => {
    it('has a route with at least two points', () => {
      expect(RAILWAY_TRACK.lines[line.slug].route.length).toBeGreaterThanOrEqual(2);
    });

    it('places exactly as many Slots per Zone as the Line allows', () => {
      VALID_ZONES.forEach((zone) => {
        expect(RAILWAY_TRACK.lines[line.slug].slots[zone].length).toBe(line.slotsPerZone[zone]);
      });
    });

    it('places every Slot on the route', () => {
      const { route, slots } = RAILWAY_TRACK.lines[line.slug];
      VALID_ZONES.forEach((zone) => {
        slots[zone].forEach((slot) => {
          expect(isPointOnPolyline(slot, route)).toBe(true);
        });
      });
    });
  });
});
