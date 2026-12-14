import type { RelatedPostsProps } from '../lib/types';
import { getRelatedPosts } from '../lib/utils';
import PostPreview from './post-preview';

type Edge = { node: { name: string } };

function toEdgeArray(edges?: Edge | Edge[]): Edge[] {
  if (!edges) return [];
  return Array.isArray(edges) ? edges : [edges];
}

export default function RelatedPosts({ post, posts }: RelatedPostsProps) {
  const currentPost = {
    node: {
      slug: post.slug,
      tags: { edges: toEdgeArray(post.tags?.edges) },
      categories: { edges: toEdgeArray(post.categories?.edges) },
    },
  };
  const relatedPosts = getRelatedPosts(currentPost, posts);

  if (relatedPosts.length === 0) return null;

  return (
    <section>
      <h2 className="mb-8 text-4xl md:text-5xl font-bold tracking-tighter leading-tight">
        You might also like
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-16 lg:gap-x-32 gap-y-20 md:gap-y-32 mb-16">
        {relatedPosts.map(({ node }) => (
          <PostPreview
            key={node.slug}
            title={node.title}
            coverImage={node.featuredImage}
            date={node.date}
            author={node.author}
            slug={node.slug}
            excerpt={node.excerpt}
          />
        ))}
      </div>
    </section>
  );
}
