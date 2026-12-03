import { lazy, Suspense, type ComponentType } from 'react';
import { Loading } from '@/components/Loading';

/** Route-level code splitting: each page's JS only downloads when its route is actually visited,
 * instead of every admin/student page shipping in one giant entry chunk on first load. Every route
 * page here takes no props (it reads its own data via hooks), so no generic is needed. */
export function lazyRoute(importer: () => Promise<{ default: ComponentType<Record<string, never>> }>) {
  const Component = lazy(importer);
  return (
    <Suspense fallback={<Loading />}>
      <Component />
    </Suspense>
  );
}
