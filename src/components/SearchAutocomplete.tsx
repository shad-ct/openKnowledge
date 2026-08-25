"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, BookOpen, User, Tag, ArrowRight } from "lucide-react";
import Link from "next/link";

// Helper to debounce state updates
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface SearchAutocompleteProps {
  onSearchSubmit?: (query: string, results?: any) => void;
}

export default function SearchAutocomplete({ onSearchSubmit }: SearchAutocompleteProps) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>({ works: [], authors: [], topics: [] });

  const debouncedQuery = useDebounce(query, 300);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch suggestions
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults({ works: [], authors: [], topics: [] });
      setLoading(false);
      return;
    }

    async function fetchSuggestions() {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch (err) {
        console.error("Autocomplete fetch failed:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchSuggestions();
  }, [debouncedQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(query);
    }
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto" ref={dropdownRef}>
      {/* Search Input Box */}
      <form onSubmit={handleSubmit} className="relative z-30">
        <div className="relative flex items-center">
          <Search className="absolute left-4 h-5 w-5 text-slate-500" />
          <input
            type="text"
            className="w-full rounded-full border border-slate-800 bg-slate-900/60 py-3.5 pl-12 pr-12 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-lg shadow-indigo-950/10 transition-all font-medium"
            placeholder="Search papers, DOIs, arXiv IDs, or authors..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
          />
          <div className="absolute right-4 flex items-center gap-1.5">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
            ) : (
              <button
                type="submit"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-md"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Autocomplete Dropdown overlay */}
      {isOpen && query.trim() && (
        <div className="absolute top-full left-0 z-20 mt-2.5 w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/95 backdrop-blur-xl shadow-2xl shadow-indigo-950/40 animate-fade-in max-h-[480px] overflow-y-auto">
          {loading && results.works.length === 0 && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Searching scholarly database...
            </div>
          )}

          {!loading && results.works.length === 0 && results.authors.length === 0 && results.topics.length === 0 && (
            <div className="py-8 text-center text-sm text-slate-500 font-light">
              No direct matches found. Press enter to run a deep lookup.
            </div>
          )}

          {/* Section: Works */}
          {results.works.length > 0 && (
            <div className="border-b border-slate-900/60 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 font-mono">
                <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                Works & Papers
              </h4>
              <div className="space-y-1.5">
                {results.works.slice(0, 5).map((w: any) => (
                  <Link
                    key={w.id}
                    href={`/works/${w.id}`}
                    onClick={() => setIsOpen(false)}
                    className="flex flex-col rounded-lg p-2.5 hover:bg-slate-900/80 hover:text-white transition-colors"
                  >
                    <span className="text-xs font-semibold text-slate-200 line-clamp-1 group-hover:text-white">
                      {w.title}
                    </span>
                    <span className="mt-0.5 text-[10px] text-slate-500 line-clamp-1">
                      {w.authors?.map((a: any) => a.name).join(", ")} {w.publicationDate ? `• ${new Date(w.publicationDate).getFullYear()}` : ""}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Section: Authors */}
          {results.authors.length > 0 && (
            <div className="border-b border-slate-900/60 p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 font-mono">
                <User className="h-3.5 w-3.5 text-violet-400" />
                Authors
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {results.authors.slice(0, 4).map((a: any) => (
                  <Link
                    key={a.id || a.openAlexId}
                    href={`/authors/${a.id || a.openAlexId}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-slate-900/80 hover:text-white transition-colors text-xs font-medium text-slate-300"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-slate-400 border border-slate-800">
                      {a.name[0]}
                    </div>
                    <div className="flex flex-col">
                      <span className="line-clamp-1">{a.name}</span>
                      {a.orcid && <span className="text-[8px] text-slate-500 font-mono">ORCID: {a.orcid}</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Section: Topics */}
          {results.topics.length > 0 && (
            <div className="p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 font-mono">
                <Tag className="h-3.5 w-3.5 text-amber-400" />
                Topics
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {results.topics.slice(0, 8).map((t: any) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setQuery(t.name);
                      setIsOpen(false);
                      if (router) {
                        router.push(`/?q=${encodeURIComponent(t.name)}`);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-900 hover:bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300 border border-slate-800 transition-colors"
                  >
                    #{t.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
