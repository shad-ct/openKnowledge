import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workId } = await params;

  try {
    const body = await request.json();
    const { value } = body; // 1-5 integer

    if (value === undefined || value < 1 || value > 5) {
      return NextResponse.json({ error: "Invalid rating value (must be 1-5)" }, { status: 400 });
    }

    const user = await db.user.findFirst({
      where: { email: "demo@example.com" },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Upsert rating
    const rating = await db.rating.upsert({
      where: {
        userId_workId: {
          userId: user.id,
          workId,
        },
      },
      update: {
        value,
      },
      create: {
        userId: user.id,
        workId,
        value,
      },
    });

    return NextResponse.json(rating);
  } catch (error: any) {
    console.error("Save rating failed:", error);
    return NextResponse.json(
      { error: "Failed to save rating", details: error.message },
      { status: 500 }
    );
  }
}
