import { createBrowserClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { requireSupabasePublicConfig } from "./config";

function readBrowserCookies(): { name: string; value: string }[] {
  if (typeof document === "undefined" || !document.cookie) {
    return [];
  }
  return document.cookie
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const eqIdx = part.indexOf("=");
      if (eqIdx === -1) {
        return { name: decodeURIComponent(part), value: "" };
      }
      const name = decodeURIComponent(part.slice(0, eqIdx).trim());
      const value = decodeURIComponent(part.slice(eqIdx + 1).trim());
      return { name, value };
    });
}

function writeBrowserSessionCookie(
  name: string,
  value: string,
  options: CookieOptions
) {
  if (typeof document === "undefined") return;

  const segments = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  segments.push(`Path=${options.path || "/"}`);

  if (options.domain) {
    segments.push(`Domain=${options.domain}`);
  }
  if (options.sameSite) {
    const sameSite =
      typeof options.sameSite === "boolean"
        ? options.sameSite
          ? "Strict"
          : "Lax"
        : options.sameSite;
    segments.push(`SameSite=${sameSite}`);
  } else {
    segments.push("SameSite=Lax");
  }

  if (options.secure || window.location.protocol === "https:") {
    segments.push("Secure");
  }

  // Only include Max-Age=0 when clearing/signing out; omit Max-Age/Expires otherwise
  // so auth cookies act as browser-session cookies and require fresh sign-in after browser close.
  if (options.maxAge === 0) {
    segments.push("Max-Age=0");
  }

  document.cookie = segments.join("; ");
}

export function createClient() {
  const { url, anonKey } = requireSupabasePublicConfig();
  return createBrowserClient(url, anonKey, {
    cookies: {
      getAll() {
        return readBrowserCookies();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          writeBrowserSessionCookie(name, value, options);
        });
      },
    },
  });
}
