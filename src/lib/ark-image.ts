import { makeComicCoverImage } from "@/lib/comic-cover";

type GenerateComicCoverInput = {
  prompt: string;
  itemName?: string;
  category?: string;
  story?: string;
  copy?: string;
};

type ArkImageResponse = {
  data?: Array<{
    url?: string;
    b64_json?: string;
  }>;
  error?: {
    message?: string;
  };
};

export type ComicCoverResult = {
  coverImageUrl: string;
  provider: "ark-seedream" | "local-preview";
  error?: string;
};

const defaultEndpoint = "https://ark.cn-beijing.volces.com/api/v3/images/generations";
const defaultModel = "doubao-seedream-4-5-251128";

export async function generateComicCoverImage(
  input: GenerateComicCoverInput,
): Promise<ComicCoverResult> {
  const fallback = makeComicCoverImage(input);
  const apiKey = process.env.ARK_IMAGE_API_KEY;

  if (!apiKey) {
    return { coverImageUrl: fallback, provider: "local-preview" };
  }

  try {
    const response = await fetch(process.env.ARK_IMAGE_ENDPOINT || defaultEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.ARK_IMAGE_MODEL || defaultModel,
        prompt: input.prompt,
        sequential_image_generation: "disabled",
        response_format: "url",
        size: process.env.ARK_IMAGE_SIZE || "2K",
        stream: false,
        watermark: process.env.ARK_IMAGE_WATERMARK !== "false",
      }),
    });

    const data = (await response.json()) as ArkImageResponse;
    const url = data.data?.[0]?.url;
    const base64 = data.data?.[0]?.b64_json;

    if (response.ok && url) {
      return { coverImageUrl: url, provider: "ark-seedream" };
    }

    if (response.ok && base64) {
      return {
        coverImageUrl: `data:image/png;base64,${base64}`,
        provider: "ark-seedream",
      };
    }

    return {
      coverImageUrl: fallback,
      provider: "local-preview",
      error: data.error?.message ?? `ARK_IMAGE_REQUEST_FAILED_${response.status}`,
    };
  } catch (error) {
    return {
      coverImageUrl: fallback,
      provider: "local-preview",
      error: error instanceof Error ? error.message : "ARK_IMAGE_REQUEST_FAILED",
    };
  }
}
