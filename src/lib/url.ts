const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:", "tel:", "mailto:"]);

export function normalizeUrlInput(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Reject dangerous schemes immediately
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return trimmed;
  }

  // Allow mailto: and tel: as-is
  if (lower.startsWith("mailto:") || lower.startsWith("tel:")) {
    return trimmed;
  }

  // Prepend https:// if user entered a bare domain like instagram.com/example
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return trimmed;
}

export function validateLinkUrl(raw: string | null | undefined): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { valid: false, normalized: "", error: "URL is required." };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: "", error: "URL is required." };
  }

  const normalized = normalizeUrlInput(trimmed);

  try {
    const parsed = new URL(normalized);
    if (!ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) {
      return {
        valid: false,
        normalized,
        error: "Only http://, https://, tel:, and mailto: URLs are allowed.",
      };
    }

    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (!parsed.hostname || !parsed.hostname.includes("."))
    ) {
      // Allow localhost for local testing, otherwise require domain dot
      if (parsed.hostname !== "localhost") {
        return {
          valid: false,
          normalized,
          error: "Please enter a valid domain name (e.g., https://example.com).",
        };
      }
    }

    if (parsed.protocol === "tel:" && parsed.pathname.replace(/[^\d+]/g, "").length < 5) {
      return {
        valid: false,
        normalized,
        error: "Please enter a valid phone number after tel:.",
      };
    }

    if (parsed.protocol === "mailto:" && !parsed.pathname.includes("@")) {
      return {
        valid: false,
        normalized,
        error: "Please enter a valid email address after mailto:.",
      };
    }

    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized,
      error: "Please enter a valid URL (e.g., https://instagram.com/yourshop).",
    };
  }
}

export function getSafeExternalHref(raw: string | null | undefined): string {
  const result = validateLinkUrl(raw);
  return result.valid ? result.normalized : "#";
}

export function isHttpProtocol(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeImageSource(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }

  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  // Also allow URL-encoded SVG data URIs created internally
  if (/^data:image\/svg\+xml[,;]/i.test(trimmed) && !trimmed.toLowerCase().includes("<script")) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
