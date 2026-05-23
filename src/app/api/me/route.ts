import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await prisma.user.findUnique({
    where: { id: DEFAULT_USER_ID },
    include: {
      notes: {
        include: { item: true },
        orderBy: { createdAt: "desc" },
      },
      likes: {
        include: {
          note: {
            include: { item: true, author: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      favorites: {
        include: {
          note: {
            include: { item: true, author: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    user,
    stats: {
      noteCount: user.notes.length,
      likeCount: user.likes.length,
      favoriteCount: user.favorites.length,
    },
    recommendations: [],
  });
}
