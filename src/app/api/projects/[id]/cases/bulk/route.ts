import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testCases } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const { action, caseIds, folderId } = await request.json();

  if (!action || !caseIds?.length) {
    return NextResponse.json(
      { error: "action과 caseIds는 필수입니다" },
      { status: 400 },
    );
  }

  switch (action) {
    case "move": {
      await db
        .update(testCases)
        .set({ folderId: folderId ?? null, updatedAt: new Date() })
        .where(inArray(testCases.id, caseIds));
      return NextResponse.json({ success: true, count: caseIds.length });
    }

    case "delete": {
      await db
        .update(testCases)
        .set({ deletedAt: new Date() })
        .where(inArray(testCases.id, caseIds));
      return NextResponse.json({ success: true, count: caseIds.length });
    }

    case "copy": {
      const originals = await db
        .select()
        .from(testCases)
        .where(inArray(testCases.id, caseIds));

      const copies = originals.map((c) => ({
        projectId: Number(id),
        title: `${c.title} (복사본)`,
        folderId: folderId ?? c.folderId,
        precondition: c.precondition,
        steps: c.steps,
        priority: c.priority,
        caseType: c.caseType,
        status: c.status,
        tags: c.tags,
      }));

      const inserted = await db.insert(testCases).values(copies).returning();

      return NextResponse.json({
        success: true,
        count: inserted.length,
        cases: inserted,
      });
    }

    default:
      return NextResponse.json(
        { error: `지원하지 않는 액션: ${action}` },
        { status: 400 },
      );
  }
}
