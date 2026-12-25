import type { GetStaticPaths, GetStaticProps } from 'next';
import Container from '../../components/container';
import Layout from '../../components/layout';
import Nav from '../../components/nav';
import PostPreview from '../../components/post-preview';
import { getAllTags, getPostsByTag, getSocials } from '../../lib/api';
import { REVALIDATE_INFREQUENT } from '../../lib/constants';
import type { MoreStoriesProps } from '../../lib/types';

type TagPageProps = {
  tag: { name: string; slug: string };
  posts: MoreStoriesProps['posts'];
  socials: { content: string };
};

export default function TagPage({ tag, posts, socials }: TagPageProps) {
  return (
    <Layout socials={socials} seo={null} title={`Posts tagged ${tag.name}`}>
      <Nav />
      <Container>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tighter leading-tight mb-8 md:mb-12">
          Tagged &ldquo;{tag.name}&rdquo;
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-16 lg:gap-x-32 gap-y-20 md:gap-y-32 mb-16">
          {posts.map(({ node }) => (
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
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
  try {
    const [data, socials] = await Promise.all([
      getPostsByTag(params?.slug as string),
      getSocials(),
    ]);

    if (!data?.tag) {
      return { notFound: true };
    }

    return {
      props: {
        tag: data.tag,
        posts: data.posts.edges,
        socials,
      },
      revalidate: REVALIDATE_INFREQUENT,
    };
  } catch {
    return { notFound: true };
  }
};

export const getStaticPaths: GetStaticPaths = async () => {
  try {
    const allTags = await getAllTags();
    return {
      paths: allTags?.edges.map(({ node }) => `/tags/${node.slug}`) ?? [],
      fallback: false,
    };
  } catch {
    return { paths: [], fallback: false };
  }
};
