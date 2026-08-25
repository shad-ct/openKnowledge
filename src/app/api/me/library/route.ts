import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") || "";
  const status = searchParams.get("status") || "ALL";

  const limitParam = searchParams.get("limit");
  let limit = limitParam ? parseInt(limitParam, 10) : 20;
  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 50) limit = 50;

  try {
    // Look up the default demo user
    let user = await db.user.findUnique({
      where: { email: "demo@example.com" },
    });

    if (!user) {
      user = await db.user.create({
        data: {
          email: "demo@example.com",
          username: "demouser",
          name: "Demo Reader",
          password: "password123",
        },
      });
    }

    const whereClause: any = { userId: user.id };
    if (status && status !== "ALL") {
      whereClause.status = status;
    }

    if (cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(cursor, "base64").toString("utf-8"));
        const lastId = decoded.localLastId;
        const lastAddedAt = new Date(decoded.localLastAddedAt);

        whereClause.AND = [
          {
            OR: [
              { addedAt: { lt: lastAddedAt } },
              {
                AND: [
                  { addedAt: lastAddedAt },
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

    const library = await db.libraryEntry.findMany({
      where: whereClause,
      include: {
        work: {
          include: {
            authors: true,
            topics: true,
            categories: true,
          },
        },
      },
      orderBy: [
        { addedAt: "desc" },
        { id: "asc" },
      ],
      take: limit + 1,
    });

    const hasMore = library.length > limit;
    const slicedLibrary = library.slice(0, limit);

    let nextCursor = null;
    if (hasMore && slicedLibrary.length > 0) {
      const lastItem = slicedLibrary[slicedLibrary.length - 1];
      const nextCursorObj = {
        localLastId: lastItem.id,
        localLastAddedAt: lastItem.addedAt.toISOString(),
      };
      nextCursor = Buffer.from(JSON.stringify(nextCursorObj)).toString("base64");
    }

    return NextResponse.json({
      items: slicedLibrary,
      nextCursor,
      hasMore,
    });
  } catch (error: any) {
    console.error("Fetch library failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch library", details: error.message },
      { status: 500 }
    );
  }
}
