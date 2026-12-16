import {
  AnalyticsData,
  AppearanceSettings,
  ClickEvent,
  LinkItem,
  PlatformType,
  ShopProfile,
  SmartLinkStore,
} from "@/types";
import { createDefaultStore } from "./defaults";
import { THEME_PRESETS } from "./themes";
import { validateLinkUrl } from "./url";

export const STORE_STORAGE_KEY = "janta_accessories_smart_links_v1";
export const ADMIN_SESSION_KEY = "janta_accessories_admin_session_v1";

const VALID_PLATFORMS = new Set<PlatformType>([
  "whatsapp",
  "instagram",
  "facebook",
  "youtube",
  "google-reviews",
  "google-maps",
  "website",
  "telegram",
  "phone",
  "email",
  "twitter",
  "linkedin",
  "custom",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function sanitizeProfile(raw: unknown, fallback: ShopProfile): ShopProfile {
  if (!isRecord(raw)) return fallback;
  return {
    id: asString(raw.id, fallback.id),
    shopName: asString(raw.shopName, fallback.shopName),
    username: asString(raw.username, fallback.username),
    tagline: asString(raw.tagline, fallback.tagline),
    description: asString(raw.description, fallback.description),
    address: asString(raw.address, fallback.address),
    profileImage: asString(raw.profileImage, fallback.profileImage),
    coverImage: asString(raw.coverImage, fallback.coverImage),
    showCoverImage: asBoolean(raw.showCoverImage, fallback.showCoverImage),
    phone: asString(raw.phone, fallback.phone),
    whatsappNumber: asString(raw.whatsappNumber, fallback.whatsappNumber),
    email: asString(raw.email, fallback.email),
    instagramUsername: asString(raw.instagramUsername, fallback.instagramUsername),
    businessHours: asString(raw.businessHours, fallback.businessHours),
    category: asString(raw.category, fallback.category),
    verifiedBadge: asBoolean(raw.verifiedBadge, fallback.verifiedBadge),
    isPublished: asBoolean(raw.isPublished, fallback.isPublished),
  };
}

function sanitizeLinks(raw: unknown, fallback: LinkItem[]): LinkItem[] {
  if (!Array.isArray(raw)) return fallback;

  const seenTitles = new Set<string>();
  const sanitized: LinkItem[] = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;

    const id = asString(item.id, `link-${i}-${Date.now()}`);
    let title = asString(item.title, "").trim();
    const rawUrl = asString(item.url, "").trim();
    const urlCheck = validateLinkUrl(rawUrl);

    if (!title || !urlCheck.valid) continue;

    // Enforce unique link titles safely on load/import
    const lowerTitle = title.toLowerCase();
    if (seenTitles.has(lowerTitle)) {
      let suffix = 2;
      while (seenTitles.has(`${lowerTitle} (${suffix})`)) {
        suffix++;
      }
      title = `${title} (${suffix})`;
    }
    seenTitles.add(title.toLowerCase());

    const rawPlatform = asString(item.platform, "custom") as PlatformType;
    const platform: PlatformType = VALID_PLATFORMS.has(rawPlatform)
      ? rawPlatform
      : "custom";

    sanitized.push({
      id,
      profileId: asString(item.profileId, "default-profile"),
      title,
      url: urlCheck.normalized,
      platform,
      icon: asString(item.icon, platform),
      description: asString(item.description, ""),
      enabled: asBoolean(item.enabled, true),
      order: asNumber(item.order, sanitized.length),
      customBgColor:
        typeof item.customBgColor === "string" && item.customBgColor.trim()
          ? item.customBgColor
          : undefined,
      customTextColor:
        typeof item.customTextColor === "string" && item.customTextColor.trim()
          ? item.customTextColor
          : undefined,
      featured: asBoolean(item.featured, false),
      createdAt: asString(item.createdAt, new Date().toISOString()),
      updatedAt: asString(item.updatedAt, new Date().toISOString()),
    });
  }

  return sanitized
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx }));
}

