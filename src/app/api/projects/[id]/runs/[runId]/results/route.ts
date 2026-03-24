import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testRunCases, testResults } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string; runId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { runId } = await params;

  // Get run cases with their results
  const runCases = await db
    .select()
    .from(testRunCases)
    .where(eq(testRunCases.runId, Number(runId)))
    .orderBy(testRunCases.sortOrder);

  const results = await Promise.all(
    runCases.map(async (rc) => {
      const [result] = await db
        .select()
        .from(testResults)
        .where(eq(testResults.runCaseId, rc.id))
        .orderBy(testResults.createdAt);

      return {
        ...rc,
        result: result ?? null,
      };
    }),
  );

  return NextResponse.json(results);
}
