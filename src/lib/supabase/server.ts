import { createClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";
import { isAuthDisabled } from "@/lib/auth-mode";

export function createSupabaseAdminClient() {
  if (isAuthDisabled()) {
    return null;
  }

  return createSupabaseServiceClient();
}

export function createSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey) {
    return null;
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getAuthenticatedUser(request: Request) {
  const admin = createSupabaseAdminClient();
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!admin || !token) {
    return { admin, user: null };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return { admin, user: null };
  }

  await ensureProfile(data.user);
  return { admin, user: data.user };
}

export async function ensureProfile(user: User) {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return;
  }

  const metadata = user.user_metadata ?? {};
  const emailHandle = user.email?.split("@")[0] ?? user.id.slice(0, 8);
  const name =
    typeof metadata.name === "string" && metadata.name.trim()
      ? metadata.name.trim()
      : emailHandle;
  const handle =
    typeof metadata.handle === "string" && metadata.handle.trim()
      ? metadata.handle.trim().replace(/^@/, "").toLowerCase()
      : emailHandle.toLowerCase();

  await admin.from("profiles").upsert(
    {
      id: user.id,
      name,
      handle,
      bio: "刚来到忆青集，正在整理自己的旧物故事。",
      avatar_url: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
    },
    { onConflict: "id" },
  );
}