function sanitizeAppearance(
  raw: unknown,
  fallback: AppearanceSettings
): AppearanceSettings {
  if (!isRecord(raw)) return fallback;

  const validThemeIds = new Set(THEME_PRESETS.map((t) => t.id));
  const themeId = validThemeIds.has(raw.themeId as AppearanceSettings["themeId"])
    ? (raw.themeId as AppearanceSettings["themeId"])
    : fallback.themeId;

  const bgType =
    raw.backgroundType === "solid" ||
    raw.backgroundType === "gradient" ||
    raw.backgroundType === "image"
      ? raw.backgroundType
      : fallback.backgroundType;

  const radius =
    raw.buttonRadius === "none" ||
    raw.buttonRadius === "sm" ||
    raw.buttonRadius === "md" ||
    raw.buttonRadius === "lg" ||
    raw.buttonRadius === "full"
      ? raw.buttonRadius
      : fallback.buttonRadius;

  const shadow =
    raw.buttonShadow === "none" ||
    raw.buttonShadow === "soft" ||
    raw.buttonShadow === "medium" ||
    raw.buttonShadow === "glow" ||
    raw.buttonShadow === "hard"
      ? raw.buttonShadow
      : fallback.buttonShadow;

  const font =
    raw.fontStyle === "sans" ||
    raw.fontStyle === "jakarta" ||
    raw.fontStyle === "playfair" ||
    raw.fontStyle === "space" ||
    raw.fontStyle === "mono"
      ? raw.fontStyle
      : fallback.fontStyle;

  const shape =
    raw.profileShape === "circle" ||
    raw.profileShape === "rounded" ||
    raw.profileShape === "square"
      ? raw.profileShape
      : fallback.profileShape;

  const anim =
    raw.animationStyle === "none" ||
    raw.animationStyle === "fade" ||
    raw.animationStyle === "slide" ||
    raw.animationStyle === "pop"
      ? raw.animationStyle
      : fallback.animationStyle;

  return {
    themeId,
    backgroundType: bgType,
    backgroundColor: asString(raw.backgroundColor, fallback.backgroundColor),
    backgroundGradient: asString(raw.backgroundGradient, fallback.backgroundGradient),
    backgroundImage: asString(raw.backgroundImage, fallback.backgroundImage),
    backgroundOverlayOpacity: Math.min(
      0.95,
      Math.max(0, asNumber(raw.backgroundOverlayOpacity, fallback.backgroundOverlayOpacity))
    ),
    buttonBgColor: asString(raw.buttonBgColor, fallback.buttonBgColor),
    buttonTextColor: asString(raw.buttonTextColor, fallback.buttonTextColor),
    buttonBorderColor: asString(raw.buttonBorderColor, fallback.buttonBorderColor),
    buttonRadius: radius,
    buttonShadow: shadow,
    textColor: asString(raw.textColor, fallback.textColor),
    mutedTextColor: asString(raw.mutedTextColor, fallback.mutedTextColor),
    accentColor: asString(raw.accentColor, fallback.accentColor),
    cardBgColor: asString(raw.cardBgColor, fallback.cardBgColor),
    fontStyle: font,
    profileShape: shape,
    animationStyle: anim,
  };
}

function sanitizeAnalytics(raw: unknown, fallback: AnalyticsData): AnalyticsData {
  if (!isRecord(raw)) return fallback;

  const clicksByLink: Record<string, number> = {};
  if (isRecord(raw.clicksByLink)) {
    for (const [k, v] of Object.entries(raw.clicksByLink)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        clicksByLink[k] = Math.floor(v);
      }
    }
  }

  const history: ClickEvent[] = [];
  if (Array.isArray(raw.history)) {
    for (const item of raw.history.slice(0, 100)) {
      if (!isRecord(item)) continue;
      const rawPlatform = asString(item.platform, "custom") as PlatformType;
      history.push({
        id: asString(item.id, `evt-${history.length}`),
        linkId: asString(item.linkId, ""),
        linkTitle: asString(item.linkTitle, "Link"),
        platform: VALID_PLATFORMS.has(rawPlatform) ? rawPlatform : "custom",
        timestamp: asString(item.timestamp, new Date().toISOString()),
      });
    }
  }

  return {
    totalClicks: Math.max(0, Math.floor(asNumber(raw.totalClicks, fallback.totalClicks))),
    clicksByLink,
    history,
  };
}

export function sanitizeStoreData(raw: unknown): SmartLinkStore {
  const defaults = createDefaultStore();
  if (!isRecord(raw)) return defaults;

  const settingsRecord = isRecord(raw.settings) ? raw.settings : {};
  const adminPassword = asString(
    settingsRecord.adminPassword,
    defaults.settings.adminPassword
  );

  return {
    version: 1,
    profile: sanitizeProfile(raw.profile, defaults.profile),
    links: sanitizeLinks(raw.links, defaults.links),
    appearance: sanitizeAppearance(raw.appearance, defaults.appearance),
    analytics: sanitizeAnalytics(raw.analytics, defaults.analytics),
    settings: {
      adminPassword: adminPassword.trim() ? adminPassword : defaults.settings.adminPassword,
    },
  };
}

export function loadStoreFromStorage(): {
  store: SmartLinkStore;
  recoveredFromCorruption: boolean;
} {
  if (typeof window === "undefined") {
    return { store: createDefaultStore(), recoveredFromCorruption: false };
  }

  try {
    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) {
      const defaults = createDefaultStore();
      saveStoreToStorage(defaults);
      return { store: defaults, recoveredFromCorruption: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      throw new Error("Invalid store shape");
    }

    const sanitized = sanitizeStoreData(parsed);
    return { store: sanitized, recoveredFromCorruption: false };
  } catch {
    const defaults = createDefaultStore();
    saveStoreToStorage(defaults);
    return { store: defaults, recoveredFromCorruption: true };
  }
}

export function saveStoreToStorage(store: SmartLinkStore): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function validateAndParseImportJson(jsonText: string): {
  ok: true;
  store: SmartLinkStore;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!isRecord(parsed)) {
      return { ok: false, error: "Invalid JSON structure: expected an object." };
    }
    if (!isRecord(parsed.profile) && !Array.isArray(parsed.links)) {
      return {
        ok: false,
        error: "Backup file is missing required profile or links data.",
      };
    }
    const sanitized = sanitizeStoreData(parsed);
    return { ok: true, store: sanitized };
  } catch {
    return { ok: false, error: "Could not parse JSON file. Please verify the file format." };
  }
}
