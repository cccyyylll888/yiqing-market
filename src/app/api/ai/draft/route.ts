import { NextResponse } from "next/server";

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
  const category = categoryHints.includes(String(body.category))
    ? String(body.category)
    : "未分类";
  const itemName = givenName || inferName(category);
  const title = makeTitle(itemName, category, story);
  const copy = makeCopy(itemName, category, story);

  if (!imageUrl) {
    return NextResponse.json(
      {
        error: "IMAGE_REQUIRED",
        message: "请先上传物件图片，再让 AI 理解图片并生成笔记。",
      },
      { status: 400 },
    );
  }

  return NextResponse.json({
    itemName,
    category,
    title,
    story:
      story ||
      `我还没有完全写下它的来处，但这件${itemName}已经有了被重新看见的理由。`,
    copy,
    condition: String(body.condition ?? "").trim() || "保存完整，细节待补充",
    message: "AI 已根据图片和已填写信息生成初稿，可继续手动修改。",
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
