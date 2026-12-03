export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={['planify-skeleton rounded-xl', className].join(' ')} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-8" aria-label="Memuat halaman">
      <div className="space-y-2">
        <SkeletonBlock className="h-4 w-28" />
        <SkeletonBlock className="h-8 w-64" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <SkeletonBlock className="h-44 w-full rounded-2xl" />
        <SkeletonBlock className="h-44 w-full rounded-2xl" />
      </div>
      <SkeletonBlock className="h-56 w-full rounded-2xl" />
    </div>
  );
}
