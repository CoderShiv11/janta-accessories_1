import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/utils/supabase/config";

function sanitizeNextPath(rawNext: string | null): string {
  if (
    !rawNext ||
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.includes("\\") ||
    /[\u0000-\u001f]/.test(rawNext)
  ) {
    return "/admin";
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeNextPath(searchParams.get("next"));

  const cfg = getSupabasePublicConfig();
  if (!cfg) {
    return NextResponse.redirect(`${origin}/admin/login?error=config`);
  }

  const redirectSuccess = NextResponse.redirect(`${origin}${next}`);

  try {
    const supabase = createServerClient(cfg.url, cfg.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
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
            redirectSuccess.cookies.set(name, value, sessionOpts);
          });
        },
      },
    });

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return redirectSuccess;
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        return redirectSuccess;
      }
    }
  } catch {
    // Fall through to error redirect
  }

  return NextResponse.redirect(`${origin}/admin/login?error=auth_callback`);
}
