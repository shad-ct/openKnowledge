"use client";

import { useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import SearchAutocomplete from "./SearchAutocomplete";
import WorkCard from "./WorkCard";
import { XCircle, Sparkles } from "lucide-react";
import { useInfiniteWorks } from "@/hooks/useInfiniteWorks";

interface HomeSearchManagerProps {
  children: React.ReactNode;
}

function WorkCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-900 bg-slate-950 p-6 shadow-md animate-pulse space-y-4">
      <div className="flex justify-between items-center">
        <div className="h-5 w-20 bg-slate-900 rounded" />
        <div className="h-4 w-12 bg-slate-900 rounded" />
      </div>
      <div className="space-y-2">
        <div className="h-6 w-3/4 bg-slate-900/70 rounded" />
        <div className="h-6 w-1/2 bg-slate-900/50 rounded" />
      </div>
      <div className="h-4 w-1/3 bg-slate-900/45 rounded" />
      <div className="pt-4 border-t border-slate-900/80 flex justify-between items-center">
        <div className="h-4 w-10 bg-slate-900 rounded" />
        <div className="h-7 w-20 bg-slate-900 rounded" />
      </div>
    </div>
  );
}

function SearchManagerContent({ children }: HomeSearchManagerProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const searchQuery = searchParams.get("q") || "";
  const activeTypeFilter = (searchParams.get("type") || "ALL").toUpperCase();

  const {
    items: works,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
  } = useInfiniteWorks({
    url: "/api/search",
    params: {
      q: searchQuery,
      type: activeTypeFilter === "ALL" ? "" : activeTypeFilter === "BOOKS" ? "BOOK" : "PAPER",
    },
    enabled: searchQuery.trim().length > 0,
  });

  const setParams = (newParams: Record<string, string>) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, val]) => {
      if (val) {
        nextParams.set(key, val);
      } else {
        nextParams.delete(key);
      }
    });
    router.push(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  const handleSearchSubmit = (query: string) => {
    setParams({ q: query, type: "ALL" });
  };

  const clearSearch = () => {
    router.push(pathname, { scroll: false });
  };

  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      {
        rootMargin: "800px",
      }
    );

    observer.observe(sentinel);
    return () => {
      observer.unobserve(sentinel);
    };
  }, [hasMore, loading, loadMore]);

  return (
    <div className="flex flex-col flex-1">
      {/* Search Header Banner */}
      <div className="relative border-b border-slate-900 bg-slate-950 py-12 md:py-20 bg-radial-highlight">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl bg-gradient-to-r from-white via-slate-200 to-indigo-200 bg-clip-text text-transparent">
            Explore the Architecture of Human Knowledge
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm md:text-base text-slate-400 font-light">
            Search peer-reviewed research papers, preprints, and classic literature. Instantly lookup open-access copies and check AI summaries.
          </p>

          <div className="mt-8">
            <SearchAutocomplete onSearchSubmit={handleSearchSubmit} />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex-grow">
        {searchQuery.trim().length > 0 ? (
          /* Search Results View */
          <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-900 pb-5 gap-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Search Results for <span className="text-indigo-400">"{searchQuery}"</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Showing {works.length} matching works in database & registries
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Filter buttons */}
                <div className="flex rounded-md bg-slate-900 p-0.5 border border-slate-800 text-[10px] font-semibold">
                  <button
                    onClick={() => setParams({ type: "ALL" })}
                    className={`rounded px-2.5 py-1 transition-all ${
                      activeTypeFilter === "ALL" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setParams({ type: "PAPERS" })}
                    className={`rounded px-2.5 py-1 transition-all ${
                      activeTypeFilter === "PAPERS" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Papers
                  </button>
                  <button
                    onClick={() => setParams({ type: "BOOKS" })}
                    className={`rounded px-2.5 py-1 transition-all ${
                      activeTypeFilter === "BOOKS" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Books
                  </button>
                </div>

                <button
                  onClick={clearSearch}
                  className="flex items-center gap-1 rounded-md border border-slate-800 hover:border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-all shadow-inner"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
            </div>

            {works && works.length > 0 ? (
              <div className="mt-8">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {works.map((work) => (
                    <WorkCard key={work.id} work={work} />
                  ))}
                  {/* Append loader skeletons */}
                  {loading && [...Array(3)].map((_, i) => (
                    <WorkCardSkeleton key={i} />
                  ))}
                </div>

                {/* Error with recovery */}
                {error && (
                  <div className="mt-8 text-center bg-red-950/20 border border-red-900/30 p-4 rounded-xl max-w-md mx-auto">
                    <p className="text-sm text-red-400">{error}</p>
                    <button
                      onClick={retry}
                      className="mt-2 text-xs bg-red-900/40 text-red-200 px-3 py-1 rounded hover:bg-red-900/60 transition"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {/* Sentinel boundary */}
                {hasMore && !loading && <div ref={loadMoreRef} className="h-12 mt-4" />}

                {/* End of Feed state */}
                {!hasMore && !loading && (
                  <div className="mt-16 text-center py-8 border-t border-slate-900/50">
                    <p className="text-xs text-slate-500 font-light flex items-center justify-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                      You've reached the end. But there's always more to discover.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              !loading && (
                <div className="mt-12 text-center text-slate-500 py-16 rounded-2xl border border-dashed border-slate-900 bg-slate-950/20">
                  <p className="text-sm">No results match the query or active filter.</p>
                  <button
                    onClick={() => setParams({ type: "ALL" })}
                    className="mt-3 text-xs text-indigo-400 hover:underline"
                  >
                    Reset filters
                  </button>
                </div>
              )
            )}

            {/* Skeletons for initial query loading */}
            {loading && works.length === 0 && (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <WorkCardSkeleton key={i} />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Default Dashboard View (curated grids, surprise button, stats) */
          <div className="flex flex-col gap-12">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HomeSearchManager({ children }: HomeSearchManagerProps) {
  return (
    <Suspense fallback={
      <div className="flex-grow flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent mx-auto" />
          <p className="text-xs text-slate-500 font-mono">Initializing Discovery Hub...</p>
        </div>
      </div>
    }>
      <SearchManagerContent>{children}</SearchManagerContent>
    </Suspense>
  );
}
