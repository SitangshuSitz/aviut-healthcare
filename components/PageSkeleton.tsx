import { Navbar } from "@/components/Navbar";

/**
 * Shown the moment a portal link is clicked, while the server loads the page's data,
 * so the app never looks frozen. Used by the loading.tsx files.
 */
export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  const bar = "rounded-md bg-slate-200/80";
  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <div className="mx-auto max-w-5xl animate-pulse px-4 py-8 sm:py-10" aria-busy="true" aria-label="Loading">
        <div className={`${bar} h-8 w-64`} />
        <div className={`${bar} mt-3 h-4 w-96 max-w-full`} />
        <div className="mt-3 border-t-2 border-brand-red/40" />
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="panel">
              <div className={`${bar} h-3 w-20`} />
              <div className={`${bar} mt-3 h-7 w-12`} />
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-3">
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="panel">
              <div className={`${bar} h-5 w-1/3`} />
              <div className={`${bar} mt-3 h-4 w-2/3`} />
              <div className={`${bar} mt-2 h-4 w-1/2`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
