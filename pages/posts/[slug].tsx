import type { GetStaticPaths, GetStaticProps } from 'next';
import dynamic from 'next/dynamic';
import ErrorPage from 'next/error';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useState } from 'react';
import Container from '../../components/container';
import Header from '../../components/header';
import Layout from '../../components/layout';
import MoreStories from '../../components/more-stories';
import Nav from '../../components/nav';
import PostBody from '../../components/post-body';
import PostHeader from '../../components/post-header';
import PostHiringCta from '../../components/post-hiring-cta';
import ReadingProgress from '../../components/reading-progress';
import RelatedPosts from '../../components/related-posts';
import RelatedProject from '../../components/related-project';
import SectionSeparator from '../../components/section-separator';
import Tags from '../../components/tags';
import {
  getAllPostsWithSlug,
  getPostAndMorePosts,
  getSocials,
  type PostPreviewData,
} from '../../lib/api';
import { POST_FALLBACK, REVALIDATE_INFREQUENT } from '../../lib/constants';
import type { ProjectProps } from '../../lib/types';
import { buildArticleJsonLd, getMatchingProject } from '../../lib/utils';
import projects from '../../projects.json';

const Comments = dynamic(() => import('../../components/comments'), { ssr: false });
const CommentForm = dynamic(() => import('../../components/commentForm'), { ssr: false });

import type { CreatedComment, seoProps } from '../../lib/types';

type PostProps = {
  post: {
    slug: string;
    title: string;
    databaseId: number;
    featuredImage: {
      node: {
        sourceUrl: string;
        featuredImage: string;
        mediaDetails: { width: number; height: number };
      };
      sourceUrl: string;
    };
    date: string;
    author: {
      node: {
        firstName: string;
        lastName: string;
        name: string;
        avatar: {
          url: string;
        };
      };
    };
    categories: { edges: { length: number; node: { name: string } } };
    content: string;
    tags: {
      edges: {
        node: {
          name: string;
          slug: string;
        };
      }[];
    };
    comments?: {
      edges: {
        node: {
          author: {
            node: {
              name: string;
              avatar: {
                url: string;
              };
            };
          };
          id: number;
          content: string;
          date: string;
        };
      }[];
    };
    seo: seoProps;
  };
  posts: {
    edges: { edges: string };
  };
  preview?: string;
  children: string;
  socials: {
    content: string;
  };
};

export default function Post({ post, posts, preview, socials }: PostProps) {
  const [commentData, setCommentData] = useState(post?.comments?.edges);
  const [newCommentPosted, setNewCommentPosted] = useState(false);
  const router = useRouter();
  const morePosts = posts?.edges;
  const handleCommentDataChange = (newData: CreatedComment) => {
    const newComment = {
      node: {
        author: newData.author,
        id: newData.id,
        content: newData.content,
        date: newData.date,
      },
    };
    const data = [newComment, ...commentData];
    setCommentData(data);
    setNewCommentPosted(true);
  };

  if (!router.isFallback && !post?.slug) {
    return <ErrorPage statusCode={404} />;
  }

  const matchingProject = post?.slug
    ? getMatchingProject(post, projects as ProjectProps[])
    : undefined;

  const articleJsonLd =
    post?.slug && post?.title
      ? buildArticleJsonLd({
          title: post.title,
          url: `https://www.jameswinfield.co.uk/posts/${post.slug}`,
          datePublished: post.date,
          description: post.seo?.metaDesc,
          authorName: post.author?.node?.name,
          imageUrl: post.featuredImage?.node?.sourceUrl,
        })
      : null;

  return (
    <Layout preview={preview} socials={socials} seo={post?.seo} title={post?.title}>
      {articleJsonLd && (
        <Head>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
          />
        </Head>
      )}
      <ReadingProgress />
      <Nav />
      <Container>
        <Header />
        {router.isFallback ? (
          <p role="status" aria-live="polite" className="text-2xl text-center py-8">
            Loading…
          </p>
        ) : (
          <>
            <article>
              <PostHeader
                title={post?.title}
                coverImage={post.featuredImage}
                date={post.date}
                author={post.author}
                categories={post.categories}
                content={post.content}
              />
              <PostBody content={post.content} />
              <footer>{post.tags?.edges?.length > 0 && <Tags tags={post.tags} />}</footer>
              {matchingProject && <RelatedProject project={matchingProject} />}
              <PostHiringCta />
              <Comments comments={commentData} />
              <CommentForm
                postId={post.databaseId}
                setCommentData={handleCommentDataChange}
                newCommentPosted={newCommentPosted}
              />
            </article>

            {Array.isArray(morePosts) && <RelatedPosts post={post} posts={morePosts} />}

            <SectionSeparator />
            {Array.isArray(morePosts) && <MoreStories posts={morePosts} />}
          </>
        )}
      </Container>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps = async ({ params, preview = false, previewData }) => {
  try {
    const [data, socials] = await Promise.all([
      getPostAndMorePosts(params?.slug as string, preview, previewData as PostPreviewData),
      getSocials(),
    ]);

    if (!data?.post) {
      return { notFound: true };
    }

    return {
      props: {
        preview,
        post: data.post,
        posts: data.posts,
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
    const allPosts = await getAllPostsWithSlug();
    return {
      paths: allPosts.edges.map(({ node }) => `/posts/${node.slug}`) || [],
      fallback: POST_FALLBACK,
    };
  } catch {
    return { paths: [], fallback: POST_FALLBACK };
  }
};
