import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { noteInclude, shapeNote } from "@/lib/note-select";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const notes = await prisma.note.findMany({
    include: noteInclude,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ notes: notes.map(shapeNote) });
}

export async function POST(request: Request) {
  const body = await request.json();
  const title = String(body.title ?? "").trim();
  const story = String(body.story ?? "").trim();
  const copy = String(body.copy ?? "").trim();
  const itemName = String(body.itemName ?? "").trim();
  const category = String(body.category ?? "未分类").trim() || "未分类";
  const imageUrl = String(body.imageUrl ?? "").trim();
  const condition = String(body.condition ?? "").trim();

  if (!title || !story || !copy || !itemName || !imageUrl) {
    return NextResponse.json(
      { error: "NOTE_FIELDS_REQUIRED" },
      { status: 400 },
    );
  }

  const item = await prisma.item.create({
    data: {
      ownerId: DEFAULT_USER_ID,
      name: itemName,
      category,
      imageUrl,
      condition: condition || null,
      note: {
        create: {
          authorId: DEFAULT_USER_ID,
          title,
          story,
          copy,
        },
      },
    },
    include: {
      note: {
        include: noteInclude,
      },
    },
  });

  return NextResponse.json(
    { note: shapeNote(item.note!) },
    { status: 201 },
  );
}
