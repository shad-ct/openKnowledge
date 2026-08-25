import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";
import { ingestWork } from "@/lib/ingestion";
import AuthorBibliographyClient from "@/components/AuthorBibliographyClient";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen, Shield } from "lucide-react";

export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AuthorPage({ params }: PageProps) {
  const { id } = await params;

  // 1. Find author locally
  let author = await db.author.findFirst({
    where: {
      OR: [
        { id },
        { openAlexId: id },
      ],
    },
  });

  // 2. If not found, fetch from OpenAlex
  if (!author) {
    const openAlex = new OpenAlexClient();
    try {
      const liveAuthor = await openAlex.getAuthor(id);
      if (liveAuthor) {
        // Create author
        author = await db.author.create({
          data: {
            name: liveAuthor.name,
            orcid: liveAuthor.orcid,
            openAlexId: liveAuthor.openAlexId || id,
            bio: liveAuthor.bio,
          },
        });

        // Let's also fetch their works from OpenAlex to populate their profile
        const politeParam = process.env.UNPAYWALL_EMAIL ? `&mailto=${process.env.UNPAYWALL_EMAIL}` : "";
        const worksUrl = `https://api.openalex.org/works?filter=author.id:${liveAuthor.openAlexId || id}&per_page=15${politeParam}`;
        
        const response = await fetch(worksUrl);
        if (response.ok) {
          const worksData = await response.json();
          if (worksData && worksData.results) {
            // Ingest works and link to this author
            for (const ow of worksData.results) {
              try {
                const openAlexClient = new OpenAlexClient();
                const providerWork = (openAlexClient as any).parseOpenAlexWork 
                  ? (openAlexClient as any).parseOpenAlexWork(ow) 
                  : null;

                if (providerWork) {
                  await ingestWork(providerWork, "OPENALEX", ow.id.split("/").pop());
                }
              } catch (e) {
                console.error("Failed to lazy ingest author work:", e);
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(`Failed to lazy-ingest author ${id}:`, err);
    }
  }

  if (!author) {
    notFound();
  }

  // Calculate author stats using high-performance aggregates
  const totalPublications = await db.work.count({
    where: { authors: { some: { id: author.id } } },
  });

  const citationAggregate = await db.work.aggregate({
    where: { authors: { some: { id: author.id } } },
    _sum: { citationCount: true },
  });
  const totalCitations = citationAggregate._sum.citationCount || 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in flex-grow">
      {/* Back button */}
      <Link href="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-6 font-mono">
        &larr; Back to Discover
      </Link>

      {/* Author Header Profile */}
      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 md:p-8 shadow-xl mb-8 relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 -z-10 h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-950 text-indigo-400 border border-indigo-900/30 text-2xl font-bold shadow-md">
              {author.name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">{author.name}</h1>
              {author.orcid && (
                <a
                  href={`https://orcid.org/${author.orcid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-indigo-400 font-mono mt-1 hover:underline"
                >
                  <Shield className="h-3 w-3" />
                  ORCID: {author.orcid}
                </a>
              )}
            </div>
          </div>

          {/* Stats Summary Panel */}
          <div className="flex flex-wrap gap-4 border-t border-slate-900/60 md:border-t-0 pt-4 md:pt-0">
            <div className="rounded-xl border border-slate-900 bg-slate-900/30 px-4 py-2 text-center min-w-24">
              <span className="text-[9px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Publications</span>
              <p className="text-lg font-bold text-white mt-0.5">{totalPublications}</p>
            </div>
            <div className="rounded-xl border border-slate-900 bg-slate-900/30 px-4 py-2 text-center min-w-24">
              <span className="text-[9px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Citations</span>
              <p className="text-lg font-bold text-indigo-400 mt-0.5">{totalCitations}</p>
            </div>
          </div>
        </div>

        {/* Bio Panel */}
        {author.bio && (
          <div className="mt-6 border-t border-slate-900/80 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono mb-1">
              Scholarly Overview
            </h3>
            <p className="text-xs leading-relaxed text-slate-400 font-light italic">
              "{author.bio}"
            </p>
          </div>
        )}
      </div>

      {/* Bibliography Section */}
      <section className="space-y-6">
        <div className="border-b border-slate-900 pb-3">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            Bibliography & Publications
          </h3>
        </div>

        <AuthorBibliographyClient authorId={author.id} />
      </section>
    </div>
  );
}
