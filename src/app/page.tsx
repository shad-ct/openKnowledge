import { db } from "@/lib/db";
import WorkCard from "@/components/WorkCard";
import SurpriseMe from "@/components/SurpriseMe";
import HomeSearchManager from "@/components/HomeSearchManager";
import Link from "next/link";
import { Quote, Sparkles, BookOpen, Layers, Users, Globe, ExternalLink } from "lucide-react";

export const revalidate = 0; // Disable cache so library updates reflect instantly on back navigations

export default async function Home() {
  // 1. Fetch statistics
  const totalWorks = await db.work.count();
  const openAccessWorks = await db.work.count({ where: { openAccess: true } });
  const totalAuthors = await db.author.count();
  const totalTopics = await db.topic.count();

  const oaRatio = totalWorks > 0 ? ((openAccessWorks / totalWorks) * 100).toFixed(0) : "0";

  // 2. Fetch curated lists
  const classics = await db.work.findMany({
    where: {
      OR: [
        { citationCount: { gte: 30000 } },
        { publicationDate: { lt: new Date("1990-01-01") } },
      ],
    },
    include: { authors: true },
    orderBy: { citationCount: "desc" },
    take: 6,
  });

  const books = await db.work.findMany({
    where: {
      type: { in: ["BOOK", "LITERATURE"] },
    },
    include: { authors: true },
    orderBy: { citationCount: "desc" },
    take: 6,
  });

  const papers = await db.work.findMany({
    where: {
      type: { in: ["PAPER", "ARTICLE", "PREPRINT"] },
    },
    include: { authors: true },
    orderBy: { publicationDate: "desc" },
    take: 6,
  });

  // 3. Fetch community reviews
  const reviews = await db.review.findMany({
    include: {
      user: true,
      work: {
        include: { authors: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  return (
    <HomeSearchManager>
      {/* 1. Surprise Me / Discovery Container */}
      <section className="flex flex-col items-center justify-center text-center py-6 px-4 bg-slate-900/30 rounded-2xl border border-slate-900">
        <h3 className="text-sm font-semibold tracking-wide uppercase text-indigo-400 font-mono mb-2">
          Feeling Curious?
        </h3>
        <p className="text-xs text-slate-400 max-w-md mb-4 font-light">
          Let the discovery engine choose a work for you. Pick a category filter and jump straight into a new topic.
        </p>
        <SurpriseMe />
      </section>

      {/* 2. Stats Panel Ribbon */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4 bg-slate-950 p-6 rounded-2xl border border-slate-900 shadow-lg shadow-black/50">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-900/30">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Total Catalog</p>
            <p className="text-base font-bold text-white">{totalWorks} works</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-900/30">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Open Access</p>
            <p className="text-base font-bold text-white">{oaRatio}% ratio</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-950 text-violet-400 border border-violet-900/30">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Researchers</p>
            <p className="text-base font-bold text-white">{totalAuthors} profiles</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-950 text-amber-400 border border-amber-900/30">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Subject Fields</p>
            <p className="text-base font-bold text-white">{totalTopics} topics</p>
          </div>
        </div>
      </section>

      {/* Curated Grids */}
      {/* Tab: Classics */}
      <section className="animate-fade-in">
        <div className="flex items-center justify-between border-b border-slate-900 pb-4 mb-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Historical Classics
          </h3>
          <span className="text-[10px] font-mono text-slate-500">Seminal works of science</span>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {classics.map((work) => (
            <WorkCard key={work.id} work={work} />
          ))}
        </div>
      </section>

      {/* Tab: Books */}
      <section className="animate-fade-in">
        <div className="flex items-center justify-between border-b border-slate-900 pb-4 mb-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Literature & Classic Volumes
          </h3>
          <span className="text-[10px] font-mono text-slate-500">Public domain & full books</span>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((work) => (
            <WorkCard key={work.id} work={work} />
          ))}
        </div>
      </section>

      {/* Tab: Papers */}
      <section className="animate-fade-in">
        <div className="flex items-center justify-between border-b border-slate-900 pb-4 mb-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Modern Scientific Papers
          </h3>
          <span className="text-[10px] font-mono text-slate-500">Recent peer-reviewed additions</span>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((work) => (
            <WorkCard key={work.id} work={work} />
          ))}
        </div>
      </section>

      {/* 3. Bottom Split Layout: Reviews and Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
        {/* Reviews Feed */}
        <section className="lg:col-span-2 space-y-6">
          <h3 className="text-base font-bold text-white border-b border-slate-900 pb-3 flex items-center gap-2">
            <Quote className="h-4.5 w-4.5 text-indigo-400" />
            Reader Reviews
          </h3>
          {reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-900 bg-slate-950/40 p-5 hover:bg-slate-900/20 transition-all">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-indigo-400">@{rev.user.username}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <Link href={`/works/${rev.work.id}`} className="mt-1 block text-sm font-semibold text-slate-200 hover:text-indigo-400 transition-colors">
                    {rev.work.title}
                  </Link>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400 italic">
                    "{rev.content}"
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic py-4">No reviews have been written yet. Be the first!</p>
          )}
        </section>

        {/* Resources side menu */}
        <section className="space-y-6">
          <h3 className="text-base font-bold text-white border-b border-slate-900 pb-3 flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-violet-400" />
            Quick Discovery
          </h3>
          <div className="rounded-xl border border-slate-900 bg-slate-950 p-4 space-y-3 shadow-inner">
            <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-900/60">
              <h4 className="text-xs font-semibold text-white flex items-center justify-between">
                Browse Public Domain
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Project Gutenberg has over 70,000 free eBooks. Search titles on our platform to find read online links.
              </p>
            </div>

            <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-900/60">
              <h4 className="text-xs font-semibold text-white flex items-center justify-between">
                Scholarly API Access
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                OpenAlex indexes over 250M works. Run any academic keyword search above to sync new entries into our local catalog.
              </p>
            </div>
          </div>
        </section>
      </div>
    </HomeSearchManager>
  );
}
