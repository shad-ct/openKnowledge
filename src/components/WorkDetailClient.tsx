"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  BookOpen, FileText, Quote, Sparkles, Star, Download, ExternalLink, 
  Bookmark, Clock, CheckCircle2, ChevronRight, Loader2, RefreshCw 
} from "lucide-react";

interface WorkDetailClientProps {
  initialWork: any;
}

export default function WorkDetailClient({ initialWork }: WorkDetailClientProps) {
  const [work, setWork] = useState(initialWork);
  
  // Library saving state
  const [isSaved, setIsSaved] = useState(false);
  const [readingStatus, setReadingStatus] = useState("WANT_TO_READ");
  const [libraryLoading, setLibraryLoading] = useState(true);

  // Review & Rating state
  const [rating, setRating] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  // AI Summary state
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const pubDate = work.publicationDate ? new Date(work.publicationDate) : null;
  const isBook = work.type === "BOOK" || work.type === "LITERATURE";

  // Check initial library status of this work for our demo user
  useEffect(() => {
    async function checkLibraryStatus() {
      try {
        const res = await fetch("/api/me/library");
        if (res.ok) {
          const library = await res.json();
          const entry = library.find((e: any) => e.workId === work.id);
          if (entry) {
            setIsSaved(true);
            setReadingStatus(entry.status);
          }
        }
      } catch (err) {
        console.error("Failed to check library status:", err);
      } finally {
        setLibraryLoading(false);
      }
    }

    checkLibraryStatus();

    // Check if initial work already has cached AI summary
    if (work.aiSummary) {
      try {
        setAiSummary(JSON.parse(work.aiSummary));
      } catch {
        // ignore
      }
    }
  }, [work.id, work.aiSummary]);

  // Handle Save toggle
  const toggleSave = async () => {
    try {
      const res = await fetch(`/api/works/${work.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: isSaved ? "unsave" : "save", status: readingStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsSaved(data.saved);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle reading status change
  const handleStatusChange = async (newStatus: string) => {
    setReadingStatus(newStatus);
    try {
      await fetch(`/api/works/${work.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      setIsSaved(true);
      
      // Post to reading history
      await fetch("/api/me/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workId: work.id, progress: newStatus === "COMPLETED" ? 100 : 25 }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Handle rating submission
  const submitRating = async (val: number) => {
    setRating(val);
    try {
      await fetch(`/api/works/${work.id}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: val }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Handle review submission
  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;

    setReviewLoading(true);
    try {
      const res = await fetch(`/api/works/${work.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: reviewText, spoiler: reviewSpoiler }),
      });
      if (res.ok) {
        // Reload work details from API to update reviews list
        const updatedRes = await fetch(`/api/works/${work.id}`);
        if (updatedRes.ok) {
          const updatedWork = await updatedRes.json();
          setWork(updatedWork);
          setReviewText("");
        }
      }
    } catch (err) {
      console.error("Failed to submit review:", err);
    } finally {
      setReviewLoading(false);
    }
  };

  // Fetch AI Summary lazily
  const generateAiSummary = async () => {
    setAiLoading(true);
    setAiError("");
    try {
      const res = await fetch(`/api/works/${work.id}/summary`);
      if (res.ok) {
        const data = await res.json();
        setAiSummary(data);
      } else {
        setAiError("Failed to generate summary. Please try again.");
      }
    } catch (err) {
      setAiError("API offline or timeout occurred.");
    } finally {
      setAiLoading(false);
    }
  };

  // Filter access locations
  const pdfLocations = work.accessLocations?.filter((l: any) => l.pdfUrl);
  const readLocations = work.accessLocations?.filter((l: any) => !l.pdfUrl);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in flex-grow">
      {/* Back button */}
      <Link href="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-6 font-mono">
        &larr; Back to Discover
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Metadata & Core Actions */}
        <div className="lg:col-span-1 space-y-6">
          {/* Cover & Core metadata */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl relative overflow-hidden">
            {work.coverUrl ? (
              <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden border border-slate-900 bg-slate-900 mb-6 shadow-2xl">
                <img
                  src={work.coverUrl}
                  alt={work.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            ) : (
              <div className="aspect-[3/4] w-full rounded-lg bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/20 border border-slate-900/60 mb-6 flex flex-col items-center justify-center p-6 text-center text-slate-600 relative">
                {isBook ? <BookOpen className="h-16 w-16 mb-4 text-indigo-500/20" /> : <FileText className="h-16 w-16 mb-4 text-indigo-500/20" />}
                <span className="text-[10px] uppercase font-semibold font-mono tracking-widest text-slate-500">
                  {work.type}
                </span>
                <span className="text-xs text-slate-600 mt-2 italic font-light max-w-xs">{work.title}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <span className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-xs font-semibold ${
                  isBook ? "bg-amber-950 text-amber-300 border border-amber-900/30" : "bg-indigo-950 text-indigo-300 border border-indigo-900/30"
                }`}>
                  {work.type.replace("_", " ")}
                </span>
                {work.openAccess && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-900/30">
                    Open Access [{work.oaStatus || "Free"}]
                  </span>
                )}
              </div>

              <h1 className="text-xl font-bold leading-tight text-white">{work.title}</h1>
              {work.subtitle && <p className="text-xs italic text-slate-400 font-light">{work.subtitle}</p>}

              <div className="border-t border-slate-900/80 pt-4 space-y-2">
                {/* Authors */}
                <div className="text-xs">
                  <span className="text-slate-500 font-semibold uppercase tracking-wider text-[9px] font-mono block mb-1">
                    Authors
                  </span>
                  <div className="flex flex-wrap gap-1.5 text-slate-200">
                    {work.authors.map((author: any, idx: number) => (
                      <span key={author.name}>
                        {author.id || author.openAlexId ? (
                          <Link href={`/authors/${author.id || author.openAlexId}`} className="text-indigo-400 hover:underline">
                            {author.name}
                          </Link>
                        ) : (
                          <span>{author.name}</span>
                        )}
                        {idx < work.authors.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Date */}
                {pubDate && (
                  <div className="text-xs">
                    <span className="text-slate-500 font-semibold uppercase tracking-wider text-[9px] font-mono block">
                      Published
                    </span>
                    <span className="text-slate-300 font-medium">
                      {pubDate.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
                    </span>
                  </div>
                )}

                {/* Venue/Journal */}
                {work.journal && (
                  <div className="text-xs">
                    <span className="text-slate-500 font-semibold uppercase tracking-wider text-[9px] font-mono block">
                      Journal / Venue
                    </span>
                    <span className="text-slate-300 font-medium italic">{work.journal}</span>
                  </div>
                )}

                {/* Publisher */}
                {work.publisher && (
                  <div className="text-xs">
                    <span className="text-slate-500 font-semibold uppercase tracking-wider text-[9px] font-mono block">
                      Publisher
                    </span>
                    <span className="text-slate-400">{work.publisher}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Center: Library saving, reading status */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
              Action Center
            </h3>

            {libraryLoading ? (
              <div className="flex justify-center py-2">
                <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
              </div>
            ) : (
              <div className="space-y-3">
                {/* Save Toggle Button */}
                <button
                  onClick={toggleSave}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all shadow-md ${
                    isSaved
                      ? "bg-rose-950/60 text-rose-300 border border-rose-900/35 hover:bg-rose-900/40"
                      : "bg-indigo-600 text-white hover:bg-indigo-500"
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? "fill-rose-400 text-rose-400" : ""}`} />
                  {isSaved ? "Remove from Library" : "Save to Library"}
                </button>

                {/* Reading Status dropdown */}
                {isSaved && (
                  <div className="flex flex-col gap-1.5 animate-fade-in">
                    <label className="text-[9px] uppercase tracking-wider font-semibold text-slate-500 font-mono">
                      Reading Tracker Status
                    </label>
                    <div className="relative">
                      <select
                        value={readingStatus}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-900 py-2.5 px-3 text-xs text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium"
                      >
                        <option value="WANT_TO_READ">Want to Read</option>
                        <option value="READING">Currently Reading</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="ABANDONED">On Hold / Abandoned</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Summaries, PDF links, Citations, Reviews */}
        <div className="lg:col-span-2 space-y-6">
          {/* PDF links Card */}
          {(pdfLocations && pdfLocations.length > 0) || (readLocations && readLocations.length > 0) ? (
            <div className="rounded-2xl border border-emerald-900/20 bg-emerald-950/10 p-6 shadow-xl">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 font-mono flex items-center gap-2 mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Read Online & Legal PDF Download
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pdfLocations?.map((loc: any, idx: number) => (
                  <a
                    key={idx}
                    href={loc.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-emerald-900/30 bg-emerald-950/20 hover:bg-emerald-900/40 p-3.5 text-xs font-semibold text-emerald-300 transition-all hover:-translate-y-0.5 shadow-sm"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      PDF [{loc.source}]
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                ))}

                {readLocations?.map((loc: any, idx: number) => (
                  <a
                    key={idx}
                    href={loc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-indigo-900/30 bg-slate-900/40 hover:bg-slate-900/70 p-3.5 text-xs font-semibold text-indigo-300 transition-all hover:-translate-y-0.5 shadow-sm"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      Read [{loc.source}]
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl flex items-center justify-between text-slate-500 py-4 text-xs font-light italic">
              No direct download links resolved. Search other repositories or lookup DOI: {work.doi || "N/A"}.
            </div>
          )}

          {/* AI Summarizer Card (Lazy Loading UI) */}
          <div className="rounded-2xl border border-violet-900/20 bg-slate-950 p-6 shadow-xl relative">
            <div className="flex items-center justify-between mb-4 border-b border-slate-900 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-400 font-mono flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-violet-400 fill-violet-400" />
                AI Reader Summary
              </h3>
              <span className="text-[9px] bg-violet-950/60 border border-violet-900/30 text-violet-300 px-2 py-0.5 rounded font-mono font-semibold">
                Gemini 1.5
              </span>
            </div>

            {aiSummary ? (
              <div className="space-y-4 animate-fade-in text-slate-300 text-xs leading-relaxed">
                <div>
                  <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-1 text-slate-400">
                    Short Thesis
                  </h4>
                  <p>{aiSummary.shortSummary}</p>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-1 text-slate-400">
                    ELI12 Explanation
                  </h4>
                  <p className="bg-slate-900/30 p-3 rounded-lg border border-slate-900/60 italic">
                    "{aiSummary.simpleExplanation}"
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-2 text-slate-400">
                      Key Takeaway Ideas
                    </h4>
                    <ul className="list-disc pl-4 space-y-1">
                      {aiSummary.keyIdeas?.map((idea: string, i: number) => (
                        <li key={i}>{idea}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-1 text-slate-400">
                        Target Difficulty
                      </h4>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        aiSummary.difficulty === "Beginner" 
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-900/30" 
                          : aiSummary.difficulty === "Advanced"
                          ? "bg-rose-950 text-rose-300 border border-rose-900/30"
                          : "bg-amber-950 text-amber-300 border border-amber-900/30"
                      }`}>
                        {aiSummary.difficulty}
                      </span>
                    </div>

                    {aiSummary.prerequisites && aiSummary.prerequisites.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-1 text-slate-400">
                          Suggested Prerequisites
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {aiSummary.prerequisites.map((p: string, i: number) => (
                            <span key={i} className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-medium">
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-100 uppercase tracking-wide text-[10px] font-mono mb-1 text-slate-400">
                    Why It Matters
                  </h4>
                  <p>{aiSummary.whyItMatters}</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-8">
                <p className="text-xs text-slate-400 max-w-sm mb-4 font-light leading-relaxed">
                  Summary is not yet cached in the database. Generate a structured AI synthesis outlining key ideas, ELI12, target difficulty, and prerequisites.
                </p>
                <button
                  onClick={generateAiSummary}
                  disabled={aiLoading}
                  className="flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 text-xs font-semibold shadow-lg shadow-violet-950/20 active:scale-97 transition-all focus:outline-none"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                      Analyzing work...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Request AI Summary
                    </>
                  )}
                </button>
                {aiError && <p className="text-[10px] text-rose-400 mt-2 font-mono">{aiError}</p>}
              </div>
            )}
          </div>

          {/* Abstract Description */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
              Abstract / Core Description
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-light whitespace-pre-line">
              {work.abstract || work.description || "No abstract or description provided for this work."}
            </p>
          </div>

          {/* Citation & Citation Network lists */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-2 border-b border-slate-900 pb-2">
                <Quote className="h-3.5 w-3.5 text-indigo-400" />
                References Citations ({work.references?.length || 0})
              </h3>
              {work.references && work.references.length > 0 ? (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {work.references.map((ref: any) => (
                    <Link
                      key={ref.id}
                      href={`/works/${ref.id}`}
                      className="block rounded-lg p-2 bg-slate-900/30 hover:bg-slate-900/60 border border-slate-900/60 transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-200 line-clamp-1 hover:text-indigo-400">
                        {ref.title}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono block mt-0.5">
                        Type: {ref.type} • Citations: {ref.citationCount || 0}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic py-2">No references stored or resolved.</p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-2 border-b border-slate-900 pb-2">
                <Quote className="h-3.5 w-3.5 text-indigo-400" />
                Cited By / Citing Works ({work.referencedBy?.length || 0})
              </h3>
              {work.referencedBy && work.referencedBy.length > 0 ? (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {work.referencedBy.map((ref: any) => (
                    <Link
                      key={ref.id}
                      href={`/works/${ref.id}`}
                      className="block rounded-lg p-2 bg-slate-900/30 hover:bg-slate-900/60 border border-slate-900/60 transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-200 line-clamp-1 hover:text-indigo-400">
                        {ref.title}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono block mt-0.5">
                        Type: {ref.type} • Citations: {ref.citationCount || 0}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic py-2">No incoming citations recorded in local DB.</p>
              )}
            </div>
          </div>

          {/* Community Reviews & Review Form */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-xl space-y-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono border-b border-slate-900 pb-2">
              Reader Reviews ({work.reviews?.length || 0})
            </h3>

            {work.reviews && work.reviews.length > 0 ? (
              <div className="space-y-4">
                {work.reviews.map((rev: any) => (
                  <div key={rev.id} className="rounded-xl bg-slate-900/40 p-4 border border-slate-900/60">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-indigo-400">@{rev.user.username}</span>
                      <span className="text-slate-500 font-mono">{new Date(rev.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300 italic">
                      "{rev.content}"
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 italic py-2">No reviews written for this work yet.</p>
            )}

            {/* Write Review Form */}
            <form onSubmit={submitReview} className="border-t border-slate-900/60 pt-4 space-y-3">
              <label className="text-[10px] uppercase font-semibold text-slate-400 font-mono tracking-wider">
                Write a review
              </label>

              {/* Star selector */}
              <div className="flex items-center gap-1.5 my-1">
                <span className="text-[10px] text-slate-500 font-mono mr-2">Your Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => submitRating(star)}
                    onMouseEnter={() => setRatingHover(star)}
                    onMouseLeave={() => setRatingHover(0)}
                    className="text-slate-650 hover:scale-110 active:scale-95 transition-all outline-none"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        star <= (ratingHover || rating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-600"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-500"
                placeholder="Share your thoughts on this work with other readers..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={reviewSpoiler}
                    onChange={(e) => setReviewSpoiler(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                  />
                  Contains spoilers
                </label>

                <button
                  type="submit"
                  disabled={reviewLoading || !reviewText.trim()}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition-all disabled:opacity-50"
                >
                  {reviewLoading ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
