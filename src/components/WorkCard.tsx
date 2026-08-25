import Link from "next/link";
import { BookOpen, FileText, Bookmark, Quote, Sparkles } from "lucide-react";

interface WorkCardProps {
  work: {
    id: string;
    title: string;
    subtitle?: string | null;
    type: string;
    publicationDate?: Date | string | null;
    journal?: string | null;
    openAccess: boolean;
    oaStatus?: string | null;
    citationCount?: number | null;
    authors: { id?: string; name: string; openAlexId?: string | null }[];
    topics?: { name: string }[];
    aiSummary?: string | null;
  };
}

export default function WorkCard({ work }: WorkCardProps) {
  const pubDate = work.publicationDate ? new Date(work.publicationDate) : null;
  const pubYear = pubDate ? pubDate.getFullYear() : "N/A";
  
  // Format citation counts
  const formatCitations = (count?: number | null) => {
    if (!count) return "0";
    if (count >= 1000) return (count / 1000).toFixed(1) + "k";
    return count.toString();
  };

  const isBook = work.type === "BOOK" || work.type === "LITERATURE";

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-900 bg-slate-950 p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-slate-800 hover:bg-slate-900/50 hover:shadow-xl hover:shadow-indigo-500/5">
      {/* Glow highlight on hover */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div>
        {/* Badges strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-medium shadow-sm ${
            isBook 
              ? "bg-amber-950/60 text-amber-300 border border-amber-900/30" 
              : "bg-indigo-950/60 text-indigo-300 border border-indigo-900/30"
          }`}>
            {isBook ? <BookOpen className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
            {work.type.replace("_", " ")}
          </span>

          <div className="flex items-center gap-2">
            {work.openAccess && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/60 px-2 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-900/30 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                OA [{work.oaStatus || "Free"}]
              </span>
            )}
            
            {work.aiSummary && (
              <span className="inline-flex items-center gap-1 rounded-md bg-violet-950/60 px-2 py-0.5 text-[10px] font-medium text-violet-300 border border-violet-900/30 shadow-sm" title="AI Summary Available">
                <Sparkles className="h-2.5 w-2.5 text-violet-400" />
                AI Summary
              </span>
            )}
          </div>
        </div>

        {/* Title & Subtitle */}
        <Link href={`/works/${work.id}`} className="block focus:outline-none">
          <h3 className="font-semibold text-base leading-snug text-slate-100 group-hover:text-white transition-colors line-clamp-2">
            {work.title}
          </h3>
          {work.subtitle && (
            <p className="mt-1 text-xs text-slate-400 line-clamp-1 italic font-light">
              {work.subtitle}
            </p>
          )}
        </Link>

        {/* Authors bibliography */}
        <p className="mt-3 text-xs text-slate-400 line-clamp-1">
          {work.authors.map((author, index) => (
            <span key={author.name}>
              {author.id || author.openAlexId ? (
                <Link
                  href={`/authors/${author.id || author.openAlexId}`}
                  className="hover:text-indigo-400 hover:underline transition-all"
                >
                  {author.name}
                </Link>
              ) : (
                <span>{author.name}</span>
              )}
              {index < work.authors.length - 1 ? ", " : ""}
            </span>
          ))}
        </p>

        {/* Journal / Source Details */}
        {work.journal && (
          <p className="mt-1 text-[11px] text-slate-500 italic line-clamp-1 font-mono">
            {work.journal}
          </p>
        )}
      </div>

      {/* Footer stats details */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-900/80 pt-4">
        <span className="text-[11px] font-mono text-slate-500">{pubYear}</span>
        
        <div className="flex items-center gap-4 text-slate-400 text-xs">
          <span className="flex items-center gap-1" title="Citation Count">
            <Quote className="h-3 w-3 text-indigo-500/80" />
            {formatCitations(work.citationCount)}
          </span>
          <Link
            href={`/works/${work.id}`}
            className="flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-slate-300 hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-semibold"
          >
            Explore &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
