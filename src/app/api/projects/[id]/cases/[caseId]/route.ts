import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testCases } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string; caseId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const [testCase] = await db
    .select()
    .from(testCases)
    .where(eq(testCases.id, Number(caseId)));

  if (!testCase) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(testCase);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { caseId } = await params;
  const body = await request.json();

  const [updated] = await db
    .update(testCases)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(testCases.id, Number(caseId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { caseId } = await params;

  const [deleted] = await db
    .update(testCases)
    .set({ deletedAt: new Date() })
    .where(eq(testCases.id, Number(caseId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
