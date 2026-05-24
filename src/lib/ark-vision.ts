type VisionCategory =
  | "胶片相机"
  | "腕表"
  | "茶器"
  | "旧书"
  | "饰品"
  | "玩具"
  | "未分类";

export type VisionDraft = {
  itemName?: string;
  category?: VisionCategory;
  condition?: string;
  title?: string;
  story?: string;
  copy?: string;
  description?: string;
};

type ArkResponsesPayload = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      text?: string;
      type?: string;
    }>;
  }>;
  choices?: Array<{
    message?: {
      content?: string | Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
};

export type VisionResult = {
  provider: "ark-vision" | "local-fallback";
  draft: VisionDraft;
  rawText?: string;
  error?: string;
};

const endpoint = "https://ark.cn-beijing.volces.com/api/v3/responses";
const model = "doubao-seed-2-0-lite-260428";
const categories: VisionCategory[] = [
  "胶片相机",
  "腕表",
  "茶器",
  "旧书",
  "饰品",
  "玩具",
  "未分类",
];

export async function understandItemImage({
  imageUrl,
  story,
  itemName,
  category,
}: {
  imageUrl: string;
  story?: string;
  itemName?: string;
  category?: string;
}): Promise<VisionResult> {
  const fallback = makeFallbackDraft({ story, itemName, category });
  const apiKey = process.env.ARK_VISION_API_KEY;

  if (!apiKey || !isRemoteImageUrl(imageUrl)) {
    return {
      provider: "local-fallback",
      draft: fallback,
      error: !apiKey ? "ARK_VISION_API_KEY_MISSING" : "REMOTE_IMAGE_URL_REQUIRED",
    };
  }

  try {
    const response = await fetch(process.env.ARK_VISION_ENDPOINT || endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.ARK_VISION_MODEL || model,
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_image",
                image_url: imageUrl,
              },
              {
                type: "input_text",
                text: buildVisionPrompt({ story, itemName, category }),
              },
            ],
          },
        ],
      }),
    });

    const payload = (await response.json()) as ArkResponsesPayload;
    const rawText = extractText(payload);

    if (!response.ok || !rawText) {
      return {
        provider: "local-fallback",
        draft: fallback,
        rawText,
        error: payload.error?.message ?? `ARK_VISION_REQUEST_FAILED_${response.status}`,
      };
    }

    return {
      provider: "ark-vision",
      draft: normalizeDraft(parseJsonDraft(rawText), fallback),
      rawText,
    };
  } catch (error) {
    return {
      provider: "local-fallback",
      draft: fallback,
      error: error instanceof Error ? error.message : "ARK_VISION_REQUEST_FAILED",
    };
  }
}

function buildVisionPrompt({
  story,
  itemName,
  category,
}: {
  story?: string;
  itemName?: string;
  category?: string;
}) {
  return [
    "你是“忆青集”的图像理解与旧物笔记文案助手。请先观察图片中的主要物件，再结合用户已填写的信息生成发布初稿。",
    "只返回 JSON，不要 Markdown，不要解释。",
    `可选分类只能从这些值里选择：${categories.join("、")}。`,
    "JSON 字段：itemName, category, condition, title, story, copy, description。",
    "要求：itemName 简短准确；condition 描述可见的新旧/磨损/保存状态；title 有旧物手帐感；story 如果用户没有写，就根据图片生成一段温和但不虚构具体亲属姓名的故事；copy 是直接展示在图片下方的笔记文案，80 到 140 个中文字符。",
    `用户已填物件名：${itemName || "未填写"}`,
    `用户已选分类：${category || "未分类"}`,
    `用户故事：${story || "未填写"}`,
  ].join("\n");
}

function extractText(payload: ArkResponsesPayload) {
  if (payload.output_text) {
    return payload.output_text;
  }

  const outputText = payload.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => content.text)
    .filter(Boolean)
    .join("\n");
  if (outputText) {
    return outputText;
  }

  const choiceContent = payload.choices?.[0]?.message?.content;
  if (typeof choiceContent === "string") {
    return choiceContent;
  }
  if (Array.isArray(choiceContent)) {
    return choiceContent.map((item) => item.text).filter(Boolean).join("\n");
  }

  return "";
}

function parseJsonDraft(rawText: string): VisionDraft {
  const trimmed = rawText.trim();
  const jsonText =
    trimmed.match(/```json\s*([\s\S]*?)```/)?.[1] ??
    trimmed.match(/```\s*([\s\S]*?)```/)?.[1] ??
    trimmed.match(/\{[\s\S]*\}/)?.[0] ??
    trimmed;

  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    return {
      itemName: readString(parsed.itemName),
      category: readCategory(parsed.category),
      condition: readString(parsed.condition),
      title: readString(parsed.title),
      story: readString(parsed.story),
      copy: readString(parsed.copy),
      description: readString(parsed.description),
    };
  } catch {
    return { description: trimmed };
  }
}

function normalizeDraft(draft: VisionDraft, fallback: VisionDraft): VisionDraft {
  const itemName = draft.itemName || fallback.itemName;
  const category = draft.category || fallback.category;
  const story = draft.story || fallback.story;

  return {
    itemName,
    category,
    condition: draft.condition || fallback.condition,
    title: draft.title || `${itemName}的下一段故事`,
    story,
    copy:
      draft.copy ||
      fallback.copy ||
      `${itemName}带着被使用过的痕迹，也带着重新被看见的可能。希望它在下一段日常里，继续保存一点温柔的旧时光。`,
    description: draft.description || fallback.description,
  };
}

function makeFallbackDraft({
  story,
  itemName,
  category,
}: {
  story?: string;
  itemName?: string;
  category?: string;
}): VisionDraft {
  const safeCategory = readCategory(category) ?? "未分类";
  const safeName = itemName?.trim() || inferName(safeCategory);
  const safeStory =
    story?.trim() ||
    `我还没有完全写下它的来处，但这件${safeName}已经有了被重新看见的理由。`;

  return {
    itemName: safeName,
    category: safeCategory,
    condition: "保存完整，细节待补充",
    title: `${safeName}的下一段故事`,
    story: safeStory,
    copy: `${safeName}不是崭新的物件，却有被时间摸过的纹理。它的来处还留着空白，像一页等人续写的旧手帐。希望新的日常也能轻轻接住它。`,
  };
}

function inferName(category: VisionCategory) {
  const names: Record<VisionCategory, string> = {
    胶片相机: "一台旧胶片相机",
    腕表: "一块旧腕表",
    茶器: "一只旧茶器",
    旧书: "一本旧书",
    饰品: "一件旧饰品",
    玩具: "一个旧玩具",
    未分类: "一件旧物",
  };
  return names[category];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readCategory(value: unknown): VisionCategory | undefined {
  const text = readString(value);
  return categories.includes(text as VisionCategory)
    ? (text as VisionCategory)
    : undefined;
}

function isRemoteImageUrl(imageUrl: string) {
  return imageUrl.startsWith("http://") || imageUrl.startsWith("https://") || imageUrl.startsWith("data:");
}
