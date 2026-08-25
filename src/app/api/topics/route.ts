import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const topics = await db.topic.findMany({
      include: {
        _count: {
          select: { works: true },
        },
      },
      orderBy: {
        works: {
          _count: "desc",
        },
      },
      take: 50, // Limit to top 50 topics for overview
    });

    return NextResponse.json(
      topics.map((t) => ({
        id: t.id,
        name: t.name,
        count: t._count.works,
      }))
    );
  } catch (error: any) {
    console.error("Fetch topics failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch topics", details: error.message },
      { status: 500 }
    );
  }
}
