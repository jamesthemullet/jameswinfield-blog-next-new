import type { Key } from 'react';

export type AuthorProps = {
  node: {
    firstName: string;
    lastName: string;
    name: string;
    avatar: {
      url: string;
    };
  };
};

type CoverImageProps = {
  node: {
    sourceUrl: string;
    featuredImage: string;
    mediaDetails: {
      width: number;
      height: number;
    };
  };
};

type NodeProps = {
  title: string;
  slug: string;
  featuredImage: CoverImageProps;
  date: string;
  excerpt: string;
  author: AuthorProps;
  content: string;
  id: Key;
  tags?: TagsProps['tags'];
};

export type PostTitle = {
  children: string;
};

export type TagsProps = {
  tags: {
    edges: {
      node: {
        name: string;
        slug: string;
      };
    }[];
  };
};

export type AllPostsProps = {
  allPosts: {
    edges: {
      edges?: string[];
      node: NodeProps;
    }[];
  };
  preview: string;
  socials: {
    content: string;
  };
  edges: {
    node: NodeProps;
  }[];
};

export type PageProps = {
  page: {
    content: string;
    seo: seoProps;
  };
  socials: {
    content: string;
  };
};

export type PostPreviewProps = {
  title: string;
  coverImage: CoverImageProps;
  date: string;
  excerpt: string;
  author: AuthorProps;
  slug: string;
};

export type PostHeaderProps = {
  title: string;
  coverImage: CoverImageProps;
  date: string;
  author: AuthorProps;
  categories: {
    edges: {
      length: number;
      node: {
        name: string;
      };
    };
  };
  content: string;
};

export type MoreStoriesProps = {
  posts: {
    edges?: string[];
    node: NodeProps;
  }[];
};

export type RelatedPostsProps = {
  post: {
    slug: string;
    tags?: { edges?: { node: { name: string } }[] | { node: { name: string } } };
    categories?: { edges?: { node: { name: string } }[] | { node: { name: string } } };
  };
  posts: MoreStoriesProps['posts'];
};

export type HeroPostProps = {
  title: string;
  coverImage: CoverImageProps;
  date: string;
  excerpt: string;
  author: AuthorProps;
  slug: string;
};

export type Zone = 'city' | 'suburbs' | 'countryside';

export type ProjectStatus = 'live' | 'in progress' | 'retired';

export type ProjectProps = {
  name: string;
  builtAt?: string;
  why: string;
  learn: string;
  different: string;
  screenshot?: string;
  technologies?: string[];
  zone: Zone;
  url?: string;
  repo?: string;
  status?: ProjectStatus;
};

export type StopKind = 'station' | 'halt';

export type Stop = {
  id: string;
  name: string;
  kind: StopKind;
  zone: Zone;
  href: string;
  summary?: string;
  image?: string;
};

export type LineSource = { kind: 'projects' } | { kind: 'wordpress-category'; category: string };

export type Line = {
  name: string;
  slug: string;
  source: LineSource;
  slotsPerZone: Record<Zone, number>;
};

export type Slot = {
  zone: Zone;
  index: number;
};

export type PlacedStop = Stop & { slot: Slot };

export type RailwayLine = {
  line: Line;
  stops: PlacedStop[];
  overflow: Stop[];
};

export type RailwayWarning = {
  line: string;
  zone: Zone;
};

export type Railway = {
  lines: RailwayLine[];
  warnings: RailwayWarning[];
};

export type Point = { x: number; y: number };

export type LineTrack = {
  route: Point[];
  slots: Record<Zone, Point[]>;
};

export type Track = {
  loop: Point[];
  lines: Record<string, LineTrack>;
};

export type CreatedComment = {
  author: {
    node: {
      email: string;
      id: string;
      name: string;
      url: string;
    };
  };
  content: string;
  commentId: string;
  databaseId: number;
  date: string;
  id: string;
};

export type seoProps = {
  canonical: string;
  focuskw: string;
  metaDesc: string;
  metaKeywords: string;
  opengraphDescription: string;
  opengraphImage: {
    uri: string;
    altText: string;
    mediaItemUrl: string;
    mediaDetails: {
      width: string;
      height: string;
    };
  };
  opengraphTitle: string;
  opengraphUrl: string;
  opengraphSiteName: string;
  title: string;
};
