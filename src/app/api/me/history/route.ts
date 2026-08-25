import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") || "";
  
  const limitParam = searchParams.get("limit");
  let limit = limitParam ? parseInt(limitParam, 10) : 20;
  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 50) limit = 50;

  try {
    const user = await db.user.findFirst({
      where: { email: "demo@example.com" },
    });
    if (!user) return NextResponse.json({ items: [], nextCursor: null, hasMore: false });

    const whereClause: any = { userId: user.id };

    if (cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(cursor, "base64").toString("utf-8"));
        const lastId = decoded.localLastId;
        const lastUpdatedAt = new Date(decoded.localLastUpdatedAt);

        whereClause.AND = [
          {
            OR: [
              { updatedAt: { lt: lastUpdatedAt } },
              {
                AND: [
                  { updatedAt: lastUpdatedAt },
                  { id: { gt: lastId } },
                ],
              },
            ],
          },
        ];
      } catch (err) {
        return NextResponse.json({ error: "Malformed cursor" }, { status: 400 });
      }
    }

    const history = await db.readingHistory.findMany({
      where: whereClause,
      include: {
        work: {
          include: {
            authors: true,
            topics: true,
          },
        },
      },
      orderBy: [
        { updatedAt: "desc" },
        { id: "asc" },
      ],
      take: limit + 1,
    });

    const hasMore = history.length > limit;
    const slicedHistory = history.slice(0, limit);

    let nextCursor = null;
    if (hasMore && slicedHistory.length > 0) {
      const lastItem = slicedHistory[slicedHistory.length - 1];
      const nextCursorObj = {
        localLastId: lastItem.id,
        localLastUpdatedAt: lastItem.updatedAt.toISOString(),
      };
      nextCursor = Buffer.from(JSON.stringify(nextCursorObj)).toString("base64");
    }

    return NextResponse.json({
      items: slicedHistory,
      nextCursor,
      hasMore,
    });
  } catch (error: any) {
    console.error("Fetch reading history failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch reading history", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { workId, progress } = body;

    if (!workId) {
      return NextResponse.json({ error: "Missing workId" }, { status: 400 });
    }

    const user = await db.user.findFirst({
      where: { email: "demo@example.com" },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let historyEntry = await db.readingHistory.findFirst({
      where: {
        userId: user.id,
        workId,
      },
    });

    if (historyEntry) {
      historyEntry = await db.readingHistory.update({
        where: { id: historyEntry.id },
        data: {
          progress: progress ?? 0,
          finishedAt: progress === 100 ? new Date() : null,
        },
      });
    } else {
      historyEntry = await db.readingHistory.create({
        data: {
          userId: user.id,
          workId,
          progress: progress ?? 0,
          finishedAt: progress === 100 ? new Date() : null,
        },
      });
    }

    return NextResponse.json(historyEntry);
  } catch (error: any) {
    console.error("Update reading history failed:", error);
    return NextResponse.json(
      { error: "Failed to update reading history", details: error.message },
      { status: 500 }
    );
  }
}
