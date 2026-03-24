import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testCases, testRuns, folders } from "@/db/schema";
import { eq, and, isNull, count } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const projectId = Number(id);

  const [caseCount] = await db
    .select({ count: count() })
    .from(testCases)
    .where(
      and(eq(testCases.projectId, projectId), isNull(testCases.deletedAt)),
    );

  const [folderCount] = await db
    .select({ count: count() })
    .from(folders)
    .where(and(eq(folders.projectId, projectId), isNull(folders.deletedAt)));

  const allRuns = await db
    .select()
    .from(testRuns)
    .where(and(eq(testRuns.projectId, projectId), isNull(testRuns.deletedAt)));

  const totalRuns = allRuns.length;
  const completedRuns = allRuns.filter((r) => r.status === "completed").length;
  const activeRuns = allRuns.filter((r) => r.status === "in_progress").length;

  // Aggregate pass/fail from all runs
  let totalPassed = 0;
  let totalFailed = 0;
  let totalBlocked = 0;
  let totalSkipped = 0;
  let totalUntested = 0;

  for (const run of allRuns) {
    totalPassed += run.passedCount;
    totalFailed += run.failedCount;
    totalBlocked += run.blockedCount;
    totalSkipped += run.skippedCount;
    totalUntested += run.untestedCount;
  }

  const totalResults =
    totalPassed + totalFailed + totalBlocked + totalSkipped + totalUntested;
  const passRate =
    totalResults > 0
      ? Math.round((totalPassed / (totalResults - totalUntested)) * 100) || 0
      : 0;

  // Recent runs (last 5)
  const recentRuns = allRuns
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5);

  return NextResponse.json({
    totalCases: caseCount.count,
    totalFolders: folderCount.count,
    totalRuns,
    completedRuns,
    activeRuns,
    passRate,
    totalPassed,
    totalFailed,
    totalBlocked,
    totalSkipped,
    totalUntested,
    recentRuns,
  });
}
