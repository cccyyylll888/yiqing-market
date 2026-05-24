import { NextResponse } from "next/server";
import { generateComicCoverImage } from "@/lib/ark-image";
import { understandItemImage } from "@/lib/ark-vision";
import { makeComicPrompt } from "@/lib/comic-cover";

export const runtime = "nodejs";

const categoryHints = [
  "胶片相机",
  "腕表",
  "茶器",
  "旧书",
  "饰品",
  "玩具",
  "未分类",
];

export async function POST(request: Request) {
  const body = await request.json();
  const imageUrl = String(body.imageUrl ?? "").trim();
  const story = String(body.story ?? "").trim();
  const givenName = String(body.itemName ?? "").trim();
  const givenCategory = categoryHints.includes(String(body.category))
    ? String(body.category)
    : "未分类";

  if (!imageUrl) {
    return NextResponse.json(
      {
        error: "IMAGE_REQUIRED",
        message: "请先上传物件图片，再让 AI 理解图片并生成笔记。",
      },
      { status: 400 },
    );
  }

  const vision = await understandItemImage({
    imageUrl,
    story,
    itemName: givenName,
    category: givenCategory,
  });
  const itemName = givenName || vision.draft.itemName || inferName(givenCategory);
  const category = vision.draft.category || givenCategory;
  const finalStory =
    story ||
    vision.draft.story ||
    `我还没有完全写下它的来处，但这件${itemName}已经有了被重新看见的理由。`;
  const title = vision.draft.title || makeTitle(itemName, category, finalStory);
  const copy = vision.draft.copy || makeCopy(itemName, category, finalStory);
  const coverPrompt = makeComicPrompt({
    itemName,
    category,
    story: finalStory,
    copy,
  });
  const cover = await generateComicCoverImage({
    prompt: coverPrompt,
    itemName,
    category,
    story: finalStory,
    copy,
  });

  return NextResponse.json({
    itemName,
    category,
    title,
    story: finalStory,
    copy,
    coverPrompt,
    coverImageUrl: cover.coverImageUrl,
    coverProvider: cover.provider,
    visionProvider: vision.provider,
    imageDescription: vision.draft.description,
    condition:
      String(body.condition ?? "").trim() ||
      vision.draft.condition ||
      "保存完整，细节待补充",
    message:
      vision.provider === "ark-vision" && cover.provider === "ark-seedream"
        ? "AI 已理解图片、生成笔记初稿，并调用生图模型生成漫画封面。"
        : "AI 已生成笔记初稿；部分模型暂不可用时已使用本地兜底。",
    warning: [vision.error, cover.error].filter(Boolean).join("；") || undefined,
  });
}

function inferName(category: string) {
  const names: Record<string, string> = {
    胶片相机: "一台旧胶片相机",
    腕表: "一块旧腕表",
    茶器: "一只旧茶器",
    旧书: "一本旧书",
    饰品: "一件旧饰品",
    玩具: "一个旧玩具",
    未分类: "一件旧物",
  };
  return names[category] ?? "一件旧物";
}

function makeTitle(itemName: string, category: string, story: string) {
  if (story.includes("雨")) {
    return `${itemName}把雨声留了下来`;
  }
  if (story.includes("外公") || story.includes("奶奶")) {
    return `${itemName}里的旧日家人`;
  }
  const titles: Record<string, string> = {
    胶片相机: `${itemName}还在等下一次快门`,
    腕表: `${itemName}比日子慢一点`,
    茶器: `${itemName}盛着安静的光`,
    旧书: `${itemName}替某个下午折了页`,
    饰品: `${itemName}有被佩戴过的温度`,
    玩具: `${itemName}还记得小时候`,
  };
  return titles[category] ?? `${itemName}的下一段故事`;
}

function makeCopy(itemName: string, category: string, story: string) {
  const detail = story
    ? `它被记住的理由，是那段关于“${story.slice(0, 34)}${story.length > 34 ? "..." : ""}”的故事。`
    : "它的来处还留着空白，像一页等人续写的旧手帐。";
  return `${itemName}不是崭新的${category === "未分类" ? "物件" : category}，却有被时间摸过的纹理。${detail}如果它去到下一个人手里，希望新的日常也能轻轻接住它。`;
}
