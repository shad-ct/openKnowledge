import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const categories = await db.category.findMany({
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
    });

    return NextResponse.json(
      categories.map((c) => ({
        id: c.id,
        name: c.name,
        count: c._count.works,
      }))
    );
  } catch (error: any) {
    console.error("Fetch categories failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories", details: error.message },
      { status: 500 }
    );
  }
}
