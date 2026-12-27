import {
  createComment,
  getAllPostsForHome,
  getAllTags,
  getFeaturedPostsByCategory,
  getPostsByTag,
} from '../lib/api';

function mockFetchOnce(response: Partial<Response> & { json: () => Promise<unknown> }) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: new Headers({ 'content-type': 'application/json' }),
    ...response,
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe('createComment', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the created comment on success', async () => {
    const comment = {
      author: { node: { email: 'alice@example.com', id: '1', name: 'Alice', url: '' } },
      content: 'Great post!',
      commentId: 10,
      databaseId: 10,
      date: '2026-09-01',
      id: 'Y29tbWVudDoxMA==',
    };
    const fetchMock = mockFetchOnce({
      json: async () => ({
        data: { createComment: { clientMutationId: null, comment, success: true } },
      }),
    });

    const result = await createComment(1, 'Alice', 'alice@example.com', '', 'Great post!');

    expect(result).toEqual(comment);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.variables).toEqual({
      input: {
        author: 'Alice',
        authorEmail: 'alice@example.com',
        authorUrl: '',
        content: 'Great post!',
        commentOn: 1,
      },
    });
  });

  it('throws when the GraphQL response contains errors', async () => {
    mockFetchOnce({
      json: async () => ({ errors: [{ message: 'validation failed' }] }),
    });

    await expect(createComment(1, 'Alice', 'alice@example.com', '', 'Great post!')).rejects.toThrow(
      'Failed to create comment',
    );
  });
});

describe('getAllPostsForHome', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('requests each post tags and returns them', async () => {
    const posts = {
      edges: [
        {
          node: {
            title: 'A post',
            slug: 'a-post',
            tags: { edges: [{ node: { name: 'nextjs' } }] },
          },
        },
      ],
    };
    const fetchMock = mockFetchOnce({
      json: async () => ({ data: { posts } }),
    });

    const result = await getAllPostsForHome(false);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.query).toContain('tags');
    expect(result).toEqual(posts);
    expect(result?.edges[0].node.tags.edges[0].node.name).toBe('nextjs');
  });
});

describe('getAllTags', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns every tag', async () => {
    const tags = {
      edges: [
        { node: { name: 'Next.js', slug: 'nextjs' } },
        { node: { name: 'Testing', slug: 'testing' } },
      ],
    };
    mockFetchOnce({ json: async () => ({ data: { tags } }) });

    const result = await getAllTags();

    expect(result).toEqual(tags);
  });
});

describe('getPostsByTag', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the tag and its matching posts', async () => {
    const tags = { edges: [{ node: { name: 'Next.js', slug: 'nextjs' } }] };
    const posts = { edges: [{ node: { title: 'A post', slug: 'a-post' } }] };
    const fetchMock = mockFetchOnce({ json: async () => ({ data: { tags, posts } }) });

    const result = await getPostsByTag('nextjs');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.variables).toEqual({ slug: ['nextjs'] });
    expect(result).toEqual({ tag: { name: 'Next.js', slug: 'nextjs' }, posts });
  });

  it('returns undefined when the tag does not exist', async () => {
    mockFetchOnce({ json: async () => ({ data: { tags: { edges: [] }, posts: { edges: [] } } }) });

    const result = await getPostsByTag('missing');

    expect(result).toBeUndefined();
  });
});

describe('getFeaturedPostsByCategory', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('requests at most 8 featured posts for the given category, newest first', async () => {
    const posts = { edges: [{ node: { title: 'A post', slug: 'a-post', date: '2026-01-01' } }] };
    const fetchMock = mockFetchOnce({ json: async () => ({ data: { posts } }) });

    const result = await getFeaturedPostsByCategory('Engineering');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.variables).toEqual({ category: 'Engineering' });
    expect(body.query).toContain('first: 8');
    expect(body.query).toContain('tagSlugIn: ["featured"]');
    expect(body.query).toContain('order: DESC');
    expect(result).toEqual(posts);
  });

  it('returns undefined when the API returns no posts field', async () => {
    mockFetchOnce({ json: async () => ({ data: {} }) });

    const result = await getFeaturedPostsByCategory('Engineering');

    expect(result).toBeUndefined();
  });
});
