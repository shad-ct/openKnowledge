import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workId } = await params;

  try {
    const body = await request.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: "Review content cannot be empty" }, { status: 400 });
    }

    const user = await db.user.findFirst({
      where: { email: "demo@example.com" },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Upsert review
    const review = await db.review.upsert({
      where: {
        userId_workId: {
          userId: user.id,
          workId,
        },
      },
      update: {
        content: content.trim(),
      },
      create: {
        userId: user.id,
        workId,
        content: content.trim(),
      },
    });

    return NextResponse.json(review);
  } catch (error: any) {
    console.error("Save review failed:", error);
    return NextResponse.json(
      { error: "Failed to save review", details: error.message },
      { status: 500 }
    );
  }
}
