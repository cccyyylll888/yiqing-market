import type { MemoryNote } from "@/lib/types";
import { makeComicCoverImage, makeComicPrompt } from "@/lib/comic-cover";

type MaybeArray<T> = T | T[] | null;

export function oneOrFirst<T>(value: MaybeArray<T>): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value;
}

type SupabaseNote = {
  id: string;
  title: string;
  story: string;
  copy: string;
  cover_image_url?: string | null;
  cover_prompt?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  item: MaybeArray<{
    id: string;
    name: string;
    category: string;
    image_url: string;
    condition: string | null;
  }>;
  author: MaybeArray<{
    id: string;
    name: string;
    handle: string;
    bio: string;
    avatar_url: string;
  }>;
  comments: Array<{
    id: string;
    parent_id: string | null;
    body: string;
    created_at: string;
    author: MaybeArray<{
      id: string;
      name: string;
      handle: string;
      avatar_url: string;
    }>;
  }> | null;
  likes: Array<{ user_id: string }> | null;
  favorites: Array<{ user_id: string }> | null;
};

export const noteSelect = `
  id,
  title,
  story,
  copy,
  cover_image_url,
  cover_prompt,
  status,
  created_at,
  updated_at,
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
  ),
  comments (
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
  ),
  likes (
    user_id
  ),
  favorites (
    user_id
  )
`;

export const legacyNoteSelect = `
  id,
  title,
  story,
  copy,
  status,
  created_at,
  updated_at,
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
  ),
  comments (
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
  ),
  likes (
    user_id
  ),
  favorites (
    user_id
  )
`;

export function shapeSupabaseNote(
  note: SupabaseNote,
  currentUserId?: string,
): MemoryNote {
  const item = oneOrFirst(note.item);
  const author = oneOrFirst(note.author);

  return {
    id: note.id,
    title: note.title,
    story: note.story,
    copy: note.copy,
    coverImageUrl:
      note.cover_image_url ||
      makeComicCoverImage({
        itemName: item?.name,
        category: item?.category,
        story: note.story,
        copy: note.copy,
      }),
    coverPrompt:
      note.cover_prompt ||
      makeComicPrompt({
        itemName: item?.name,
        category: item?.category,
        story: note.story,
        copy: note.copy,
      }),
    status: note.status,
    createdAt: note.created_at,
    updatedAt: note.updated_at,
    item: {
      id: item?.id ?? "",
      name: item?.name ?? "未命名物件",
      category: item?.category ?? "未分类",
      imageUrl: item?.image_url ?? "",
      condition: item?.condition ?? null,
    },
    author: {
      id: author?.id ?? "",
      name: author?.name ?? "未知用户",
      handle: author?.handle ?? "unknown",
      bio: author?.bio,
      avatarUrl: author?.avatar_url ?? "",
    },
    comments: (note.comments ?? []).map((comment) => {
      const commentAuthor = oneOrFirst(comment.author);

      return {
        id: comment.id,
        parentId: comment.parent_id,
        body: comment.body,
        createdAt: comment.created_at,
        author: {
          id: commentAuthor?.id ?? "",
          name: commentAuthor?.name ?? "未知用户",
          handle: commentAuthor?.handle ?? "unknown",
          avatarUrl: commentAuthor?.avatar_url ?? "",
        },
      };
    }),
    likeCount: note.likes?.length ?? 0,
    favoriteCount: note.favorites?.length ?? 0,
    likedByMe: Boolean(
      currentUserId && note.likes?.some((like) => like.user_id === currentUserId),
    ),
    favoritedByMe: Boolean(
      currentUserId &&
        note.favorites?.some((favorite) => favorite.user_id === currentUserId),
    ),
  };
}
