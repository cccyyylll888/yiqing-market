import { NextResponse } from "next/server";
import { generateComicCoverImage } from "@/lib/ark-image";
import { makeComicPrompt } from "@/lib/comic-cover";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  const imageUrl = String(body.imageUrl ?? "").trim();
  const itemName = String(body.itemName ?? "").trim();
  const category = String(body.category ?? "未分类").trim() || "未分类";
  const story = String(body.story ?? "").trim();
  const copy = String(body.copy ?? "").trim();

  if (!imageUrl) {
    return NextResponse.json(
      {
        error: "IMAGE_REQUIRED",
        message: "请先上传真实物件图片，再生成漫画封面。",
      },
      { status: 400 },
    );
  }

  const coverPrompt = makeComicPrompt({ itemName, category, story, copy });
  const cover = await generateComicCoverImage({
    prompt: coverPrompt,
    itemName,
    category,
    story,
    copy,
  });

  return NextResponse.json({
    coverPrompt,
    coverImageUrl: cover.coverImageUrl,
    provider: cover.provider,
    message:
      cover.provider === "ark-seedream"
        ? "已调用生图模型生成漫画封面。"
        : "生图模型暂不可用，已使用本地漫画预览图。",
    warning: cover.error,
  });
}
