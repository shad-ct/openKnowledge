import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import CategoryWorksClient from "@/components/CategoryWorksClient";

export const revalidate = 0;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CategoryPage({ params }: PageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const normalizedName = decodedId.replace(/-/g, " ");

  const category = await db.category.findFirst({
    where: {
      OR: [
        { id },
        { name: { equals: decodedId } },
        { name: { equals: normalizedName } },
      ],
    },
  });

  if (!category) {
    notFound();
  }

  // Count works under this category
  const worksCount = await db.work.count({
    where: { categories: { some: { id: category.id } } },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in flex-grow">
      {/* Back link */}
      <Link href="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-6 font-mono">
        &larr; Back to Discover
      </Link>

      {/* Category Header Card */}
      <div className="rounded-2xl border border-slate-900 bg-slate-950 p-6 md:p-8 shadow-xl mb-8 relative overflow-hidden">
        {/* Decorative backdrop glow */}
        <div className="absolute top-0 right-0 -z-10 h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-900/30 shadow-md">
              <span className="text-xl font-bold font-mono">C</span>
            </div>
            <div>
              <p className="text-[10px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Broad Subject Category</p>
              <h1 className="text-2xl font-extrabold text-white mt-0.5">{category.name}</h1>
            </div>
          </div>

          <div className="rounded-xl border border-slate-900 bg-slate-900/30 px-4 py-2 text-center min-w-24 self-start sm:self-auto">
            <span className="text-[9px] uppercase font-semibold text-slate-500 font-mono tracking-wider">Total Catalog</span>
            <p className="text-lg font-bold text-indigo-400 mt-0.5">{worksCount} works</p>
          </div>
        </div>
      </div>

      {/* Bibliography Feed */}
      <section className="space-y-6">
        <div className="border-b border-slate-900 pb-3 mb-6">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 text-indigo-400" />
            All Works under {category.name}
          </h3>
        </div>

        <CategoryWorksClient categoryId={category.id} />
      </section>
    </div>
  );
}
