"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface UseInfiniteWorksOptions {
  url: string;
  params?: Record<string, string | number | boolean | undefined | null>;
  limit?: number;
  enabled?: boolean;
}

export function useInfiniteWorks({
  url,
  params = {},
  limit = 20,
  enabled = true,
}: UseInfiniteWorksOptions) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const nextCursorRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isFetchingRef = useRef(false);

  // Serialize params to detect changes
  const serializedParams = JSON.stringify(params);

  // Perform the actual fetch request
  const fetchPage = useCallback(
    async (cursor: string | null, isRetry = false) => {
      if (!enabled) return;
      if (isFetchingRef.current) return;

      isFetchingRef.current = true;
      setLoading(true);
      setError(null);

      // Create new abort controller
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        // Build query string
        const queryParams = new URLSearchParams();
        queryParams.set("limit", limit.toString());
        if (cursor) {
          queryParams.set("cursor", cursor);
        }

        // Add additional params
        Object.entries(params).forEach(([key, val]) => {
          if (val !== undefined && val !== null && val !== "") {
            queryParams.set(key, val.toString());
          }
        });

        const fetchUrl = `${url}${url.includes("?") ? "&" : "?"}${queryParams.toString()}`;
        const res = await fetch(fetchUrl, {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch works: ${res.statusText}`);
        }

        const data = await res.json();
        
        // Extract works/items list (handling different API response keys)
        const newItems = data.works || data.items || [];

        setItems((prev) => {
          // Client-side deduplication using a Map
          const map = new Map<string, any>();
          prev.forEach((item) => map.set(item.id, item));
          newItems.forEach((item: any) => map.set(item.id, item));
          return Array.from(map.values());
        });

        nextCursorRef.current = data.nextCursor || null;
        setHasMore(data.hasMore ?? false);
      } catch (err: any) {
        if (err.name === "AbortError") {
          // Planned cancellation, ignore
          return;
        }
        console.error("Infinite query fetch page failed:", err);
        setError(err.message || "Something went wrong. Please try again.");
      } finally {
        isFetchingRef.current = false;
        setLoading(false);
      }
    },
    [url, serializedParams, limit, enabled]
  );

  // Load next page
  const loadMore = useCallback(() => {
    if (loading || !hasMore || isFetchingRef.current) return;
    fetchPage(nextCursorRef.current);
  }, [loading, hasMore, fetchPage]);

  // Retry the current page fetch (without resetting loaded items)
  const retry = useCallback(() => {
    fetchPage(nextCursorRef.current, true);
  }, [fetchPage]);

  // Reset function
  const reset = useCallback(() => {
    // Abort any pending fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setItems([]);
    setHasMore(true);
    setLoading(false);
    setError(null);
    nextCursorRef.current = null;
    isFetchingRef.current = false;
  }, []);

  // Trigger reset and load first page on parameter or URL changes
  useEffect(() => {
    reset();
    if (enabled) {
      fetchPage(null);
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [url, serializedParams, enabled]);

  return {
    items,
    setItems,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
    reset,
  };
}
