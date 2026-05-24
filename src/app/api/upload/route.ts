import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { isAuthDisabled } from "@/lib/auth-mode";
import {
  createSupabaseServiceClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const { admin, user } = await getAuthenticatedUser(request);
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "IMAGE_ONLY" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
  }

  const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "");
  const filename = `${Date.now()}-${crypto.randomUUID()}.${
    extension || "jpg"
  }`;

  if (isAuthDisabled()) {
    const service = createSupabaseServiceClient();
    if (service) {
      return uploadToSupabaseStorage(service, DEFAULT_USER_ID, filename, file);
    }
  }

  if (admin) {
    if (!user) {
      return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    }

    return uploadToSupabaseStorage(admin, user.id, filename, file);
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const bytes = await file.arrayBuffer();
  await writeFile(path.join(uploadDir, filename), Buffer.from(bytes));

  return NextResponse.json({ url: `/uploads/${filename}` }, { status: 201 });
}

async function uploadToSupabaseStorage(
  client: ReturnType<typeof createSupabaseServiceClient>,
  ownerId: string,
  filename: string,
  file: File,
) {
  if (!client) {
    return NextResponse.json(
      { error: "SUPABASE_STORAGE_NOT_CONFIGURED" },
      { status: 500 },
    );
  }

  const bucket = "item-images";
  const { data: buckets } = await client.storage.listBuckets();
  if (!buckets?.some((item) => item.name === bucket)) {
    await client.storage.createBucket(bucket, { public: true });
  }

  const storagePath = `${ownerId}/${filename}`;
  const { error } = await client.storage
    .from(bucket)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
  return NextResponse.json({ url: data.publicUrl }, { status: 201 });
}
