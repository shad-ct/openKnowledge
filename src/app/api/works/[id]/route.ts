import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";
import { ingestWork } from "@/lib/ingestion";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // 1. Try to find the work locally by ID, DOI, or ISBN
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

    // 2. If not found locally, try fetching it from OpenAlex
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
        console.error(`Failed to fetch work ${id} from OpenAlex:`, err);
      }
    }

    if (!work) {
      return NextResponse.json({ error: "Work not found" }, { status: 404 });
    }

    return NextResponse.json(work);
  } catch (error: any) {
    console.error(`Get work ${id} failed:`, error);
    return NextResponse.json(
      { error: "Failed to retrieve work", details: error.message },
      { status: 500 }
    );
  }
}
