interface SkeletonProps {
  className?: string;
}

/** A single shimmering placeholder block. Compose these into page-shaped stubs. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return <div className={`skeleton ${className}`} />;
}

/**
 * Wraps a set of skeletons so assistive tech announces the wait and, once
 * `label` disappears, the real content. Without this a screen reader user hears
 * nothing at all while a page loads.
 */
export function SkeletonGroup({
  label = "Loading",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card space-y-2 p-4">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}
