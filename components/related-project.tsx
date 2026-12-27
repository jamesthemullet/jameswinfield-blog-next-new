import Link from 'next/link';
import type { ProjectProps } from '../lib/types';

type RelatedProjectProps = {
  project: Pick<ProjectProps, 'name'>;
};

export default function RelatedProject({ project }: RelatedProjectProps) {
  return (
    <div className="max-w-2xl mx-auto mt-12 mb-4 pt-8 border-t border-accent-2">
      <p className="text-lg">
        This post is about a project I built —{' '}
        <Link href="/projects" className="font-bold underline hover:text-my-blue transition-colors">
          see {project.name} on the projects page
        </Link>
        .
      </p>
    </div>
  );
}
