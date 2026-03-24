import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testRuns } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string; runId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { runId } = await params;
  const [run] = await db
    .select()
    .from(testRuns)
    .where(eq(testRuns.id, Number(runId)));

  if (!run) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(run);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { runId } = await params;
  const body = await request.json();

  const [updated] = await db
    .update(testRuns)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(testRuns.id, Number(runId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { runId } = await params;

  const [deleted] = await db
    .update(testRuns)
    .set({ deletedAt: new Date() })
    .where(eq(testRuns.id, Number(runId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
