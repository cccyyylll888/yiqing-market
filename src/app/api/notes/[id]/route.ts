import { NextResponse } from "next/server";
import { noteInclude, shapeNote } from "@/lib/note-select";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  legacyNoteSelect,
  noteSelect,
  shapeSupabaseNote,
} from "@/lib/supabase/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { admin, user } = await getAuthenticatedUser(request);
  if (admin) {
    let {
      data,
      error,
    }: {
      data: Parameters<typeof shapeSupabaseNote>[0] | null;
      error: { message: string } | null;
    } = await admin
      .from("notes")
      .select(noteSelect)
      .eq("id", id)
      .single();

    if (error?.message.includes("cover_image_url")) {
      const legacy = await admin
        .from("notes")
        .select(legacyNoteSelect)
        .eq("id", id)
        .single();
      data = legacy.data;
      error = legacy.error;
    }

    if (error || !data) {
      return NextResponse.json({ error: "NOTE_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ note: shapeSupabaseNote(data, user?.id) });
  }

  const note = await prisma.note.findUnique({
    where: { id },
    include: noteInclude,
  });

  if (!note) {
    return NextResponse.json({ error: "NOTE_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ note: shapeNote(note) });
}
