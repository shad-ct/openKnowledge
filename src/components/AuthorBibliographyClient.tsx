"use client";

import { useEffect, useRef } from "react";
import { useInfiniteWorks } from "@/hooks/useInfiniteWorks";
import WorkCard from "./WorkCard";
import { Sparkles } from "lucide-react";

interface AuthorBibliographyClientProps {
  authorId: string;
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

export default function AuthorBibliographyClient({ authorId }: AuthorBibliographyClientProps) {
  const {
    items: works,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
  } = useInfiniteWorks({
    url: `/api/authors/${authorId}/works`,
    params: {},
    limit: 12,
  });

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

  if (works.length === 0 && !loading && !error) {
    return (
      <div className="text-center text-slate-500 py-16 rounded-2xl border border-dashed border-slate-900 bg-slate-950/20">
        <p className="text-sm">No publications loaded or indexed for this author.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {works.map((work) => (
          <WorkCard key={work.id} work={work} />
        ))}
        {/* Append loading skeletons */}
        {loading && [...Array(3)].map((_, i) => (
          <WorkCardSkeleton key={i} />
        ))}
      </div>

      {/* Error with recovery */}
      {error && (
        <div className="text-center bg-red-950/20 border border-red-900/30 p-4 rounded-xl max-w-md mx-auto">
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={retry}
            className="mt-2 text-xs bg-red-900/40 text-red-200 px-3 py-1 rounded hover:bg-red-900/60 transition"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Sentinel scroll trigger */}
      {hasMore && !loading && <div ref={loadMoreRef} className="h-12 mt-4" />}

      {/* End of bibliography state */}
      {!hasMore && !loading && works.length > 0 && (
        <div className="text-center py-8 border-t border-slate-900/50">
          <p className="text-xs text-slate-500 font-light flex items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            End of bibliography.
          </p>
        </div>
      )}
    </div>
  );
}
