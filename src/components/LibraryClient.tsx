"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import WorkCard from "./WorkCard";
import { Bookmark, Clock, Quote, Trash2, Sparkles } from "lucide-react";
import { useInfiniteWorks } from "@/hooks/useInfiniteWorks";

interface LibraryClientProps {
  initialLibrary: any[];
  initialHistory: any[];
  initialReviews: any[];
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

export default function LibraryClient({
  initialLibrary,
  initialHistory,
  initialReviews,
}: LibraryClientProps) {
  const [activeTab, setActiveTab] = useState("SAVED");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Infinite works query for SAVED library works
  const {
    items: libraryEntries,
    setItems: setLibraryEntries,
    loading: loadingLibrary,
    error: errorLibrary,
    hasMore: hasMoreLibrary,
    loadMore: loadMoreLibrary,
    retry: retryLibrary,
  } = useInfiniteWorks({
    url: "/api/me/library",
    params: { status: statusFilter },
    limit: 12,
    enabled: activeTab === "SAVED",
  });

  // Infinite works query for READING history
  const {
    items: historyEntries,
    loading: loadingHistory,
    error: errorHistory,
    hasMore: hasMoreHistory,
    loadMore: loadMoreHistory,
    retry: retryHistory,
  } = useInfiniteWorks({
    url: "/api/me/history",
    params: {},
    limit: 12,
    enabled: activeTab === "HISTORY",
  });

  // Unpaginated user reviews
  const [reviews, setReviews] = useState(initialReviews);

  const librarySentinelRef = useRef<HTMLDivElement>(null);
  const historySentinelRef = useRef<HTMLDivElement>(null);

  // IntersectionObserver for Library Tab
  useEffect(() => {
    const sentinel = librarySentinelRef.current;
    if (!sentinel || !hasMoreLibrary || loadingLibrary) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMoreLibrary();
        }
      },
      { rootMargin: "800px" }
    );

