import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";
import { ingestWork } from "@/lib/ingestion";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";
  const type = searchParams.get("type") || ""; // Optional filter: "BOOK" | "PAPER" etc.
  const category = searchParams.get("category") || ""; // Optional filter: "Physics" etc.
  const cursor = searchParams.get("cursor") || "";

  // Parse limit
  const limitParam = searchParams.get("limit");
  let limit = limitParam ? parseInt(limitParam, 10) : 20;
  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 50) limit = 50;

  if (!query.trim()) {
    return NextResponse.json({ works: [], authors: [], topics: [], nextCursor: null, hasMore: false });
  }

  // Parse cursor
  let decodedCursor: {
    localLastId?: string;
    localLastCitation?: number;
    openAlexPage?: number;
  } | null = null;

  if (cursor) {
    try {
      decodedCursor = JSON.parse(Buffer.from(cursor, "base64").toString("utf-8"));
    } catch (err) {
      return NextResponse.json({ error: "Malformed cursor" }, { status: 400 });
    }
  }

  try {
    // 1. Build local search conditions
    const whereClause: any = {
      OR: [
        { title: { contains: query } },
        { abstract: { contains: query } },
        { description: { contains: query } },
      ],
    };

    if (type) {
      if (type === "BOOK") {
        whereClause.type = { in: ["BOOK", "LITERATURE"] };
      } else if (type === "PAPER") {
        whereClause.type = { notIn: ["BOOK", "LITERATURE"] };
      } else {
        whereClause.type = type;
      }
    }
    if (category) {
      whereClause.categories = { some: { name: category } };
    }

    // Apply cursor keyset condition for local pagination (ordering: citationCount DESC, id ASC)
    if (decodedCursor && decodedCursor.localLastId) {
      const lastId = decodedCursor.localLastId;
      const lastCitation = decodedCursor.localLastCitation ?? 0;

      whereClause.AND = [
        {
          OR: [
            { citationCount: { lt: lastCitation } },
            {
              AND: [
                { citationCount: lastCitation },
                { id: { gt: lastId } }
              ]
            }
          ]
        }
      ];
    }

    const localWorks = await db.work.findMany({
      where: whereClause,
      include: {
        authors: true,
        topics: true,
        categories: true,
        accessLocations: true,
      },
      orderBy: [
        { citationCount: "desc" },
        { id: "asc" }
      ],
      take: limit + 5, // fetch slightly more to help with deduplication overlaps
    });

    // 2. Fetch live data from OpenAlex
    const openAlexPage = decodedCursor?.openAlexPage || 1;
    const openAlex = new OpenAlexClient();
    let liveWorks: any[] = [];
    
    try {
      liveWorks = await openAlex.search(query, { perPage: limit, page: openAlexPage });
    } catch (e) {
      console.error("OpenAlex search failure during paginated fetch:", e);
    }

    // Ingest live works in the background (caching them)
    const ingestedWorks = [];
    for (const lw of liveWorks) {
      try {
        const id = lw.doi || lw.rawMetadata.id || lw.title;
        const saved = await ingestWork(lw, "OPENALEX", id);
        ingestedWorks.push(saved);
      } catch (err) {
        console.error("Failed to ingest live work:", lw.title, err);
      }
    }

    // Merge works (deduplicating by ID)
    const allWorksMap = new Map<string, any>();
    
    // First place all local works, then ingested works (which enriches details)
    localWorks.forEach((w) => allWorksMap.set(w.id, w));
    ingestedWorks.forEach((w) => allWorksMap.set(w.id, w));

    // Sort works by citationCount descending, with ID tie-breaker ascending
    const mergedWorks = Array.from(allWorksMap.values()).sort((a, b) => {
      const citA = a.citationCount || 0;
      const citB = b.citationCount || 0;
      if (citA !== citB) {
        return citB - citA;
      }
      return a.id.localeCompare(b.id);
    });

    // Slice to limit
    const slicedWorks = mergedWorks.slice(0, limit);

    // Determine hasMore
    // We have more if our merged list is larger than the limit, OR if OpenAlex returned a full page of works
    const hasMore = mergedWorks.length > limit || liveWorks.length >= limit;

    // Generate next cursor
    let nextCursor = null;
    if (hasMore && slicedWorks.length > 0) {
      const lastItem = slicedWorks[slicedWorks.length - 1];
      const nextCursorObj = {
        localLastId: lastItem.id,
        localLastCitation: lastItem.citationCount || 0,
        openAlexPage: openAlexPage + 1
      };
      nextCursor = Buffer.from(JSON.stringify(nextCursorObj)).toString("base64");
    }

    // Search local authors and topics (only return on the first page to avoid spamming search autocomplete clients)
    let authors: any[] = [];
    let topics: any[] = [];
    if (!cursor) {
      authors = await db.author.findMany({
        where: { name: { contains: query } },
        take: 10,
      });

      topics = await db.topic.findMany({
        where: { name: { contains: query } },
        take: 10,
      });

      // If no local authors were found, search authors on OpenAlex
      if (authors.length === 0) {
        try {
          const liveAuthors = await openAlex.searchAuthors(query, { perPage: 5 });
          for (const la of liveAuthors) {
            if (la.openAlexId) {
              const saved = await db.author.upsert({
                where: { openAlexId: la.openAlexId },
                update: {},
                create: {
                  name: la.name,
                  openAlexId: la.openAlexId,
                  orcid: la.orcid,
                  bio: la.bio,
                },
              });
              authors.push(saved);
            }
          }
        } catch (e) {
          console.error("Failed to fetch live authors:", e);
        }
      }
    }

    return NextResponse.json({
      works: slicedWorks,
      authors: authors.slice(0, 10),
      topics,
      nextCursor,
      hasMore,
    });
  } catch (error: any) {
    console.error("Search API failed:", error);
    return NextResponse.json(
      { error: "Search failed", details: error.message },
      { status: 500 }
    );
  }
}
