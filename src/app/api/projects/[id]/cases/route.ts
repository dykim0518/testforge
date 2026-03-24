import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testCases } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const folderId = searchParams.get("folderId");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const search = searchParams.get("search");

  const conditions = [
    eq(testCases.projectId, Number(id)),
    isNull(testCases.deletedAt),
  ];

  if (folderId) {
    if (folderId === "null") {
      conditions.push(isNull(testCases.folderId));
    } else {
      conditions.push(eq(testCases.folderId, Number(folderId)));
    }
  }

  if (status) {
    conditions.push(eq(testCases.status, status));
  }

  if (priority) {
    conditions.push(eq(testCases.priority, priority));
  }

  let result = await db
    .select()
    .from(testCases)
    .where(and(...conditions))
    .orderBy(testCases.createdAt);

  if (search) {
    const searchLower = search.toLowerCase();
    result = result.filter(
      (c) =>
        c.title.toLowerCase().includes(searchLower) ||
        c.precondition?.toLowerCase().includes(searchLower),
    );
  }

  return NextResponse.json(result);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const {
    title,
    folderId,
    precondition,
    steps,
    priority,
    caseType,
    status,
    tags,
  } = body;

  if (!title) {
    return NextResponse.json({ error: "title은 필수입니다" }, { status: 400 });
  }

  const [testCase] = await db
    .insert(testCases)
    .values({
      projectId: Number(id),
      title,
      folderId: folderId ?? null,
      precondition,
      steps: steps ?? [],
      priority: priority ?? "medium",
      caseType: caseType ?? "manual",
      status: status ?? "active",
      tags: tags ?? [],
    })
    .returning();

  return NextResponse.json(testCase, { status: 201 });
}
