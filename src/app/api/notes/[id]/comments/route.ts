import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json();
  const text = String(body.body ?? "").trim();
  const parentId = body.parentId ? String(body.parentId).trim() : null;

  if (!text) {
    return NextResponse.json(
      { error: "COMMENT_BODY_REQUIRED" },
      { status: 400 },
    );
  }

  const comment = await prisma.comment.create({
    data: {
      noteId: id,
      authorId: DEFAULT_USER_ID,
      parentId,
      body: text,
    },
    include: { author: true },
  });

  return NextResponse.json(
    {
      comment: {
        id: comment.id,
        parentId: comment.parentId,
        body: comment.body,
        createdAt: comment.createdAt.toISOString(),
        author: comment.author,
      },
    },
    { status: 201 },
  );
}
