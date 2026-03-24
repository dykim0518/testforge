import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { folders } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const result = await db
    .select()
    .from(folders)
    .where(and(eq(folders.projectId, Number(id)), isNull(folders.deletedAt)))
    .orderBy(folders.sortOrder);

  return NextResponse.json(result);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const { name, parentId, sortOrder } = body;

  if (!name) {
    return NextResponse.json({ error: "name은 필수입니다" }, { status: 400 });
  }

  const [folder] = await db
    .insert(folders)
    .values({
      projectId: Number(id),
      name,
      parentId: parentId ?? null,
      sortOrder: sortOrder ?? 0,
    })
    .returning();

  return NextResponse.json(folder, { status: 201 });
}
