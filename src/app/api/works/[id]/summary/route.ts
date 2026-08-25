import { NextResponse } from "next/server";
import { SummaryService } from "@/lib/summaryService";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const summary = await SummaryService.getSummary(id);
    return NextResponse.json(summary);
  } catch (error: any) {
    console.error(`AI summary generation failed for work ${id}:`, error);
    return NextResponse.json(
      { error: "Summary generation failed", details: error.message },
      { status: 500 }
    );
  }
}
