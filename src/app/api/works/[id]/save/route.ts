import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workId } = await params;

  try {
    const body = await request.json().catch(() => ({}));
    const { status, action } = body; // action can be "unsave" or "save"

    const user = await db.user.findFirst({
      where: { email: "demo@example.com" },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if work exists
    const work = await db.work.findUnique({
      where: { id: workId },
    });

    if (!work) {
      return NextResponse.json({ error: "Work not found" }, { status: 404 });
    }

    // Check if already in library
    const existing = await db.libraryEntry.findUnique({
      where: {
        userId_workId: {
          userId: user.id,
          workId,
        },
      },
    });

    if (action === "unsave" || (existing && !status && !action)) {
      // Toggle off / unsave
      await db.libraryEntry.delete({
        where: {
          userId_workId: {
            userId: user.id,
            workId,
          },
        },
      });
      return NextResponse.json({ saved: false });
    } else {
      // Save or update status
      const entry = await db.libraryEntry.upsert({
        where: {
          userId_workId: {
            userId: user.id,
            workId,
          },
        },
        update: {
          status: status || "WANT_TO_READ",
        },
        create: {
          userId: user.id,
          workId,
          status: status || "WANT_TO_READ",
        },
      });
      return NextResponse.json({ saved: true, entry });
    }
  } catch (error: any) {
    console.error("Save work toggle failed:", error);
    return NextResponse.json(
      { error: "Failed to save work", details: error.message },
      { status: 500 }
    );
  }
}
