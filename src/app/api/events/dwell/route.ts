import { NextResponse } from "next/server";
import { DWELL_THRESHOLD_MS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  const noteId = String(body.noteId ?? "").trim();
  const itemCategory = String(body.itemCategory ?? "").trim();
  const durationMs = Number(body.durationMs ?? 0);

  if (!noteId || !itemCategory || !Number.isFinite(durationMs)) {
    return NextResponse.json(
      { error: "DWELL_FIELDS_REQUIRED" },
      { status: 400 },
    );
  }

  const triggeredRecommendation = durationMs >= DWELL_THRESHOLD_MS;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data } = triggeredRecommendation
      ? await admin
          .from("recommendation_items")
          .select("id, category, title, price, image_url, source_url, reason")
          .eq("category", itemCategory)
          .limit(3)
      : { data: [] };

    return NextResponse.json({
      triggeredRecommendation,
      thresholdMs: DWELL_THRESHOLD_MS,
      recommendations: (data ?? []).map((item) => ({
        id: item.id,
        category: item.category,
        title: item.title,
        price: item.price,
        imageUrl: item.image_url,
        sourceUrl: item.source_url,
        reason: item.reason,
      })),
    });
  }

  const recommendations = triggeredRecommendation
    ? await prisma.recommendationItem.findMany({
        where: { category: itemCategory },
        take: 3,
        orderBy: { createdAt: "asc" },
      })
    : [];

  return NextResponse.json({
    triggeredRecommendation,
    thresholdMs: DWELL_THRESHOLD_MS,
    recommendations,
  });
}
