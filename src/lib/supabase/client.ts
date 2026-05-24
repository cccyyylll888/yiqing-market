import { createClient } from "@supabase/supabase-js";
import { isAuthDisabled } from "@/lib/auth-mode";

export function createBrowserSupabaseClient() {
  if (isAuthDisabled()) {
    return null;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !publishableKey) {
    return null;
  }

  return createClient(url, publishableKey);
}
