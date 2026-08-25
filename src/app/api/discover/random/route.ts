import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { OpenAlexClient } from "@/lib/providers/openalex";
import { ingestWork } from "@/lib/ingestion";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "Anything";

  try {
    // Build filter based on mode
    const filter: any = {};

    if (mode === "Physics") {
      filter.categories = { some: { name: "Physics" } };
    } else if (mode === "Computer Science") {
      filter.categories = { some: { name: "Computer Science" } };
    } else if (mode === "Philosophy") {
      filter.categories = { some: { name: "Philosophy" } };
    } else if (mode === "Books") {
      filter.type = { in: ["BOOK", "LITERATURE"] };
    } else if (mode === "Papers") {
      filter.type = { in: ["PAPER", "ARTICLE", "PREPRINT", "CONFERENCE_PAPER"] };
    } else if (mode === "Classics") {
      // Seminal high-citation works or older works
      filter.OR = [
        { citationCount: { gte: 10000 } },
        { publicationDate: { lt: new Date("1990-01-01") } },
      ];
    } else if (mode === "Hidden Gems") {
      // Obscure works with moderate citations
      filter.citationCount = { lte: 2000 };
      filter.publicationDate = { gte: new Date("2000-01-01") };
    }

    // Get all matching work IDs from DB
    const works = await db.work.findMany({
      where: filter,
      select: { id: true },
    });

    if (works.length === 0) {
      // Fallback: If nothing is in local DB for this mode, query OpenAlex for a random trending work!
      const openAlex = new OpenAlexClient();
      let queryKeyword = "quantum";
      if (mode === "Computer Science") queryKeyword = "artificial intelligence";
      else if (mode === "Philosophy") queryKeyword = "epistemology";
      else if (mode === "Books") queryKeyword = "novel";
      else if (mode === "Classics") queryKeyword = "mechanics";
      else if (mode === "Hidden Gems") queryKeyword = "anomaly";

      const liveResults = await openAlex.search(queryKeyword, { perPage: 10 });
      if (liveResults.length > 0) {
        // Choose a random one from the live results
        const randomLive = liveResults[Math.floor(Math.random() * liveResults.length)];
        const id = randomLive.doi || randomLive.rawMetadata.id || randomLive.title;
        const saved = await ingestWork(randomLive, "OPENALEX", id);
        
        // Return details
        const fullWork = await db.work.findUnique({
          where: { id: saved.id },
          include: { authors: true, topics: true, categories: true, accessLocations: true },
        });
        return NextResponse.json(fullWork);
      }

      // Final fallback to any work in DB
      const anyWork = await db.work.findFirst({
        include: { authors: true, topics: true, categories: true, accessLocations: true },
      });
      return NextResponse.json(anyWork);
    }

    // Select random ID
    const randomIndex = Math.floor(Math.random() * works.length);
    const selectedId = works[randomIndex].id;

    // Fetch full work detail
    const selectedWork = await db.work.findUnique({
      where: { id: selectedId },
      include: {
        authors: true,
        topics: true,
        categories: true,
        accessLocations: true,
      },
    });

    return NextResponse.json(selectedWork);
  } catch (error: any) {
    console.error("Surprise Me API failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch surprise work", details: error.message },
      { status: 500 }
    );
  }
}
