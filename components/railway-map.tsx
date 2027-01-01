import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CENTER, ZONE_RADIUS } from '../lib/trackGeometry';
import type { TrackGraph } from '../lib/trackGraph';
import type { PlacedStop, Point, Railway, Track, Zone } from '../lib/types';

const ZONES: Zone[] = ['countryside', 'suburbs', 'city'];

type RailwayMapProps = {
  railway: Railway;
  track: Track;
  trackGraph?: TrackGraph;
  interchangeStopIds?: Set<string>;
};

function sectionMidpoint(points: Point[]): Point {
  const { x, y } = points[Math.floor(points.length / 2)];
  return { x, y };
}

type OpenStop = {
  stop: PlacedStop;
  lineName: string;
};

function polylinePoints(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

function slotPoint(track: Track, lineSlug: string, stop: PlacedStop): Point {
  return track.lines[lineSlug].slots[stop.slot.zone][stop.slot.index];
}

function findStop(railway: Railway, stopId: string): OpenStop | undefined {
  for (const { line, stops } of railway.lines) {
    const stop = stops.find((candidate) => candidate.id === stopId);
    if (stop) return { stop, lineName: line.name };
  }
  return undefined;
}

export default function RailwayMap({
  railway,
  track,
  trackGraph,
  interchangeStopIds,
}: RailwayMapProps) {
  const [openStopId, setOpenStopId] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const stopRefs = useRef(new Map<string, SVGGElement>());
  const open = openStopId ? findStop(railway, openStopId) : undefined;
  const lineNameBySlug = new Map(railway.lines.map(({ line }) => [line.slug, line.name]));

  useEffect(() => {
    if (open) closeButtonRef.current?.focus();
  }, [open]);

  function closeCard() {
    const previousStopId = openStopId;
    setOpenStopId(null);
    if (previousStopId) stopRefs.current.get(previousStopId)?.focus();
  }

  return (
    <div>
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

        {trackGraph &&
          trackGraph.loopSections.length > 1 &&
          trackGraph.loopSections.map((section) => {
            const midpoint = sectionMidpoint(section.points);
            return (
              <circle
                key={section.id}
                data-testid="signal"
                cx={midpoint.x}
                cy={midpoint.y}
                r={5}
                className="fill-green-600"
              />
            );
          })}

        {trackGraph?.junctions.map((junction) => (
          <rect
            key={`junction-${junction.lineSlug}`}
            data-testid="junction"
            data-line={lineNameBySlug.get(junction.lineSlug) ?? junction.lineSlug}
            x={junction.point.x - 5}
            y={junction.point.y - 5}
            width={10}
            height={10}
            transform={`rotate(45 ${junction.point.x} ${junction.point.y})`}
            className="fill-gray-700"
          />
        ))}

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
              const isInterchange = interchangeStopIds?.has(stop.id) ?? false;
              return (
                // biome-ignore lint/a11y/useSemanticElements: <button> isn't valid directly inside <svg>; this <g> has the same keyboard and ARIA button semantics
                <g
                  key={stop.id}
                  ref={(element) => {
                    if (element) stopRefs.current.set(stop.id, element);
                    else stopRefs.current.delete(stop.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${line.name}: ${stop.name}${isInterchange ? ' (Interchange)' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={openStopId === stop.id}
                  onClick={() => setOpenStopId(stop.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setOpenStopId(stop.id);
                    }
                  }}
                  className="cursor-pointer focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-my-blue">
                  {isInterchange && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={radius + 4}
                      className="fill-none stroke-my-blue stroke-2"
                    />
                  )}
                  <circle cx={point.x} cy={point.y} r={radius} className="fill-my-blue" />
                  <text
                    x={point.x}
                    y={point.y + radius + 14}
                    textAnchor="middle"
                    className="text-xs">
                    {stop.name}
                  </text>
                </g>
              );
            })}
          </g>
        ))}

        <circle cx={CENTER.x} cy={CENTER.y} r={24} className="fill-gray-800" />
        <text x={CENTER.x} y={CENTER.y + 40} textAnchor="middle" className="font-bold">
          Central
        </text>
      </svg>

      {open && (
        <section
          aria-label={`${open.stop.name} summary`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeCard();
          }}
          className="mt-4 max-w-md rounded border border-gray-300 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{open.stop.name}</h2>
              <p className="text-sm text-gray-600">{open.lineName}</p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeCard}
              aria-label={`Close ${open.stop.name} summary`}
              className="font-bold text-xl leading-none">
              &times;
            </button>
          </div>
          {open.stop.image && (
            <Image
              src={open.stop.image}
              alt={`${open.stop.name} screenshot`}
              width={400}
              height={200}
              className="mt-2"
            />
          )}
          {open.stop.summary && <p className="mt-2">{open.stop.summary}</p>}
          <Link
            href={open.stop.href}
            className="mt-2 inline-block font-bold underline hover:text-my-blue transition-colors">
            View {open.stop.name} &rarr;
          </Link>
        </section>
      )}
    </div>
  );
}
