import type { GetStaticProps } from 'next';
import Link from 'next/link';
import Container from '../../components/container';
import Layout from '../../components/layout';
import Nav from '../../components/nav';
import { getAllTags, getSocials } from '../../lib/api';
import { REVALIDATE_INFREQUENT } from '../../lib/constants';

type TagsPageProps = {
  tags: { name: string; slug: string }[];
  socials: { content: string };
};

export default function TagsIndex({ tags, socials }: TagsPageProps) {
  return (
    <Layout socials={socials} seo={null} title="Tags">
      <Nav />
      <Container>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tighter leading-tight mb-8 md:mb-12">
          Tags
        </h1>
        <ul className="flex flex-wrap gap-2 max-w-4xl mx-auto mt-4 mb-16">
          {tags.map((tag) => (
            <li key={tag.slug}>
              <Link
                href={`/tags/${tag.slug}`}
                className="inline-block bg-gray-100 text-sm px-3 py-1 rounded-full text-gray-800 hover:bg-gray-200 transition-colors">
                {tag.name}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  try {
    const [allTags, socials] = await Promise.all([getAllTags(), getSocials()]);

    return {
      props: {
        tags: allTags?.edges.map(({ node }) => node) ?? [],
        socials,
      },
      revalidate: REVALIDATE_INFREQUENT,
    };
  } catch (_error) {
    return {
      props: { tags: [], socials: null },
      revalidate: REVALIDATE_INFREQUENT,
    };
  }
};
