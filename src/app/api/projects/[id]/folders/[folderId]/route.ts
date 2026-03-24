import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { folders } from "@/db/schema";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string; folderId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { folderId } = await params;
  const body = await request.json();

  const [updated] = await db
    .update(folders)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(folders.id, Number(folderId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { folderId } = await params;

  const [deleted] = await db
    .update(folders)
    .set({ deletedAt: new Date() })
    .where(eq(folders.id, Number(folderId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
