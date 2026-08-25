import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";
import { ingestWork } from "@/lib/ingestion";
import WorkDetailClient from "@/components/WorkDetailClient";
import { notFound } from "next/navigation";

export const revalidate = 0; // Fresh details each time

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function WorkPage({ params }: PageProps) {
  const { id } = await params;

  // 1. Try to find the work locally by ID, DOI, ISBN, or arXiv ID
  let work = await db.work.findFirst({
    where: {
      OR: [
        { id },
        { doi: id },
        { isbn: id },
        { arxivId: id },
      ],
    },
    include: {
      authors: true,
      topics: true,
      categories: true,
      accessLocations: true,
      sourceRecords: true,
      reviews: {
        include: {
          user: {
            select: { username: true, name: true, avatarUrl: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      ratings: true,
      references: {
        select: { id: true, title: true, type: true, publicationDate: true, citationCount: true },
        take: 10,
      },
      referencedBy: {
        select: { id: true, title: true, type: true, publicationDate: true, citationCount: true },
        take: 10,
      },
    },
  });

  // 2. Fallback: Query OpenAlex to find the work live, ingest & save it, and then render it
  if (!work) {
    const openAlex = new OpenAlexClient();
    try {
      const liveWork = await openAlex.getWork(id);
      if (liveWork) {
        const cleanId = id.includes("https://") ? id.substring(id.lastIndexOf("/") + 1) : id;
        const saved = await ingestWork(liveWork, "OPENALEX", cleanId);

        // Re-fetch with relations
        work = await db.work.findUnique({
          where: { id: saved.id },
          include: {
            authors: true,
            topics: true,
            categories: true,
            accessLocations: true,
            sourceRecords: true,
            reviews: {
              include: {
                user: { select: { username: true, name: true, avatarUrl: true } },
              },
              orderBy: { createdAt: "desc" },
            },
            ratings: true,
            references: {
              select: { id: true, title: true, type: true, publicationDate: true, citationCount: true },
              take: 10,
            },
            referencedBy: {
              select: { id: true, title: true, type: true, publicationDate: true, citationCount: true },
              take: 10,
            },
          },
        });
      }
    } catch (err) {
      console.error(`Failed to lazy-ingest work ${id}:`, err);
    }
  }

  if (!work) {
    notFound();
  }

  return <WorkDetailClient initialWork={work} />;
}
