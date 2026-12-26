import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import Container from '../../components/container';
import Layout from '../../components/layout';
import Nav from '../../components/nav';
import { getSocials } from '../../lib/api';
import { REVALIDATE_INFREQUENT, SITE_URL } from '../../lib/constants';
import type { ProjectProps, seoProps } from '../../lib/types';
import {
  buildProjectJsonLd,
  findProjectBySlug,
  formatBuildDate,
  projectSlug,
} from '../../lib/utils';
import data from '../../projects.json';

type ProjectPageProps = {
  project: ProjectProps;
  socials: { content: string };
};

export default function ProjectPage({ project, socials }: ProjectPageProps) {
  const url = `${SITE_URL}/projects/${projectSlug(project.name)}`;
  const imageUrl = project.screenshot ? `${SITE_URL}${project.screenshot}` : undefined;
  const projectJsonLd = buildProjectJsonLd({
    name: project.name,
    url,
    description: project.why,
    imageUrl,
  });
  const seo = {
    opengraphTitle: project.name,
    opengraphDescription: project.why,
    metaDesc: project.why,
    canonical: url,
  } as seoProps;

  return (
    <Layout socials={socials} seo={seo} title={`${project.name} — Projects — James Winfield`}>
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
        />
      </Head>
      <Nav />
      <Container>
        <article className="max-w-4xl mx-auto mt-8 mb-12">
          <p>
            <Link
              href="/projects"
              className="font-bold underline hover:text-my-blue transition-colors">
              &larr; Back to all projects
            </Link>
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-4 mb-2">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tighter leading-tight">
              {project.name}
            </h1>
            {project.status && (
              <span className="text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-gray-100 text-gray-800">
                {project.status}
              </span>
            )}
          </div>
          {project.screenshot && (
            <div className="mt-6">
              <Image
                src={project.screenshot}
                alt={`${project.name} screenshot`}
                width={800}
                height={400}
              />
            </div>
          )}
          {project.technologies && project.technologies.length > 0 && (
            <>
              <h2 className="text-xl font-bold mt-6">What technology did I use?</h2>
              <ul className="flex flex-wrap gap-2 mt-2">
                {project.technologies.map((tech) => (
                  <li
                    key={tech}
                    className="bg-gray-100 text-sm px-3 py-1 rounded-full text-gray-800">
                    {tech}
                  </li>
                ))}
              </ul>
            </>
          )}
          <h2 className="text-xl font-bold mt-6">When did I build it?</h2>
          <p className="mt-2">{formatBuildDate(project.builtAt) || 'Coming soon...'}</p>
          <h2 className="text-xl font-bold mt-6">Why did I build it?</h2>
          <p className="mt-2">{project.why || 'Coming soon...'}</p>
          <h2 className="text-xl font-bold mt-6">What did I learn?</h2>
          <p className="mt-2">{project.learn || 'Coming soon...'}</p>
          <h2 className="text-xl font-bold mt-6">What would I do differently next time?</h2>
          <p className="mt-2">{project.different || 'Coming soon...'}</p>
          {(project.url || project.repo) && (
            <p className="mt-6 flex flex-wrap gap-4">
              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline hover:text-my-blue transition-colors">
                  Visit site &rarr;
                </a>
              )}
              {project.repo && (
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline hover:text-my-blue transition-colors">
                  View code &rarr;
                </a>
              )}
            </p>
          )}
        </article>
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const project = findProjectBySlug(params?.slug as string, data as ProjectProps[]);
  if (!project) {
    return { notFound: true };
  }

  try {
    const socials = await getSocials();
    return {
      props: { project, socials },
      revalidate: REVALIDATE_INFREQUENT,
    };
  } catch {
    return {
      props: { project, socials: [] },
      revalidate: REVALIDATE_INFREQUENT,
    };
  }
};

export const getStaticPaths: GetStaticPaths = async () => {
  const projects = data as ProjectProps[];
  return {
    paths: projects.map((project) => `/projects/${projectSlug(project.name)}`),
    fallback: false,
  };
};
