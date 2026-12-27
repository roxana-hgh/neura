/** Placeholder rows, about as tall as the real ones so nothing jumps. */
export default function RowSkeleton({ rows, className = "h-10" }: { rows: number; className?: string }) {
  return (
    <div aria-hidden="true" className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-lg bg-muted/60 motion-reduce:animate-none ${className}`} />
      ))}
    </div>
  );
}
