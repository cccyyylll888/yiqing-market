import { NextResponse } from "next/server";
import { DWELL_THRESHOLD_MS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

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
