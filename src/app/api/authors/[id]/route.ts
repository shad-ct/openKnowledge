import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Try to find author locally
    let author = await db.author.findFirst({
      where: {
        OR: [
          { id },
          { openAlexId: id },
        ],
      },
      include: {
        works: {
          include: {
            authors: true,
            topics: true,
            categories: true,
          },
          orderBy: { citationCount: "desc" },
        },
      },
    });

    // If not found locally, fetch from OpenAlex
    if (!author) {
      const openAlex = new OpenAlexClient();
      const liveAuthor = await openAlex.getAuthor(id);

      if (liveAuthor) {
        author = await db.author.create({
          data: {
            name: liveAuthor.name,
            orcid: liveAuthor.orcid,
            openAlexId: liveAuthor.openAlexId || id,
            bio: liveAuthor.bio,
          },
          include: {
            works: {
              include: {
                authors: true,
                topics: true,
                categories: true,
              },
            },
          },
        });
      }
    }

    if (!author) {
      return NextResponse.json({ error: "Author not found" }, { status: 404 });
    }

    return NextResponse.json(author);
  } catch (error: any) {
    console.error(`Get author ${id} failed:`, error);
    return NextResponse.json(
      { error: "Failed to retrieve author", details: error.message },
      { status: 500 }
    );
  }
}
