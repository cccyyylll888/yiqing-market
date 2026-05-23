import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await prisma.like.findUnique({
    where: { noteId_userId: { noteId: id, userId: DEFAULT_USER_ID } },
  });

  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
  } else {
    await prisma.like.create({
      data: { noteId: id, userId: DEFAULT_USER_ID },
    });
  }

  const likeCount = await prisma.like.count({ where: { noteId: id } });
  return NextResponse.json({ liked: !existing, likeCount });
}
