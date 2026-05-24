import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { makeComicCoverImage, makeComicPrompt } from "@/lib/comic-cover";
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

export async function GET(request: Request) {
  const { admin, user } = await getAuthenticatedUser(request);
  if (admin) {
    let { data, error }: { data: unknown[] | null; error: { message: string } | null } = await admin
      .from("notes")
      .select(noteSelect)
      .order("created_at", { ascending: false });

    if (error?.message.includes("cover_image_url")) {
      const legacy = await admin
        .from("notes")
        .select(legacyNoteSelect)
        .order("created_at", { ascending: false });
      data = legacy.data;
      error = legacy.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      notes: (data ?? []).map((note) =>
        shapeSupabaseNote(note as Parameters<typeof shapeSupabaseNote>[0], user?.id),
      ),
    });
  }

  const notes = await prisma.note.findMany({
    include: noteInclude,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ notes: notes.map(shapeNote) });
}

export async function POST(request: Request) {
  const { admin, user } = await getAuthenticatedUser(request);
  if (admin) {
    if (!user) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const story = String(body.story ?? "").trim();
    const copy = String(body.copy ?? "").trim();
    const itemName = String(body.itemName ?? "").trim();
    const category = String(body.category ?? "未分类").trim() || "未分类";
    const imageUrl = String(body.imageUrl ?? "").trim();
    const condition = String(body.condition ?? "").trim();
    const coverPrompt =
      String(body.coverPrompt ?? "").trim() ||
      makeComicPrompt({ itemName, category, story, copy });
    const coverImageUrl =
      String(body.coverImageUrl ?? "").trim() ||
      makeComicCoverImage({ itemName, category, story, copy });

    if (!title || !story || !copy || !itemName || !imageUrl) {
      return NextResponse.json(
        { error: "NOTE_FIELDS_REQUIRED" },
        { status: 400 },
      );
    }

    const { data: item, error: itemError } = await admin
      .from("items")
      .insert({
        owner_id: user.id,
        name: itemName,
        category,
        image_url: imageUrl,
        condition: condition || null,
      })
      .select("id")
      .single();

    if (itemError) {
      return NextResponse.json({ error: itemError.message }, { status: 500 });
    }

    let {
      data: note,
      error: noteError,
    }: {
      data: Parameters<typeof shapeSupabaseNote>[0] | null;
      error: { message: string } | null;
    } = await admin
      .from("notes")
      .insert({
        item_id: item.id,
        author_id: user.id,
        title,
        story,
        copy,
        cover_image_url: coverImageUrl,
        cover_prompt: coverPrompt,
      })
      .select(noteSelect)
      .single();

    if (noteError?.message.includes("cover_image_url")) {
      const legacy = await admin
        .from("notes")
        .insert({
          item_id: item.id,
          author_id: user.id,
          title,
          story,
          copy,
        })
        .select(legacyNoteSelect)
        .single();
      note = legacy.data;
      noteError = legacy.error;
    }

    if (noteError || !note) {
      return NextResponse.json(
        { error: noteError?.message ?? "NOTE_CREATE_FAILED" },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { note: shapeSupabaseNote(note, user.id) },
      { status: 201 },
    );
  }

  const body = await request.json();
  const title = String(body.title ?? "").trim();
  const story = String(body.story ?? "").trim();
  const copy = String(body.copy ?? "").trim();
  const itemName = String(body.itemName ?? "").trim();
  const category = String(body.category ?? "未分类").trim() || "未分类";
  const imageUrl = String(body.imageUrl ?? "").trim();
  const condition = String(body.condition ?? "").trim();
  const coverPrompt =
    String(body.coverPrompt ?? "").trim() ||
    makeComicPrompt({ itemName, category, story, copy });
  const coverImageUrl =
    String(body.coverImageUrl ?? "").trim() ||
    makeComicCoverImage({ itemName, category, story, copy });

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
          coverImageUrl,
          coverPrompt,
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
