import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testRuns, testCases, testRunCases, testResults } from "@/db/schema";
import { eq, and, isNull, inArray } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const result = await db
    .select()
    .from(testRuns)
    .where(and(eq(testRuns.projectId, Number(id)), isNull(testRuns.deletedAt)))
    .orderBy(testRuns.createdAt);

  return NextResponse.json(result);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const { name, description, environment, caseIds } = body;

  if (!name) {
    return NextResponse.json({ error: "name은 필수입니다" }, { status: 400 });
  }

  if (!caseIds?.length) {
    return NextResponse.json(
      { error: "최소 1개의 케이스를 선택해야 합니다" },
      { status: 400 },
    );
  }

  // Create the run
  const [run] = await db
    .insert(testRuns)
    .values({
      projectId: Number(id),
      name,
      description,
      environment,
      untestedCount: caseIds.length,
    })
    .returning();

  // Get the selected cases for snapshots
  const cases = await db
    .select()
    .from(testCases)
    .where(inArray(testCases.id, caseIds));

  // Create run-case links with snapshots
  const runCaseValues = cases.map((c, i) => ({
    runId: run.id,
    caseId: c.id,
    caseSnapshot: {
      title: c.title,
      precondition: c.precondition,
      steps: c.steps,
      priority: c.priority,
      caseType: c.caseType,
      tags: c.tags,
    },
    sortOrder: i,
  }));

  const insertedRunCases = await db
    .insert(testRunCases)
    .values(runCaseValues)
    .returning();

  // Create initial untested results
  const resultValues = insertedRunCases.map((rc) => ({
    runCaseId: rc.id,
    status: "untested",
  }));

  await db.insert(testResults).values(resultValues);

  return NextResponse.json(run, { status: 201 });
}
