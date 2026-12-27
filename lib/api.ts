import { REVALIDATE_FREQUENT } from './constants';
import type { seoProps } from './types';

const API_URL = process.env.WORDPRESS_API_URL;

type FetchAPIRequestInit = RequestInit & { next?: { revalidate?: number | false } };
type WPIdType = 'DATABASE_ID' | 'SLUG' | 'URI';

type PageData = {
  slug: string;
  content: string;
  title: string;
  seo: seoProps;
};

export type PostPreviewData = {
  post?: {
    id: number;
    slug: string;
    status: string;
  };
};

type PostNode = Record<string, unknown>;

export type PostsConnection = {
  edges: { node: PostNode }[];
};

type PostAndMorePosts = {
  post: PostNode & { slug: string };
  posts: PostsConnection;
};

type TagsConnection = {
  edges: { node: { name: string; slug: string } }[];
};

type PostsByTag = {
  tag: { name: string; slug: string };
  posts: PostsConnection;
};

type CommentResult = {
  author: { node: { email: string; id: string; name: string; url: string } };
  content: string;
  commentId: string;
  databaseId: number;
  date: string;
  id: string;
};

async function fetchAPI(
  query = '',
  {
    variables,
    revalidate = REVALIDATE_FREQUENT,
  }: { variables?: Record<string, unknown>; revalidate?: number | false } = {},
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (process.env.WORDPRESS_AUTH_REFRESH_TOKEN) {
    headers.Authorization = `Bearer ${process.env.WORDPRESS_AUTH_REFRESH_TOKEN}`;
  }

  // WPGraphQL Plugin must be enabled
  const res = await fetch(API_URL, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      query,
      variables,
    }),
    next: { revalidate },
  } satisfies FetchAPIRequestInit);

  if (!res.ok) {
    throw new Error(`WordPress API responded with ${res.status} ${res.statusText}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(`WordPress API returned non-JSON response (${contentType})`);
  }

  const json = await res.json();
  if (json.errors) {
    if (process.env.NODE_ENV === 'development') {
      // biome-ignore lint/suspicious/noConsole: surface GraphQL error details for local debugging
      console.error(json.errors);
    }
    throw new Error('Failed to fetch API');
  }
  return json.data;
}

export async function getPage(
  id: string | number,
  idType: WPIdType = 'DATABASE_ID',
): Promise<PageData> {
  const data = await fetchAPI(
    `
    query Page($id: ID!, $idType: PageIdType!) {
      page(id: $id, idType: $idType) {
        slug
        content
        title
        seo {
          metaDesc
          focuskw
          title
          canonical
          metaKeywords
          opengraphTitle
          opengraphDescription
          opengraphUrl
          opengraphSiteName
          opengraphImage {
            uri
            altText
            mediaDetails {
              file
              height
              width
            }
            mediaItemUrl
            sourceUrl
            srcSet
          }
        }
      }
    }`,
    {
      variables: { id, idType },
    },
  );
  return data.page;
}

export async function getPagesForHomePage() {
  const data = await fetchAPI(
    `
    query PagesForHomePage {
      pages(where: { in: [737, 739, 751, 741, 761] }) {
        edges {
          node {
            featuredImageId
            featuredImageDatabaseId
            featuredImage {
              node {
                id
                mediaDetails {
                  height
                  width
                }
              }
            }
            slug
            title
            content
            id
          }
        }
      }
    }`,
  );
  return data.pages;
}

export async function getSocials() {
  const data = await fetchAPI(
    `
    query Socials {
      page(id: 743, idType: DATABASE_ID) {
        slug
        content
        title
      }
    }`,
  );
  return data.page;
}

export async function getAllPostsWithSlug() {
  const data = await fetchAPI(`
    {
      posts(first: 10000) {
        edges {
          node {
            slug
          }
        }
      }
    }
  `);
  return data?.posts;
}

export async function getAllPostsForProjectMatching(): Promise<PostsConnection | undefined> {
  const data = await fetchAPI(`
    {
      posts(first: 10000) {
        edges {
          node {
            slug
            title
          }
        }
      }
    }
  `);
  return data?.posts;
}

export async function getAllPostsForHome(preview: boolean): Promise<PostsConnection | undefined> {
  const data = await fetchAPI(
    `
    query AllPosts {
      posts(first: 20, where: { orderby: { field: DATE, order: DESC } }) {
        edges {
          node {
            title
            excerpt
            slug
            date
            featuredImage {
              node {
                sourceUrl
                mediaDetails {
                  height
                  width
                }
              }
            }
            author {
              node {
                name
                firstName
                lastName
                avatar {
                  url
                }
              }
            }
            tags {
              edges {
                node {
                  name
                }
              }
            }
          }
        }
      }
    }
  `,
    {
      variables: {
        onlyEnabled: !preview,
        preview,
      },
    },
  );

  return data?.posts;
}

export async function getAllTags(): Promise<TagsConnection | undefined> {
  const data = await fetchAPI(`
    {
      tags(first: 1000) {
        edges {
          node {
            name
            slug
          }
        }
      }
    }
  `);
  return data?.tags;
}

export async function getPostsByTag(slug: string): Promise<PostsByTag | undefined> {
  const data = await fetchAPI(
    `
    query PostsByTag($slug: [String]) {
      tags(first: 1, where: { slug: $slug }) {
        edges {
          node {
            name
            slug
          }
        }
      }
      posts(first: 100, where: { tagSlugIn: $slug, orderby: { field: DATE, order: DESC } }) {
        edges {
          node {
            title
            excerpt
            slug
            date
            featuredImage {
              node {
                sourceUrl
                mediaDetails {
                  height
                  width
                }
              }
            }
            author {
              node {
                name
                firstName
                lastName
                avatar {
                  url
                }
              }
            }
          }
        }
      }
    }
  `,
    {
      variables: { slug: [slug] },
    },
  );

  const tag = data?.tags?.edges?.[0]?.node;
  if (!tag) return undefined;

  return { tag, posts: data.posts };
}

export async function getFeaturedPostsByCategory(
  category: string,
): Promise<PostsConnection | undefined> {
  const data = await fetchAPI(
    `
    query FeaturedPostsByCategory($category: String!) {
      posts(
        first: 8
        where: {
          categoryName: $category
          tagSlugIn: ["featured"]
          orderby: { field: DATE, order: DESC }
        }
      ) {
        edges {
          node {
            title
            slug
            date
          }
        }
      }
    }
  `,
    { variables: { category } },
  );
  return data?.posts;
}

export async function getPostAndMorePosts(
  slug: string,
  preview: boolean,
  previewData: PostPreviewData,
): Promise<PostAndMorePosts> {
  const postPreview = preview && previewData?.post;
  // The slug may be the id of an unpublished post
  const isId = Number.isInteger(Number(slug));
  const isSamePost = isId ? Number(slug) === postPreview.id : slug === postPreview.slug;
  const isDraft = isSamePost && postPreview?.status === 'draft';
  const isRevision = isSamePost && postPreview?.status === 'publish';
  const data = await fetchAPI(
    `
    fragment AuthorFields on User {
      name
      firstName
      lastName
      avatar {
        url
      }
    }
    fragment PostFields on Post {
      title
      excerpt
      slug
      date
      databaseId
      featuredImage {
        node {
          sourceUrl
          mediaDetails {
            height
            width
          }
        }
      }
      comments {
        edges {
          node {
            id
            date
            content
            author {
              node {
                id
                name
              }
            }
          }
        }
      }
      author {
        node {
          ...AuthorFields
        }
      }
      categories {
        edges {
          node {
            name
          }
        }
      }
      tags {
        edges {
          node {
            name
            slug
          }
        }
      }
      seo {
        metaDesc
        focuskw
        title
        canonical
        metaKeywords
        opengraphTitle
        opengraphDescription
        opengraphUrl
        opengraphSiteName
        opengraphImage {
          uri
          altText
          mediaDetails {
            file
            height
            width
          }
          mediaItemUrl
          sourceUrl
          srcSet
        }
        
      }
    }
    query PostBySlug($id: ID!, $idType: PostIdType!) {
      post(id: $id, idType: $idType) {
        ...PostFields
        content
        ${
          // Only some of the fields of a revision are considered as there are some inconsistencies
          isRevision
            ? `
        revisions(first: 1, where: { orderby: { field: MODIFIED, order: DESC } }) {
          edges {
            node {
              title
              excerpt
              content
              author {
                node {
                  ...AuthorFields
                }
              }
            }
          }
        }
        `
            : ''
        }
      }
      posts(first: 3, where: { orderby: { field: DATE, order: DESC } }) {
        edges {
          node {
            ...PostFields
          }
        }
      }
    }
  `,
    {
      variables: {
        id: isDraft ? postPreview.id : slug,
        idType: isDraft ? 'DATABASE_ID' : 'SLUG',
      },
    },
  );

  // Draft posts may not have an slug
  if (isDraft) data.post.slug = postPreview.id;
  // Apply a revision (changes in a published post)
  if (isRevision && data.post.revisions) {
    const revision = data.post.revisions.edges[0]?.node;

    if (revision) Object.assign(data.post, revision);
    delete data.post.revisions;
  }

  // Filter out the main post
  data.posts.edges = data.posts.edges.filter(({ node }) => node.slug !== slug);
  // If there are still 3 posts, remove the last one
  if (data.posts.edges.length > 2) data.posts.edges.pop();

  return data;
}

export async function createComment(
  postId: string | number,
  name: string,
  email: string,
  authorUrl: string,
  content: string,
): Promise<CommentResult> {
  const query = `
    mutation CreateComment($input: CreateCommentInput!) {
      createComment(input: $input) {
        clientMutationId
        comment {
          author {
            node {
              email
              id
              name
              url
            }
          }
          content
          commentId
          databaseId
          date
          id
        }
        success
      }
    }
  `;
  const variables = {
    input: {
      author: name,
      authorEmail: email,
      authorUrl,
      content: content.toString(),
      commentOn: parseInt(String(postId), 10),
    },
  };
  const headers = { 'Content-Type': 'application/json' };

  if (process.env.WORDPRESS_AUTH_REFRESH_TOKEN) {
    headers.Authorization = `Bearer ${process.env.WORDPRESS_AUTH_REFRESH_TOKEN}`;
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query,
      variables,
    }),
  });
  const json = await res.json();
  if (json.errors) {
    if (process.env.NODE_ENV === 'development') {
      // biome-ignore lint/suspicious/noConsole: surface GraphQL error details for local debugging
      console.error(json.errors);
    }
    throw new Error('Failed to create comment');
  }

  return json.data.createComment.comment;
}
