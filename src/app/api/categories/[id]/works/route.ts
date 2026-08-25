import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") || "";
  
  const limitParam = searchParams.get("limit");
  let limit = limitParam ? parseInt(limitParam, 10) : 20;
  if (isNaN(limit) || limit < 1) limit = 20;
  if (limit > 50) limit = 50;

  try {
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
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const whereClause: any = {
      categories: { some: { id: category.id } },
    };

    if (cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(cursor, "base64").toString("utf-8"));
        const lastId = decoded.localLastId;
        const lastCitation = decoded.localLastCitation ?? 0;

        whereClause.AND = [
          {
            OR: [
              { citationCount: { lt: lastCitation } },
              {
                AND: [
                  { citationCount: lastCitation },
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

    const works = await db.work.findMany({
      where: whereClause,
      include: {
        authors: true,
        topics: true,
        categories: true,
        accessLocations: true,
      },
      orderBy: [
        { citationCount: "desc" },
        { id: "asc" },
      ],
      take: limit + 1,
    });

    const hasMore = works.length > limit;
    const slicedWorks = works.slice(0, limit);

    let nextCursor = null;
    if (hasMore && slicedWorks.length > 0) {
      const lastItem = slicedWorks[slicedWorks.length - 1];
      const nextCursorObj = {
        localLastId: lastItem.id,
        localLastCitation: lastItem.citationCount || 0,
      };
      nextCursor = Buffer.from(JSON.stringify(nextCursorObj)).toString("base64");
    }

    return NextResponse.json({
      items: slicedWorks,
      nextCursor,
      hasMore,
    });
  } catch (error: any) {
    console.error(`Fetch works for category ${id} failed:`, error);
    return NextResponse.json(
      { error: "Failed to fetch category works", details: error.message },
      { status: 500 }
    );
  }
}
