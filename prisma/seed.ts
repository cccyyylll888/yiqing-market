import { PrismaClient } from "@prisma/client";
import { makeComicCoverImage, makeComicPrompt } from "../src/lib/comic-cover";

const prisma = new PrismaClient();

const DEFAULT_USER_ID = "default-user";

async function main() {
  await prisma.comment.deleteMany();
  await prisma.like.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.viewEvent.deleteMany();
  await prisma.note.deleteMany();
  await prisma.item.deleteMany();
  await prisma.recommendationItem.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.createMany({
    data: [
      {
        id: DEFAULT_USER_ID,
        name: "林青",
        handle: "qing.memory",
        bio: "把旧物里的春天慢慢收起来。",
        avatarUrl:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
      },
      {
        id: "user-mian",
        name: "眠山",
        handle: "mian.shan",
        bio: "喜欢旧书、胶片和有来历的小东西。",
        avatarUrl:
          "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop",
      },
      {
        id: "user-nan",
        name: "南絮",
        handle: "nanxu",
        bio: "只收藏能讲故事的器物。",
        avatarUrl:
          "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=400&auto=format&fit=crop",
      },
    ],
  });

  const notes = [
    {
      id: "note-camera",
      authorId: "user-mian",
      itemId: "item-camera",
      name: "海鸥 4A 双反相机",
      category: "胶片相机",
      imageUrl:
        "https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?q=80&w=1200&auto=format&fit=crop",
      condition: "镜头清晰，皮套有轻微磨痕",
      title: "外公的方盒子里还有一整个夏天",
      story:
        "外公年轻时用这台相机给弄堂里的邻居拍照。小时候我只记得快门声很轻，像夏天窗帘被风拨了一下。",
      copy:
        "一台老海鸥，不只是一件器材。它记录过弄堂口的白衬衫、搪瓷杯上的热气，也记录过一个家庭把日子过得很郑重的方式。愿它去到还愿意慢慢对焦的人手里。",
      comments: ["这张照片的颜色好像午后旧窗台。", "如果交换，可以用一套黑胶明信片聊聊吗？"],
    },
    {
      id: "note-watch",
      authorId: "user-nan",
      itemId: "item-watch",
      name: "旧银色机械表",
      category: "腕表",
      imageUrl:
        "https://images.unsplash.com/photo-1524592094714-0f0654e20314?q=80&w=1200&auto=format&fit=crop",
      condition: "可走时，表带已更换",
      title: "它总是比现实慢三分钟",
      story:
        "这块表是我大学第一份兼职工资买的。它不准，常常慢三分钟，但那几年我反而觉得世界没有那么急。",
      copy:
        "银色表壳上有细碎的划痕，像时间留下的铅笔线。它不适合追秒针的人，却适合提醒你：迟一点抵达，也可以抵达。",
      comments: ["慢三分钟这个设定太温柔了。", "好想把它戴去一次绿皮火车旅行。"],
    },
    {
      id: "note-cup",
      authorId: DEFAULT_USER_ID,
      itemId: "item-cup",
      name: "青瓷茶杯",
      category: "茶器",
      imageUrl:
        "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=1200&auto=format&fit=crop",
      condition: "杯沿完整，底足有旧茶痕",
      title: "一只杯子把雨声留在了里面",
      story:
        "搬家时只留下了这只杯子。它陪我熬过很多个下雨的夜晚，杯底的茶痕像很小的年轮。",
      copy:
        "它不是昂贵的茶器，却有被使用过的安静光泽。倒入热茶时，青色会变得更深，像旧巷子雨后的一小块天空。",
      comments: ["杯子的青色很像春天刚开始的时候。"],
    },
    {
      id: "note-book",
      authorId: "user-mian",
      itemId: "item-book",
      name: "1988 年诗集",
      category: "旧书",
      imageUrl:
        "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=1200&auto=format&fit=crop",
      condition: "书脊泛黄，有三处铅笔批注",
      title: "被划线的句子替我记得那年",
      story:
        "旧书摊上买到它时，里面夹着一张没有寄出的车票。后来我把它带回宿舍，在台灯下读了一个冬天。",
      copy:
        "纸页发黄，铅笔线很轻，像有人曾经在句子旁边停靠。适合继续被阅读，而不是继续躺在箱底。",
      comments: ["车票还在吗？这个细节好电影。"],
    },
  ];

  for (const note of notes) {
    await prisma.item.create({
      data: {
        id: note.itemId,
        ownerId: note.authorId,
        name: note.name,
        category: note.category,
        imageUrl: note.imageUrl,
        condition: note.condition,
        note: {
          create: {
            id: note.id,
            authorId: note.authorId,
            title: note.title,
            story: note.story,
            copy: note.copy,
            coverImageUrl: makeComicCoverImage({
              itemName: note.name,
              category: note.category,
              story: note.story,
              copy: note.copy,
            }),
            coverPrompt: makeComicPrompt({
              itemName: note.name,
              category: note.category,
              story: note.story,
              copy: note.copy,
            }),
            comments: {
              create: note.comments.map((body, index) => ({
                body,
                authorId: index % 2 === 0 ? DEFAULT_USER_ID : "user-nan",
              })),
            },
          },
        },
      },
    });
  }

  await prisma.like.createMany({
    data: [
      { noteId: "note-camera", userId: DEFAULT_USER_ID },
      { noteId: "note-watch", userId: DEFAULT_USER_ID },
      { noteId: "note-cup", userId: "user-mian" },
    ],
  });

  await prisma.favorite.createMany({
    data: [
      { noteId: "note-camera", userId: DEFAULT_USER_ID },
      { noteId: "note-book", userId: DEFAULT_USER_ID },
    ],
  });

  await prisma.recommendationItem.createMany({
    data: [
      {
        category: "胶片相机",
        title: "复古相机肩带",
        price: "¥79",
        imageUrl:
          "https://images.unsplash.com/photo-1516724562728-afc824a36e84?q=80&w=800&auto=format&fit=crop",
        sourceUrl: "https://example.com/camera-strap",
        reason: "适合继续使用老相机的人。",
      },
      {
        category: "胶片相机",
        title: "135 彩色胶卷三卷装",
        price: "¥128",
        imageUrl:
          "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=800&auto=format&fit=crop",
        sourceUrl: "https://example.com/film-rolls",
        reason: "让旧相机重新有新照片。",
      },
      {
        category: "腕表",
        title: "深棕皮质表带",
        price: "¥96",
        imageUrl:
          "https://images.unsplash.com/photo-1434056886845-dac89ffe9b56?q=80&w=800&auto=format&fit=crop",
        sourceUrl: "https://example.com/watch-strap",
        reason: "给旧表换一个更日常的触感。",
      },
      {
        category: "茶器",
        title: "手作棉麻杯垫",
        price: "¥38",
        imageUrl:
          "https://images.unsplash.com/photo-1517705008128-361805f42e86?q=80&w=800&auto=format&fit=crop",
        sourceUrl: "https://example.com/coaster",
        reason: "和青瓷茶杯搭配出安静的桌面。",
      },
      {
        category: "旧书",
        title: "无酸纸书衣",
        price: "¥45",
        imageUrl:
          "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=800&auto=format&fit=crop",
        sourceUrl: "https://example.com/book-cover",
        reason: "保护泛黄纸页，也保留翻阅手感。",
      },
    ],
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
