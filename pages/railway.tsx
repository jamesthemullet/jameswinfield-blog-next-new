import Head from 'next/head';
import RailwayMap from '../components/railway-map';
import { buildRailway, getProjectsLineStops, RAILWAY_LINES } from '../lib/railway';
import { RAILWAY_TRACK } from '../lib/trackGeometry';
import type { ProjectProps } from '../lib/types';
import data from '../projects.json';

const projectsLine = RAILWAY_LINES.find((line) => line.source.kind === 'projects');
const stopsByLine = projectsLine
  ? { [projectsLine.slug]: getProjectsLineStops(data as ProjectProps[]) }
  : {};
const railway = buildRailway(RAILWAY_LINES, stopsByLine);

export default function Railway() {
  return (
    <>
      <Head>
        <title>Railway (preview)</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main>
        <h1>Railway</h1>
        <RailwayMap railway={railway} track={RAILWAY_TRACK} />
      </main>
    </>
  );
}
