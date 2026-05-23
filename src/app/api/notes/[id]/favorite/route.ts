import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await prisma.favorite.findUnique({
    where: { noteId_userId: { noteId: id, userId: DEFAULT_USER_ID } },
  });

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
  } else {
    await prisma.favorite.create({
      data: { noteId: id, userId: DEFAULT_USER_ID },
    });
  }

  const favoriteCount = await prisma.favorite.count({ where: { noteId: id } });
  return NextResponse.json({ favorited: !existing, favoriteCount });
}
