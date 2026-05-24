import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { oneOrFirst } from "@/lib/supabase/shape";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { admin, user } = await getAuthenticatedUser(request);
  const body = await request.json();
  const text = String(body.body ?? "").trim();
  const parentId = body.parentId ? String(body.parentId).trim() : null;

  if (!text) {
    return NextResponse.json(
      { error: "COMMENT_BODY_REQUIRED" },
      { status: 400 },
    );
  }

  if (admin) {
    if (!user) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }

    const { data: comment, error } = await admin
      .from("comments")
      .insert({
        note_id: id,
        author_id: user.id,
        parent_id: parentId,
        body: text,
      })
      .select(
        `
          id,
          parent_id,
          body,
          created_at,
          author:profiles!comments_author_id_fkey (
            id,
            name,
            handle,
            avatar_url
          )
        `,
      )
      .single();

    if (error || !comment) {
      return NextResponse.json(
        { error: error?.message ?? "COMMENT_CREATE_FAILED" },
        { status: 500 },
      );
    }

    const author = oneOrFirst(comment.author);

    return NextResponse.json(
      {
        comment: {
          id: comment.id,
          parentId: comment.parent_id,
          body: comment.body,
          createdAt: comment.created_at,
          author: {
            id: author?.id ?? "",
            name: author?.name ?? "未知用户",
            handle: author?.handle ?? "unknown",
            avatarUrl: author?.avatar_url ?? "",
          },
        },
      },
      { status: 201 },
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
