import type { MeResponse, MemoryNote, RecommendationItem, UserSummary } from "@/lib/types";
import { makeComicCoverImage, makeComicPrompt } from "@/lib/comic-cover";

export const defaultDemoUser: UserSummary = {
  id: "default-user",
  name: "林青",
  handle: "qing.memory",
  bio: "把旧物里的春天慢慢收起来。",
  avatarUrl:
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
};

const mian: UserSummary = {
  id: "user-mian",
  name: "眠山",
  handle: "mian.shan",
  bio: "喜欢旧书、胶片和有来历的小东西。",
  avatarUrl:
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop",
};

const nan: UserSummary = {
  id: "user-nan",
  name: "南絮",
  handle: "nanxu",
  bio: "只收藏能讲故事的器物。",
  avatarUrl:
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=400&auto=format&fit=crop",
};

export const initialDemoNotes: MemoryNote[] = [
  {
    id: "note-camera",
    title: "外公的方盒子里还有一整个夏天",
    story:
      "外公年轻时用这台相机给弄堂里的邻居拍照。小时候我只记得快门声很轻，像夏天窗帘被风拨了一下。",
    copy:
      "一台老海鸥，不只是一件器材。它记录过弄堂口的白衬衫、搪瓷杯上的热气，也记录过一个家庭把日子过得很郑重的方式。愿它去到还愿意慢慢对焦的人手里。",
    ...makeDemoCoverProps(
      "海鸥 4A 双反相机",
      "胶片相机",
      "外公年轻时用这台相机给弄堂里的邻居拍照。小时候我只记得快门声很轻，像夏天窗帘被风拨了一下。",
      "一台老海鸥，不只是一件器材。它记录过弄堂口的白衬衫、搪瓷杯上的热气，也记录过一个家庭把日子过得很郑重的方式。愿它去到还愿意慢慢对焦的人手里。",
    ),
    status: "PUBLISHED",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    item: {
      id: "item-camera",
      name: "海鸥 4A 双反相机",
      category: "胶片相机",
      imageUrl:
        "https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?q=80&w=1200&auto=format&fit=crop",
      condition: "镜头清晰，皮套有轻微磨痕",
    },
    author: mian,
    comments: [
      makeComment("comment-camera-1", null, "这张照片的颜色好像午后旧窗台。"),
      makeComment("comment-camera-2", null, "如果交换，可以用一套黑胶明信片聊聊吗？", nan),
    ],
    likeCount: 1,
    favoriteCount: 1,
    likedByMe: true,
    favoritedByMe: true,
  },
  {
    id: "note-watch",
    title: "它总是比现实慢三分钟",
    story:
      "这块表是我大学第一份兼职工资买的。它不准，常常慢三分钟，但那几年我反而觉得世界没有那么急。",
    copy:
      "银色表壳上有细碎的划痕，像时间留下的铅笔线。它不适合追秒针的人，却适合提醒你：迟一点抵达，也可以抵达。",
    ...makeDemoCoverProps(
      "旧银色机械表",
      "腕表",
      "这块表是我大学第一份兼职工资买的。它不准，常常慢三分钟，但那几年我反而觉得世界没有那么急。",
      "银色表壳上有细碎的划痕，像时间留下的铅笔线。它不适合追秒针的人，却适合提醒你：迟一点抵达，也可以抵达。",
    ),
    status: "PUBLISHED",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    item: {
      id: "item-watch",
      name: "旧银色机械表",
      category: "腕表",
      imageUrl:
        "https://images.unsplash.com/photo-1524592094714-0f0654e20314?q=80&w=1200&auto=format&fit=crop",
      condition: "可走时，表带已更换",
    },
    author: nan,
    comments: [makeComment("comment-watch-1", null, "慢三分钟这个设定太温柔了。")],
    likeCount: 1,
    favoriteCount: 0,
    likedByMe: true,
    favoritedByMe: false,
  },
  {
    id: "note-cup",
    title: "一只杯子把雨声留在了里面",
    story:
      "搬家时只留下了这只杯子。它陪我熬过很多个下雨的夜晚，杯底的茶痕像很小的年轮。",
    copy:
      "它不是昂贵的茶器，却有被使用过的安静光泽。倒入热茶时，青色会变得更深，像旧巷子雨后的一小块天空。",
    ...makeDemoCoverProps(
      "青瓷茶杯",
      "茶器",
      "搬家时只留下了这只杯子。它陪我熬过很多个下雨的夜晚，杯底的茶痕像很小的年轮。",
      "它不是昂贵的茶器，却有被使用过的安静光泽。倒入热茶时，青色会变得更深，像旧巷子雨后的一小块天空。",
    ),
    status: "PUBLISHED",
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
    item: {
      id: "item-cup",
      name: "青瓷茶杯",
      category: "茶器",
      imageUrl:
        "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=1200&auto=format&fit=crop",
      condition: "杯沿完整，底足有旧茶痕",
    },
    author: defaultDemoUser,
    comments: [makeComment("comment-cup-1", null, "杯子的青色很像春天刚开始的时候。", mian)],
    likeCount: 1,
    favoriteCount: 0,
    likedByMe: false,
    favoritedByMe: false,
  },
  {
    id: "note-book",
    title: "被划线的句子替我记得那年",
    story:
      "旧书摊上买到它时，里面夹着一张没有寄出的车票。后来我把它带回宿舍，在台灯下读了一个冬天。",
    copy:
      "纸页发黄，铅笔线很轻，像有人曾经在句子旁边停靠。适合继续被阅读，而不是继续躺在箱底。",
    ...makeDemoCoverProps(
      "1988 年诗集",
      "旧书",
      "旧书摊上买到它时，里面夹着一张没有寄出的车票。后来我把它带回宿舍，在台灯下读了一个冬天。",
      "纸页发黄，铅笔线很轻，像有人曾经在句子旁边停靠。适合继续被阅读，而不是继续躺在箱底。",
    ),
    status: "PUBLISHED",
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    updatedAt: new Date(Date.now() - 259200000).toISOString(),
    item: {
      id: "item-book",
      name: "1988 年诗集",
      category: "旧书",
      imageUrl:
        "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=1200&auto=format&fit=crop",
      condition: "书脊泛黄，有三处铅笔批注",
    },
    author: mian,
    comments: [makeComment("comment-book-1", null, "车票还在吗？这个细节好电影。")],
    likeCount: 0,
    favoriteCount: 1,
    likedByMe: false,
    favoritedByMe: true,
  },
];

