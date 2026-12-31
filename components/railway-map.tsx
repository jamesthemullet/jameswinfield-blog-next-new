import Link from 'next/link';
import { CENTER, ZONE_RADIUS } from '../lib/trackGeometry';
import type { PlacedStop, Point, Railway, Track, Zone } from '../lib/types';

const ZONES: Zone[] = ['countryside', 'suburbs', 'city'];

type RailwayMapProps = {
  railway: Railway;
  track: Track;
};

function polylinePoints(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

function slotPoint(track: Track, lineSlug: string, stop: PlacedStop): Point {
  return track.lines[lineSlug].slots[stop.slot.zone][stop.slot.index];
}

export default function RailwayMap({ railway, track }: RailwayMapProps) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      role="img"
      aria-label="Map of the Railway"
      className="w-full h-auto">
      {ZONES.map((zone) => (
        <circle
          key={zone}
          cx={CENTER.x}
          cy={CENTER.y}
          r={ZONE_RADIUS[zone]}
          className="fill-none stroke-gray-300"
        />
      ))}

      <polygon points={polylinePoints(track.loop)} className="fill-none stroke-gray-400" />

      {railway.lines.map(({ line, stops }) => (
        <g key={line.slug}>
          <polyline
            points={polylinePoints(track.lines[line.slug].route)}
            className="fill-none stroke-my-blue"
            strokeWidth={3}
          />
          {stops.map((stop) => {
            const point = slotPoint(track, line.slug, stop);
            const radius = stop.kind === 'station' ? 10 : 6;
            return (
              <Link key={stop.id} href={stop.href} aria-label={`${line.name}: ${stop.name}`}>
                <circle cx={point.x} cy={point.y} r={radius} className="fill-my-blue" />
                <text x={point.x} y={point.y + radius + 14} textAnchor="middle" className="text-xs">
                  {stop.name}
                </text>
              </Link>
            );
          })}
        </g>
      ))}

      <circle cx={CENTER.x} cy={CENTER.y} r={24} className="fill-gray-800" />
      <text x={CENTER.x} y={CENTER.y + 40} textAnchor="middle" className="font-bold">
        Central
      </text>
    </svg>
  );
}
