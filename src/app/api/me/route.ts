import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { admin, user: authUser } = await getAuthenticatedUser(request);
  if (admin) {
    if (!authUser) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, name, handle, bio, avatar_url")
      .eq("id", authUser.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }

    const [{ data: notes }, { data: likes }, { data: favorites }] =
      await Promise.all([
        admin
          .from("notes")
          .select(
            `
              id,
              title,
              created_at,
              item:items (
                id,
                name,
                category,
                image_url,
                condition
              )
            `,
          )
          .eq("author_id", authUser.id)
          .order("created_at", { ascending: false }),
        admin
          .from("likes")
          .select(
            `
              id,
              created_at,
              note:notes (
                id,
                title,
                item:items (
                  id,
                  name,
                  category,
                  image_url,
                  condition
                ),
                author:profiles!notes_author_id_fkey (
                  id,
                  name,
                  handle,
                  bio,
                  avatar_url
                )
              )
            `,
          )
          .eq("user_id", authUser.id)
          .order("created_at", { ascending: false }),
        admin
          .from("favorites")
          .select(
            `
              id,
              created_at,
              note:notes (
                id,
                title,
                item:items (
                  id,
                  name,
                  category,
                  image_url,
                  condition
                ),
                author:profiles!notes_author_id_fkey (
                  id,
                  name,
                  handle,
                  bio,
                  avatar_url
                )
              )
            `,
          )
          .eq("user_id", authUser.id)
          .order("created_at", { ascending: false }),
      ]);

    return NextResponse.json({
      user: {
        id: profile.id,
        name: profile.name,
        handle: profile.handle,
        bio: profile.bio,
        avatarUrl: profile.avatar_url,
        notes: ((notes ?? []) as ProfileOwnNote[]).map((note) => {
          const item = oneOrFirst(note.item);
          return {
            id: note.id,
            title: note.title,
            createdAt: note.created_at,
            item: {
              id: item?.id ?? "",
              name: item?.name ?? "",
              category: item?.category ?? "",
              imageUrl: item?.image_url ?? "",
              condition: item?.condition ?? null,
            },
          };
        }),
        likes: (likes ?? []).map((like) => ({
          id: like.id,
          createdAt: like.created_at,
          note: shapeProfileNote(oneOrFirst(like.note) as ProfileNote),
        })),
        favorites: (favorites ?? []).map((favorite) => ({
          id: favorite.id,
          createdAt: favorite.created_at,
          note: shapeProfileNote(oneOrFirst(favorite.note) as ProfileNote),
        })),
      },
      stats: {
        noteCount: notes?.length ?? 0,
        likeCount: likes?.length ?? 0,
        favoriteCount: favorites?.length ?? 0,
      },
      recommendations: [],
    });
  }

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

type ProfileNote = {
  id?: string;
  title?: string;
  item?: {
    id?: string;
    name?: string;
    category?: string;
    image_url?: string;
    condition?: string | null;
  } | Array<{
    id?: string;
    name?: string;
    category?: string;
    image_url?: string;
    condition?: string | null;
  }> | null;
  author?: {
    id?: string;
    name?: string;
    handle?: string;
    bio?: string;
    avatar_url?: string;
  } | Array<{
    id?: string;
    name?: string;
    handle?: string;
    bio?: string;
    avatar_url?: string;
  }> | null;
} | null;

type ProfileItem = {
  id?: string;
  name?: string;
  category?: string;
  image_url?: string;
  condition?: string | null;
};

type ProfileOwnNote = {
  id: string;
  title: string;
  created_at: string;
  item?: ProfileItem | ProfileItem[] | null;
};

function shapeProfileNote(note: ProfileNote) {
  const item = oneOrFirst(note?.item);
  const author = oneOrFirst(note?.author);
  return {
    id: note?.id ?? "",
    title: note?.title ?? "",
    item: {
      id: item?.id ?? "",
      name: item?.name ?? "",
      category: item?.category ?? "",
      imageUrl: item?.image_url ?? "",
      condition: item?.condition ?? null,
    },
    author: {
      id: author?.id ?? "",
      name: author?.name ?? "",
      handle: author?.handle ?? "",
      bio: author?.bio,
      avatarUrl: author?.avatar_url ?? "",
    },
  };
}

function oneOrFirst<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
