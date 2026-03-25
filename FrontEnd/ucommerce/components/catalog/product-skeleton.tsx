export function ProductSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/8 bg-white/4 p-5">
      <div className="absolute inset-0 animate-pulse bg-[linear-gradient(110deg,rgba(255,255,255,0.03),rgba(255,255,255,0.07),rgba(255,255,255,0.03))]" />
      <div className="relative space-y-8">
        <div className="flex items-center justify-between">
          <div className="h-6 w-28 rounded-full bg-white/8" />
          <div className="h-4 w-12 rounded bg-white/8" />
        </div>
        <div className="space-y-3">
          <div className="h-8 w-2/3 rounded bg-white/8" />
          <div className="h-4 w-1/2 rounded bg-white/8" />
        </div>
        <div className="flex items-end justify-between">
          <div className="space-y-3">
            <div className="h-4 w-20 rounded bg-white/8" />
            <div className="h-8 w-28 rounded bg-white/8" />
          </div>
          <div className="h-10 w-24 rounded-full bg-white/8" />
        </div>
      </div>
    </div>
  );
}
