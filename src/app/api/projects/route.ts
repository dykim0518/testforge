import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { isNull } from "drizzle-orm";

export async function GET() {
  const result = await db
    .select()
    .from(projects)
    .where(isNull(projects.deletedAt))
    .orderBy(projects.createdAt);

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, code, description } = body;

  if (!name || !code) {
    return NextResponse.json(
      { error: "name과 code는 필수입니다" },
      { status: 400 },
    );
  }

  const [project] = await db
    .insert(projects)
    .values({ name, code: code.toUpperCase(), description })
    .returning();

  return NextResponse.json(project, { status: 201 });
}
