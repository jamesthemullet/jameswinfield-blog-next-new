import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Container from '../components/container';
import HireCta from '../components/hire-cta';
import HomePageSection from '../components/home-page-section';
import Intro from '../components/intro';
import Layout from '../components/layout';
import Nav from '../components/nav';
import { getPagesForHomePage, getSocials } from '../lib/api';
import { REVALIDATE_FREQUENT, SITE_URL } from '../lib/constants';
import type { AllPostsProps } from '../lib/types';
import { buildPersonJsonLd } from '../lib/utils';

const personJsonLd = buildPersonJsonLd({
  name: 'James Winfield',
  url: SITE_URL,
  jobTitle: 'Senior Front-End Software Engineer',
});

export default function Index({ allPosts: { edges }, socials }: AllPostsProps) {
  return (
    <Layout preview={null} socials={socials} seo={null}>
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </Head>
      <Nav />
      <Container>
        <Intro />
        <HireCta available={true} />
        {edges.map((section) => {
          return <HomePageSection {...section?.node} key={section?.node.id} />;
        })}
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  try {
    const [allPosts, socials] = await Promise.all([getPagesForHomePage(), getSocials()]);

    return {
      props: { allPosts, socials },
      revalidate: REVALIDATE_FREQUENT,
    };
  } catch (_error) {
    return {
      props: { allPosts: { edges: [] }, socials: null },
      revalidate: REVALIDATE_FREQUENT,
    };
  }
};
