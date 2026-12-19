import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabasePublicConfig } from "./config";

export async function createClient() {
  const { url, anonKey } = requireSupabasePublicConfig();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            const sessionOpts =
              options.maxAge === 0
                ? options
                : (() => {
                    const copy = { ...options };
                    delete copy.maxAge;
                    delete copy.expires;
                    return copy;
                  })();
            cookieStore.set(name, value, sessionOpts);
          });
        } catch {
          // Called from a Server Component where setting cookies is a no-op;
          // middleware handles session cookie refreshes.
        }
      },
    },
  });
}

export function createPublicClient() {
  const { url, anonKey } = requireSupabasePublicConfig();
  return createSupabaseClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function createServiceRoleClient() {
  const { url } = requireSupabasePublicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceKey || /your|example|placeholder/i.test(serviceKey)) {
    return null;
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
