import Head from 'next/head';
import RailwayMap from '../components/railway-map';
import {
  buildRailway,
  findInterchangeStopIds,
  getProjectsLineStops,
  RAILWAY_LINES,
} from '../lib/railway';
import { RAILWAY_TRACK } from '../lib/trackGeometry';
import { buildTrackGraph } from '../lib/trackGraph';
import type { ProjectProps } from '../lib/types';
import data from '../projects.json';

const projects = data as ProjectProps[];
const projectsLine = RAILWAY_LINES.find((line) => line.source.kind === 'projects');
const stopsByLine = projectsLine ? { [projectsLine.slug]: getProjectsLineStops(projects) } : {};
const railway = buildRailway(RAILWAY_LINES, stopsByLine);
const trackGraph = buildTrackGraph(RAILWAY_TRACK, RAILWAY_LINES);
const interchangeStopIds = findInterchangeStopIds(railway, projects);

export default function Railway() {
  return (
    <>
      <Head>
        <title>Railway (preview)</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main>
        <h1>Railway</h1>
        <RailwayMap
          railway={railway}
          track={RAILWAY_TRACK}
          trackGraph={trackGraph}
          interchangeStopIds={interchangeStopIds}
        />
      </main>
    </>
  );
}
