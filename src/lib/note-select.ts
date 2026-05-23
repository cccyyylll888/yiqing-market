import { DEFAULT_USER_ID } from "@/lib/constants";

export const noteInclude = {
  item: true,
  author: true,
  comments: {
    include: { author: true },
    orderBy: { createdAt: "asc" as const },
  },
  likes: true,
  favorites: true,
};

export function shapeNote(note: {
  id: string;
  title: string;
  story: string;
  copy: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  item: {
    id: string;
    name: string;
    category: string;
    imageUrl: string;
    condition: string | null;
  };
  author: {
    id: string;
    name: string;
    handle: string;
    bio: string;
    avatarUrl: string;
  };
  comments: Array<{
    id: string;
    parentId: string | null;
    body: string;
    createdAt: Date;
    author: {
      id: string;
      name: string;
      handle: string;
      avatarUrl: string;
    };
  }>;
  likes: Array<{ userId: string }>;
  favorites: Array<{ userId: string }>;
}) {
  return {
    id: note.id,
    title: note.title,
    story: note.story,
    copy: note.copy,
    status: note.status,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
    item: note.item,
    author: note.author,
    comments: note.comments.map((comment) => ({
      id: comment.id,
      parentId: comment.parentId,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      author: comment.author,
    })),
    likeCount: note.likes.length,
    favoriteCount: note.favorites.length,
    likedByMe: note.likes.some((like) => like.userId === DEFAULT_USER_ID),
    favoritedByMe: note.favorites.some(
      (favorite) => favorite.userId === DEFAULT_USER_ID,
    ),
  };
}
