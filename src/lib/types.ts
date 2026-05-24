export type UserSummary = {
  id: string;
  name: string;
  handle: string;
  bio?: string;
  avatarUrl: string;
};

export type NoteComment = {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  author: UserSummary;
};

export type MemoryNote = {
  id: string;
  title: string;
  story: string;
  copy: string;
  coverImageUrl: string;
  coverPrompt: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  item: {
    id: string;
    name: string;
    category: string;
    imageUrl: string;
    condition: string | null;
  };
  author: UserSummary;
  comments: NoteComment[];
  likeCount: number;
  favoriteCount: number;
  likedByMe: boolean;
  favoritedByMe: boolean;
};

export type RecommendationItem = {
  id: string;
  category: string;
  title: string;
  price: string;
  imageUrl: string;
  sourceUrl: string;
  reason: string;
};

export type MeResponse = {
  user: UserSummary & {
    notes: Array<{
      id: string;
      title: string;
      createdAt: string;
      item: MemoryNote["item"];
    }>;
    likes: Array<{
      id: string;
      createdAt: string;
      note: Pick<MemoryNote, "id" | "title" | "item" | "author">;
    }>;
    favorites: Array<{
      id: string;
      createdAt: string;
      note: Pick<MemoryNote, "id" | "title" | "item" | "author">;
    }>;
  };
  stats: {
    noteCount: number;
    likeCount: number;
    favoriteCount: number;
  };
  recommendations: RecommendationItem[];
};
