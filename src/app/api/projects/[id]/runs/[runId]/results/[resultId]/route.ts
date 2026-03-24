import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testResults, testRunCases, testRuns } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = {
  params: Promise<{ id: string; runId: string; resultId: string }>;
};

export async function PATCH(request: NextRequest, { params }: Params) {
  const { runId, resultId } = await params;
  const body = await request.json();

  const updateData: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (body.status) updateData.status = body.status;
  if (body.comment !== undefined) updateData.comment = body.comment;
  if (body.durationMs !== undefined) updateData.durationMs = body.durationMs;
  if (body.stepResults !== undefined) updateData.stepResults = body.stepResults;
  if (body.defectRef !== undefined) updateData.defectRef = body.defectRef;
  if (body.status && body.status !== "untested") {
    updateData.testedAt = new Date();
  }

  const [updated] = await db
    .update(testResults)
    .set(updateData)
    .where(eq(testResults.id, Number(resultId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Recalculate run counts
  const runCases = await db
    .select()
    .from(testRunCases)
    .where(eq(testRunCases.runId, Number(runId)));

  const allResults = await Promise.all(
    runCases.map(async (rc) => {
      const [r] = await db
        .select()
        .from(testResults)
        .where(eq(testResults.runCaseId, rc.id));
      return r;
    }),
  );

  const counts = {
    passedCount: 0,
    failedCount: 0,
    blockedCount: 0,
    skippedCount: 0,
    untestedCount: 0,
  };

  for (const r of allResults) {
    if (!r) continue;
    switch (r.status) {
      case "passed":
        counts.passedCount++;
        break;
      case "failed":
        counts.failedCount++;
        break;
      case "blocked":
        counts.blockedCount++;
        break;
      case "skipped":
        counts.skippedCount++;
        break;
      default:
        counts.untestedCount++;
        break;
    }
  }

  // Auto-update run status
  const total = allResults.length;
  const tested = total - counts.untestedCount;
  let runStatus = "pending";
  if (tested > 0 && tested < total) runStatus = "in_progress";
  if (tested === total && total > 0) runStatus = "completed";

  await db
    .update(testRuns)
    .set({
      ...counts,
      status: runStatus,
      updatedAt: new Date(),
      completedAt: runStatus === "completed" ? new Date() : null,
    })
    .where(eq(testRuns.id, Number(runId)));

  return NextResponse.json(updated);
}
