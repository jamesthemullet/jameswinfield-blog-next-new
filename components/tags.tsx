import Link from 'next/link';
import type { TagsProps } from '../lib/types';

export default function Tags({ tags }: TagsProps) {
  return (
    <div className="max-w-2xl mx-auto">
      <p className="mt-8 text-lg font-bold">Tagged</p>
      {Array.isArray(tags.edges) && (
        <ul className="flex flex-wrap gap-2 mt-2">
          {tags.edges.map((tag) => (
            <li key={tag.node.slug}>
              <Link
                href={`/tags/${tag.node.slug}`}
                className="inline-block bg-gray-100 text-sm px-3 py-1 rounded-full text-gray-800 hover:bg-gray-200 transition-colors font-normal">
                {tag.node.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
