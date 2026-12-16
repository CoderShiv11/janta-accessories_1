import { createBrowserClient } from "@supabase/ssr";
import { requireSupabasePublicConfig } from "./config";

export function createClient() {
  const { url, anonKey } = requireSupabasePublicConfig();
  return createBrowserClient(url, anonKey);
}
