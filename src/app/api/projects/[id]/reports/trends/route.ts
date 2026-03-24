import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testRuns } from "@/db/schema";
import { eq, and, isNull, gte } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const days = Number(searchParams.get("days") ?? "30");
  const projectId = Number(id);

  const since = new Date();
  since.setDate(since.getDate() - days);

  const runs = await db
    .select()
    .from(testRuns)
    .where(
      and(
        eq(testRuns.projectId, projectId),
        isNull(testRuns.deletedAt),
        gte(testRuns.createdAt, since),
      ),
    )
    .orderBy(testRuns.createdAt);

  // Group by date for trend chart
  const dailyData: Record<
    string,
    {
      date: string;
      passed: number;
      failed: number;
      blocked: number;
      total: number;
    }
  > = {};

  for (const run of runs) {
    const date = new Date(run.createdAt).toISOString().split("T")[0];
    if (!dailyData[date]) {
      dailyData[date] = { date, passed: 0, failed: 0, blocked: 0, total: 0 };
    }
    dailyData[date].passed += run.passedCount;
    dailyData[date].failed += run.failedCount;
    dailyData[date].blocked += run.blockedCount;
    dailyData[date].total +=
      run.passedCount +
      run.failedCount +
      run.blockedCount +
      run.skippedCount +
      run.untestedCount;
  }

  const trends = Object.values(dailyData).map((d) => ({
    ...d,
    passRate: d.total > 0 ? Math.round((d.passed / d.total) * 100) : 0,
  }));

  return NextResponse.json({
    trends,
    runs: runs.map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      passedCount: r.passedCount,
      failedCount: r.failedCount,
      blockedCount: r.blockedCount,
      skippedCount: r.skippedCount,
      untestedCount: r.untestedCount,
      createdAt: r.createdAt,
    })),
  });
}
