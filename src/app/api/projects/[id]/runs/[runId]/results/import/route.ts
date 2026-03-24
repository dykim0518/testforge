import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testResults, testRunCases, testRuns } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string; runId: string }> };

const VALID_STATUSES = ["passed", "failed", "blocked", "skipped", "untested"];

export async function POST(request: NextRequest, { params }: Params) {
  const { runId } = await params;
  const body = await request.json();
  const { results } = body;

  if (!Array.isArray(results) || results.length === 0) {
    return NextResponse.json(
      { error: "results 배열은 필수입니다" },
      { status: 400 },
    );
  }

  // Load all run cases with their results
  const runCases = await db
    .select()
    .from(testRunCases)
    .where(eq(testRunCases.runId, Number(runId)));

  const allTestResults = await Promise.all(
    runCases.map(async (rc) => {
      const [r] = await db
        .select()
        .from(testResults)
        .where(eq(testResults.runCaseId, rc.id));
      return { runCase: rc, result: r ?? null };
    }),
  );

  const errors: string[] = [];
  let success = 0;

  for (let i = 0; i < results.length; i++) {
    const row = results[i];

    // Find the matching run case by caseId or title
    let match: (typeof allTestResults)[number] | undefined;

    if (row.caseId) {
      const caseIdNum = Number(row.caseId);
      match = allTestResults.find((r) => r.runCase.caseId === caseIdNum);
    }

    if (!match && row.title) {
      const titleLower = String(row.title).trim().toLowerCase();
      match = allTestResults.find((r) => {
        const snapshot = r.runCase.caseSnapshot as {
          title?: string;
        } | null;
        return snapshot?.title?.toLowerCase() === titleLower;
      });
    }

    if (!match) {
      errors.push(
        `${i + 1}행: 매칭되는 케이스를 찾을 수 없습니다 (caseId: ${row.caseId ?? ""}, title: ${row.title ?? ""})`,
      );
      continue;
    }

    if (!match.result) {
      errors.push(`${i + 1}행: 결과 레코드를 찾을 수 없습니다`);
      continue;
    }

    const status = VALID_STATUSES.includes(row.status?.toLowerCase())
      ? row.status.toLowerCase()
      : null;

    if (!status) {
      errors.push(
        `${i + 1}행: 유효하지 않은 status "${row.status}" (passed/failed/blocked/skipped/untested)`,
      );
      continue;
    }

    const updateData: Record<string, unknown> = {
      status,
      updatedAt: new Date(),
    };

    if (status !== "untested") {
      updateData.testedAt = new Date();
    }

    if (row.comment) {
      updateData.comment = String(row.comment).trim();
    }

    if (row.durationMs) {
      const ms = Number(row.durationMs);
      if (!isNaN(ms)) {
        updateData.durationMs = ms;
      }
    }

    await db
      .update(testResults)
      .set(updateData)
      .where(eq(testResults.id, match.result.id));

    success++;
  }

  // Recalculate run counts
  const updatedResults = await Promise.all(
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

  for (const r of updatedResults) {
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

  const total = updatedResults.length;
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

  return NextResponse.json({ success, errors });
}