export const demoRecommendations: RecommendationItem[] = [
  makeRecommendation("rec-camera-1", "胶片相机", "复古相机肩带", "¥79"),
  makeRecommendation("rec-camera-2", "胶片相机", "135 彩色胶卷三卷装", "¥128"),
  makeRecommendation("rec-watch-1", "腕表", "深棕皮质表带", "¥96"),
  makeRecommendation("rec-tea-1", "茶器", "手作棉麻杯垫", "¥38"),
  makeRecommendation("rec-book-1", "旧书", "无酸纸书衣", "¥45"),
];

export function buildDemoMe(
  notes: MemoryNote[],
  currentUser: UserSummary = defaultDemoUser,
): MeResponse {
  const myNotes = notes.filter((note) => note.author.id === currentUser.id);
  return {
    user: {
      ...currentUser,
      notes: myNotes.map((note) => ({
        id: note.id,
        title: note.title,
        createdAt: note.createdAt,
        item: note.item,
      })),
      likes: notes
        .filter((note) => note.likedByMe)
        .map((note) => ({
          id: `like-${note.id}`,
          createdAt: note.updatedAt,
          note,
        })),
      favorites: notes
        .filter((note) => note.favoritedByMe)
        .map((note) => ({
          id: `favorite-${note.id}`,
          createdAt: note.updatedAt,
          note,
        })),
    },
    stats: {
      noteCount: myNotes.length,
      likeCount: notes.filter((note) => note.likedByMe).length,
      favoriteCount: notes.filter((note) => note.favoritedByMe).length,
    },
    recommendations: [],
  };
}

function makeComment(
  id: string,
  parentId: string | null,
  body: string,
  author = defaultDemoUser,
) {
  return {
    id,
    parentId,
    body,
    createdAt: new Date().toISOString(),
    author,
  };
}

function makeDemoCoverProps(
  itemName: string,
  category: string,
  story: string,
  copy: string,
) {
  return {
    coverImageUrl: makeComicCoverImage({ itemName, category, story, copy }),
    coverPrompt: makeComicPrompt({ itemName, category, story, copy }),
  };
}

function makeRecommendation(
  id: string,
  category: string,
  title: string,
  price: string,
): RecommendationItem {
  return {
    id,
    category,
    title,
    price,
    imageUrl:
      "https://images.unsplash.com/photo-1517705008128-361805f42e86?q=80&w=800&auto=format&fit=crop",
    sourceUrl: "https://example.com",
    reason: "根据你停留的同类物件推荐。",
  };
}
