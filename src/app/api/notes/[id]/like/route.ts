import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { admin, user } = await getAuthenticatedUser(request);
  if (admin) {
    if (!user) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }

    const { data: existing } = await admin
      .from("likes")
      .select("id")
      .eq("note_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      await admin.from("likes").delete().eq("id", existing.id);
    } else {
      await admin.from("likes").insert({ note_id: id, user_id: user.id });
    }

    const { count } = await admin
      .from("likes")
      .select("id", { count: "exact", head: true })
      .eq("note_id", id);

    return NextResponse.json({ liked: !existing, likeCount: count ?? 0 });
  }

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
