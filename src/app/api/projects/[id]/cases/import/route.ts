import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { testCases } from "@/db/schema";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const { cases } = body;

  if (!Array.isArray(cases) || cases.length === 0) {
    return NextResponse.json(
      { error: "cases 배열은 필수입니다" },
      { status: 400 },
    );
  }

  const errors: string[] = [];
  let success = 0;

  const validCases: {
    projectId: number;
    title: string;
    priority: string;
    caseType: string;
    status: string;
    precondition: string | null;
    tags: string[];
  }[] = [];

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    if (!c.title || !c.title.trim()) {
      errors.push(`${i + 1}행: title이 비어 있습니다`);
      continue;
    }

    const validPriorities = ["critical", "high", "medium", "low"];
    const validCaseTypes = ["manual", "automated"];
    const validStatuses = ["draft", "active", "deprecated"];

    const priority = validPriorities.includes(c.priority?.toLowerCase())
      ? c.priority.toLowerCase()
      : "medium";
    const caseType = validCaseTypes.includes(c.caseType?.toLowerCase())
      ? c.caseType.toLowerCase()
      : "manual";
    const status = validStatuses.includes(c.status?.toLowerCase())
      ? c.status.toLowerCase()
      : "active";

    const tags = c.tags
      ? String(c.tags)
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean)
      : [];

    validCases.push({
      projectId: Number(id),
      title: c.title.trim(),
      priority,
      caseType,
      status,
      precondition: c.precondition?.trim() || null,
      tags,
    });
  }

  if (validCases.length > 0) {
    await db.insert(testCases).values(validCases);
    success = validCases.length;
  }

  return NextResponse.json({ success, errors });
}
