import type { GetStaticProps } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import Container from '../components/container';
import Intro from '../components/intro';
import Layout from '../components/layout';
import Nav from '../components/nav';
import PostBody from '../components/post-body';
import { getAllPostsForProjectMatching, getPage, getSocials } from '../lib/api';
import { REVALIDATE_INFREQUENT } from '../lib/constants';
import type { PageProps, ProjectProps } from '../lib/types';
import {
  filterProjectsByTech,
  formatBuildDate,
  getAllTechnologies,
  getPostsAboutProject,
  type MatchablePost,
  projectSlug,
  sortProjectsByBuildDate,
} from '../lib/utils';
import data from '../projects.json';

const basePillClass = 'text-sm px-3 py-1 rounded-full border transition-colors';

function pillClass(isActive: boolean): string {
  return `${basePillClass} ${
    isActive
      ? 'bg-my-blue text-white border-my-blue'
      : 'bg-gray-100 text-gray-800 border-transparent hover:bg-gray-200'
  }`;
}

const projectsToDisplay = sortProjectsByBuildDate(data as ProjectProps[]);

type ProjectsProps = PageProps & { posts: MatchablePost[] };

export default function Projects({ page, socials, posts }: ProjectsProps) {
  const { content, seo } = page;
  const [selectedTech, setSelectedTech] = useState<string | null>(null);

  const allTechnologies = useMemo(() => getAllTechnologies(projectsToDisplay), []);

  const filteredProjects = filterProjectsByTech(projectsToDisplay, selectedTech);

  const postAboutProject = useMemo(() => {
    const map = new Map<string, MatchablePost>();
    for (const project of projectsToDisplay) {
      const [post] = getPostsAboutProject(project, posts);
      if (post) map.set(project.name, post);
    }
    return map;
  }, [posts]);

  return (
    <Layout socials={socials} seo={seo}>
      <Nav />
      <Container>
        <Intro heading="Projects." />
        <PostBody content={content} />
        <div className="flex flex-wrap gap-2 max-w-4xl mx-auto mt-8 mb-4">
          <button
            onClick={() => setSelectedTech(null)}
            className={pillClass(selectedTech === null)}>
            All
          </button>
          {allTechnologies.map((tech) => (
            <button
              key={tech}
              onClick={() => setSelectedTech(tech === selectedTech ? null : tech)}
              className={pillClass(tech === selectedTech)}>
              {tech}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 mb-12 max-w-4xl mx-auto mt-4">
          {filteredProjects.map((project) => (
            <article key={project.name} className="pt-4 border-t-2 border-my-blue ">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h2 className="text-3xl font-bold">{project.name}</h2>
                {project.status && (
                  <span className="text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded-full bg-gray-100 text-gray-800">
                    {project.status}
                  </span>
                )}
              </div>
              {project.screenshot && (
                <div className="mt-4">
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
                  <h3 className="text-xl font-bold mt-4">What technology did I use?</h3>
                  <ul className="flex flex-wrap gap-2 mt-2">
                    {project.technologies.map((tech) => (
                      <li
                        key={`${project.name}-${tech}`}
                        className="bg-gray-100 text-sm px-3 py-1 rounded-full text-gray-800">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3 className="text-xl font-bold mt-4">When did I build it?</h3>
              <p className="mt-2">{formatBuildDate(project.builtAt) || 'Coming soon...'}</p>
              <h3 className="text-xl font-bold mt-4">Why did I build it?</h3>
              <p className="mt-2">{project.why || 'Coming soon...'}</p>
              <h3 className="text-xl font-bold mt-4">What did I learn?</h3>
              <p className="mt-2">{project.learn || 'Coming soon...'}</p>
              <h3 className="text-xl font-bold mt-4">What would I do differently next time?</h3>
              <p className="mt-2">{project.different || 'Coming soon...'}</p>
              <p className="mt-4">
                <Link
                  href={`/projects/${projectSlug(project.name)}`}
                  className="font-bold underline hover:text-my-blue transition-colors">
                  View project page &rarr;
                </Link>
              </p>
              {(project.url || project.repo) && (
                <p className="mt-4 flex flex-wrap gap-4">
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
              {postAboutProject.has(project.name) && (
                <p className="mt-4">
                  <Link
                    href={`/posts/${postAboutProject.get(project.name)?.slug}`}
                    className="font-bold underline hover:text-my-blue transition-colors">
                    Posts about this &rarr;
                  </Link>
                </p>
              )}
            </article>
          ))}
        </div>
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  try {
    const [page, socials, allPosts] = await Promise.all([
      getPage('783'),
      getSocials(),
      getAllPostsForProjectMatching(),
    ]);

    return {
      props: {
        page,
        socials,
        posts: allPosts?.edges.map(({ node }) => node) ?? [],
      },
      revalidate: REVALIDATE_INFREQUENT,
    };
  } catch (_error) {
    return {
      props: {
        page: { content: '', seo: {} },
        socials: [],
        posts: [],
      },
      revalidate: REVALIDATE_INFREQUENT,
    };
  }
};
