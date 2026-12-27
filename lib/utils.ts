import { WORDS_PER_MINUTE } from './constants';
import type { ProjectProps } from './types';

export function readingTime(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(words / WORDS_PER_MINUTE);
}

function getBuildTime(value?: string): number {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function sortProjectsByBuildDate(projects: ProjectProps[]): ProjectProps[] {
  return [...projects].sort((a, b) => getBuildTime(b.builtAt) - getBuildTime(a.builtAt));
}

export function getAllTechnologies(projects: ProjectProps[]): string[] {
  const techs = new Set<string>();
  projects.forEach((p) => p.technologies?.forEach((t) => techs.add(t)));
  return [...techs].sort();
}

export function filterProjectsByTech(
  projects: ProjectProps[],
  selectedTech: string | null
): ProjectProps[] {
  return selectedTech
    ? projects.filter((p) => p.technologies?.includes(selectedTech))
    : projects;
}

export function formatBuildDate(value?: string): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

export function filterRecentPosts<T extends { node: { date: string } }>(
  posts: T[],
  showAll: boolean,
  now: Date = new Date(),
): T[] {
  if (showAll) return posts;
  const twoYearsAgo = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
  return posts.filter((post) => new Date(post.node.date).getTime() > twoYearsAgo.getTime());
}

export function buildArticleJsonLd(params: {
  title: string;
  url: string;
  datePublished: string;
  description?: string;
  authorName?: string;
  imageUrl?: string;
}): Record<string, unknown> {
  const { title, url, datePublished, description, authorName, imageUrl } = params;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    datePublished,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(description ? { description } : {}),
    ...(authorName ? { author: { '@type': 'Person', name: authorName } } : {}),
    ...(imageUrl ? { image: [imageUrl] } : {}),
  };
}

export function buildPersonJsonLd(params: {
  name: string;
  url: string;
  jobTitle?: string;
  imageUrl?: string;
  sameAs?: string[];
}): Record<string, unknown> {
  const { name, url, jobTitle, imageUrl, sameAs } = params;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    url,
    ...(jobTitle ? { jobTitle } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
  };
}

function slugWords(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .split('-')
    .filter(Boolean);
}

function containsWordSequence(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0) return false;
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    if (needle.every((word, j) => haystack[i + j] === word)) return true;
  }
  return false;
}

export type MatchablePost = {
  slug: string;
  title?: string;
  content?: string;
};

export function getMatchingProject<T extends ProjectProps>(
  post: MatchablePost,
  projects: T[],
): T | undefined {
  const haystack = [post.slug, post.title, post.content]
    .filter(Boolean)
    .flatMap((value) => slugWords(value as string));

  return projects.find((project) => {
    const needle = slugWords(project.name);
    return needle.length > 0 && containsWordSequence(haystack, needle);
  });
}

export function getPostsAboutProject<T extends MatchablePost>(
  project: ProjectProps,
  posts: T[],
): T[] {
  return posts.filter((post) => getMatchingProject(post, [project]) !== undefined);
}

export function projectSlug(name: string): string {
  return slugWords(name).join('-');
}

export function findProjectBySlug<T extends ProjectProps>(
  slug: string,
  projects: T[],
): T | undefined {
  return projects.find((project) => projectSlug(project.name) === slug);
}

export function buildProjectJsonLd(params: {
  name: string;
  url: string;
  description?: string;
  imageUrl?: string;
}): Record<string, unknown> {
  const { name, url, description, imageUrl } = params;
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name,
    url,
    ...(description ? { description } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
  };
}

type RelatedPostCandidate = {
  node: {
    slug: string;
    tags?: { edges: { node: { name: string } }[] };
    categories?: { edges: { node: { name: string } }[] };
  };
};

function extractNames(edges?: { node: { name: string } }[]): string[] {
  return (edges ?? []).map(({ node }) => node.name);
}

export function getRelatedPosts<T extends RelatedPostCandidate>(
  currentPost: RelatedPostCandidate,
  candidatePosts: T[],
  limit = 3,
): T[] {
  const currentTags = extractNames(currentPost.node.tags?.edges);
  const currentCategories = extractNames(currentPost.node.categories?.edges);

  return candidatePosts
    .filter((candidate) => candidate.node.slug !== currentPost.node.slug)
    .map((candidate) => {
      const sharedTags = extractNames(candidate.node.tags?.edges).filter((tag) =>
        currentTags.includes(tag),
      ).length;
      const sharedCategories = extractNames(candidate.node.categories?.edges).filter((category) =>
        currentCategories.includes(category),
      ).length;
      return { candidate, score: sharedTags * 2 + sharedCategories };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