    observer.observe(sentinel);
    return () => {
      observer.unobserve(sentinel);
    };
  }, [hasMoreLibrary, loadingLibrary, loadMoreLibrary]);

  // IntersectionObserver for History Tab
  useEffect(() => {
    const sentinel = historySentinelRef.current;
    if (!sentinel || !hasMoreHistory || loadingHistory) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMoreHistory();
        }
      },
      { rootMargin: "800px" }
    );

    observer.observe(sentinel);
    return () => {
      observer.unobserve(sentinel);
    };
  }, [hasMoreHistory, loadingHistory, loadMoreHistory]);

  // Remove a work from library
  const removeEntry = async (workId: string) => {
    try {
      const res = await fetch(`/api/works/${workId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unsave" }),
      });
      if (res.ok) {
        setLibraryEntries((prev) => prev.filter((entry) => entry.workId !== workId));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in flex-grow">
      {/* Title Header */}
      <div className="border-b border-slate-900 pb-5 mb-8">
        <h1 className="text-3xl font-extrabold text-white">My Library Dashboard</h1>
        <p className="text-xs text-slate-500 mt-1.5">
          Manage your saved works, track reading progress, and view written reviews.
        </p>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-slate-900 gap-6 text-sm font-semibold mb-6">
        <button
          onClick={() => setActiveTab("SAVED")}
          className={`flex items-center gap-1.5 pb-3 border-b-2 transition-all ${
            activeTab === "SAVED"
               ? "border-indigo-500 text-white"
               : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <Bookmark className="h-4 w-4" />
          Saved Works
        </button>
        <button
          onClick={() => setActiveTab("HISTORY")}
          className={`flex items-center gap-1.5 pb-3 border-b-2 transition-all ${
            activeTab === "HISTORY"
              ? "border-indigo-500 text-white"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <Clock className="h-4 w-4" />
          Reading History
        </button>
        <button
          onClick={() => setActiveTab("REVIEWS")}
          className={`flex items-center gap-1.5 pb-3 border-b-2 transition-all ${
            activeTab === "REVIEWS"
              ? "border-indigo-500 text-white"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          <Quote className="h-4 w-4" />
          My Reviews ({reviews.length})
        </button>
      </div>

      {/* Tab: Saved Works */}
      {activeTab === "SAVED" && (
        <div className="space-y-6">
          {/* Status filter toolbar */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="text-slate-500 font-mono mr-2">Filter status:</span>
            {["ALL", "WANT_TO_READ", "READING", "COMPLETED", "ABANDONED"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 border transition-all ${
                  statusFilter === st
                    ? "bg-indigo-600 text-white border-indigo-500"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>

          {libraryEntries.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {libraryEntries.map((entry) => (
                  <div key={entry.id} className="relative group">
                    <WorkCard work={entry.work} />
                    
                    {/* Absolute remove button */}
                    <button
                      onClick={() => removeEntry(entry.workId)}
                      className="absolute top-4 right-4 z-10 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950/80 border border-slate-900 text-slate-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all shadow-md focus:opacity-100"
                      title="Remove from library"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                    {/* Reading status pill overlays */}
                    <span className="absolute bottom-20 left-6 z-10 rounded px-2 py-0.5 text-[9px] font-bold bg-slate-950 border border-slate-900/60 text-slate-400 font-mono shadow-sm">
                      {entry.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
                {/* Loader Skeletons */}
                {loadingLibrary && [...Array(3)].map((_, i) => (
                  <WorkCardSkeleton key={i} />
                ))}
              </div>

              {/* Error and retry */}
              {errorLibrary && (
                <div className="text-center bg-red-950/20 border border-red-900/30 p-4 rounded-xl max-w-md mx-auto">
                  <p className="text-sm text-red-400">{errorLibrary}</p>
                  <button
                    onClick={retryLibrary}
                    className="mt-2 text-xs bg-red-900/40 text-red-200 px-3 py-1 rounded hover:bg-red-900/60 transition"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Sentinel scroll trigger */}
              {hasMoreLibrary && !loadingLibrary && <div ref={librarySentinelRef} className="h-12 mt-4" />}

              {/* End of library list */}
              {!hasMoreLibrary && !loadingLibrary && libraryEntries.length > 0 && (
                <div className="text-center py-8 border-t border-slate-900/50">
                  <p className="text-xs text-slate-500 font-light flex items-center justify-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    You've reached the end of your library.
                  </p>
                </div>
              )}
            </div>
          ) : (
            !loadingLibrary && (
              <div className="text-center text-slate-500 py-16 rounded-2xl border border-dashed border-slate-900 bg-slate-950/20">
                <p className="text-sm">Your library is currently empty under this filter.</p>
                <Link href="/" className="mt-3 inline-block text-xs text-indigo-400 hover:underline">
                  Discover new works &rarr;
                </Link>
              </div>
            )
          )}

          {/* Skeletons for initial loading state */}
          {loadingLibrary && libraryEntries.length === 0 && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <WorkCardSkeleton key={i} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Reading History */}
      {activeTab === "HISTORY" && (
        <div className="space-y-4">
          {historyEntries.length > 0 ? (
            <div className="space-y-4 max-w-3xl">
              <div className="grid grid-cols-1 gap-4">
                {historyEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-slate-900 bg-slate-950 p-5 gap-4 hover:border-slate-800 transition-colors"
                  >
                    <div className="space-y-1">
                      <Link
                        href={`/works/${entry.work.id}`}
                        className="text-sm font-bold text-white hover:text-indigo-400 transition-colors"
                      >
                        {entry.work.title}
                      </Link>
                      <p className="text-xs text-slate-400">
                        {entry.work.authors.map((a: any) => a.name).join(", ")}
                      </p>
                      <span className="text-[10px] text-slate-500 font-mono block">
                        Last read: {new Date(entry.updatedAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 min-w-36">
                      {/* Progress bar */}
                      <div className="w-full">
                        <div className="flex justify-between text-[10px] font-mono mb-1 text-slate-400">
                          <span>Progress</span>
                          <span>{entry.progress}%</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800/80">
                          <div
                            className="bg-indigo-500 h-full rounded-full transition-all"
                            style={{ width: `${entry.progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Error and retry */}
              {errorHistory && (
                <div className="text-center bg-red-950/20 border border-red-900/30 p-4 rounded-xl max-w-md mx-auto">
                  <p className="text-sm text-red-400">{errorHistory}</p>
                  <button
                    onClick={retryHistory}
                    className="mt-2 text-xs bg-red-900/40 text-red-200 px-3 py-1 rounded hover:bg-red-900/60 transition"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Sentinel scroll trigger */}
              {hasMoreHistory && !loadingHistory && <div ref={historySentinelRef} className="h-12 mt-4" />}

              {/* End of history list */}
              {!hasMoreHistory && !loadingHistory && historyEntries.length > 0 && (
                <div className="text-center py-8 border-t border-slate-900/50">
                  <p className="text-xs text-slate-500 font-light flex items-center justify-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    You've reached the end of your reading history.
                  </p>
                </div>
              )}
            </div>
          ) : (
            !loadingHistory && (
              <div className="text-center text-slate-500 py-16 rounded-2xl border border-dashed border-slate-900 bg-slate-950/20">
                <p className="text-sm">You haven't tracked reading progress on any works yet.</p>
              </div>
            )
          )}

          {/* Skeletons for initial loading state */}
          {loadingHistory && historyEntries.length === 0 && (
            <div className="space-y-4 max-w-3xl">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 rounded-xl border border-slate-900 bg-slate-950 p-5 animate-pulse" />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Reviews */}
      {activeTab === "REVIEWS" && (
        <div className="space-y-4">
          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 max-w-3xl">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-900 bg-slate-950 p-5 space-y-3 hover:border-slate-800 transition-colors animate-fade-in"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <Link
                      href={`/works/${rev.work.id}`}
                      className="font-bold text-slate-200 hover:text-indigo-400 transition-colors"
                    >
                      {rev.work.title}
                    </Link>
                    <span className="text-slate-500 font-mono">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "{rev.content}"
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-slate-500 py-16 rounded-2xl border border-dashed border-slate-900 bg-slate-950/20">
              <p className="text-sm">You haven't written any reviews yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
