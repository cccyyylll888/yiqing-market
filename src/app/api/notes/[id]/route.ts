import { NextResponse } from "next/server";
import { noteInclude, shapeNote } from "@/lib/note-select";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const note = await prisma.note.findUnique({
    where: { id },
    include: noteInclude,
  });

  if (!note) {
    return NextResponse.json({ error: "NOTE_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ note: shapeNote(note) });
}
