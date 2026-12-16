import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AnalyticsData,
  AnimationStyle,
  AppearanceSettings,
  BackgroundType,
  ButtonRadius,
  ButtonShadow,
  ClickEvent,
  FontStyle,
  LinkItem,
  PlatformType,
  ProfileShape,
  ShopProfile,
  ThemeId,
} from "@/types";
import { THEME_PRESETS } from "./themes";
import { getSupabasePublicConfig } from "@/utils/supabase/config";
import { createClient } from "@/utils/supabase/server";

const DEFAULT_THEME =
  THEME_PRESETS.find((t) => t.id === "dark-premium")?.settings ??
  THEME_PRESETS[0].settings;

interface DbProfileRow {
  id: string;
  shop_name: string;
  username: string;
  tagline: string;
  description: string;
  address: string;
  profile_image: string;
  cover_image: string;
  show_cover_image: boolean;
  phone: string;
  whatsapp_number: string;
  email: string;
  instagram_username: string;
  business_hours: string;
  category: string;
  verified_badge: boolean;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

interface DbLinkRow {
  id: string;
  profile_id: string;
  title: string;
  url: string;
  description: string;
  platform: string;
  icon: string;
  is_active: boolean;
  display_order: number;
  featured: boolean;
  custom_bg_color: string | null;
  custom_text_color: string | null;
  created_at: string;
  updated_at: string;
}

interface DbAppearanceRow {
  id: string;
  profile_id: string;
  theme: string;
  background_type: string;
  background_color: string;
  background_gradient: string;
  background_image: string;
  background_overlay_opacity: number;
  button_color: string;
  button_text_color: string;
  button_border_color: string;
  text_color: string;
  muted_text_color: string;
  accent_color: string;
  card_bg_color: string;
  button_style: string;
  button_radius: string;
  button_shadow: string;
  font_style: string;
  profile_shape: string;
  animation_style: string;
}

interface DbClickRow {
  id: string;
  link_id: string;
  clicked_at: string;
}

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

function mapProfile(row: DbProfileRow): ShopProfile {
  return {
    id: row.id,
    shopName: row.shop_name,
    username: row.username,
    tagline: row.tagline,
    description: row.description,
    address: row.address,
    profileImage: row.profile_image,
    coverImage: row.cover_image,
    showCoverImage: row.show_cover_image,
    phone: row.phone,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    instagramUsername: row.instagram_username,
    businessHours: row.business_hours,
    category: row.category,
    verifiedBadge: row.verified_badge,
    isPublished: row.is_published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLink(row: DbLinkRow): LinkItem {
  const platform = VALID_PLATFORMS.has(row.platform as PlatformType)
    ? (row.platform as PlatformType)
    : "custom";

  return {
    id: row.id,
    profileId: row.profile_id,
    title: row.title,
    url: row.url,
    platform,
    icon: row.icon || platform,
    description: row.description ?? "",
    enabled: row.is_active,
    order: row.display_order,
    featured: row.featured,
    customBgColor: row.custom_bg_color ?? undefined,
    customTextColor: row.custom_text_color ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAppearance(row: DbAppearanceRow | null, profileId: string): AppearanceSettings {
  if (!row) {
    return { ...DEFAULT_THEME, profileId };
  }
  const validThemes = new Set(THEME_PRESETS.map((t) => t.id));
  return {
    id: row.id,
    profileId: row.profile_id,
    themeId: validThemes.has(row.theme as ThemeId)
      ? (row.theme as ThemeId)
      : DEFAULT_THEME.themeId,
    backgroundType: (["solid", "gradient", "image"].includes(row.background_type)
      ? row.background_type
      : DEFAULT_THEME.backgroundType) as BackgroundType,
    backgroundColor: row.background_color || DEFAULT_THEME.backgroundColor,
    backgroundGradient: row.background_gradient || DEFAULT_THEME.backgroundGradient,
    backgroundImage: row.background_image || "",
    backgroundOverlayOpacity: Number(row.background_overlay_opacity ?? DEFAULT_THEME.backgroundOverlayOpacity),
    buttonBgColor: row.button_color || DEFAULT_THEME.buttonBgColor,
    buttonTextColor: row.button_text_color || DEFAULT_THEME.buttonTextColor,
    buttonBorderColor: row.button_border_color || DEFAULT_THEME.buttonBorderColor,
    buttonRadius: (["none", "sm", "md", "lg", "full"].includes(row.button_radius)
      ? row.button_radius
      : DEFAULT_THEME.buttonRadius) as ButtonRadius,
    buttonShadow: (["none", "soft", "medium", "glow", "hard"].includes(row.button_shadow)
      ? row.button_shadow
      : DEFAULT_THEME.buttonShadow) as ButtonShadow,
    textColor: row.text_color || DEFAULT_THEME.textColor,
    mutedTextColor: row.muted_text_color || DEFAULT_THEME.mutedTextColor,
    accentColor: row.accent_color || DEFAULT_THEME.accentColor,
    cardBgColor: row.card_bg_color || DEFAULT_THEME.cardBgColor,
    fontStyle: (["sans", "jakarta", "playfair", "space", "mono"].includes(row.font_style)
      ? row.font_style
      : DEFAULT_THEME.fontStyle) as FontStyle,
    profileShape: (["circle", "rounded", "square"].includes(row.profile_shape)
      ? row.profile_shape
      : DEFAULT_THEME.profileShape) as ProfileShape,
    animationStyle: (["none", "fade", "slide", "pop"].includes(row.animation_style)
      ? row.animation_style
      : DEFAULT_THEME.animationStyle) as AnimationStyle,
  };
}

export type PublicShopResult =
  | {
      status: "ok";
      profile: ShopProfile;
      links: LinkItem[];
      appearance: AppearanceSettings;
    }
  | { status: "unconfigured"; error: string }
  | { status: "empty" }
  | { status: "error"; error: string };

export async function getPublicShopData(): Promise<PublicShopResult> {
  if (!getSupabasePublicConfig()) {
    return {
      status: "unconfigured",
      error:
        "Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  try {
    const supabase = await createClient();

    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle<DbProfileRow>();

    if (profileError) {
      return { status: "error", error: profileError.message };
    }

    if (!profileRow) {
      return { status: "empty" };
    }

    const [{ data: linkRows, error: linksError }, { data: appearanceRow, error: appError }] =
      await Promise.all([
        supabase
          .from("links")
          .select("*")
          .eq("profile_id", profileRow.id)
          .eq("is_active", true)
          .order("display_order", { ascending: true })
          .returns<DbLinkRow[]>(),
        supabase
          .from("appearance")
          .select("*")
          .eq("profile_id", profileRow.id)
          .maybeSingle<DbAppearanceRow>(),
      ]);

    if (linksError) {
      return { status: "error", error: linksError.message };
    }
    if (appError) {
      return { status: "error", error: appError.message };
    }

    return {
      status: "ok",
      profile: mapProfile(profileRow),
      links: (linkRows ?? []).map(mapLink),
      appearance: mapAppearance(appearanceRow, profileRow.id),
    };
  } catch (err) {
    return {
      status: "error",
      error: err instanceof Error ? err.message : "Failed to load shop data.",
    };
  }
}

export async function getAdminDashboardData(supabase: SupabaseClient): Promise<{
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
  analytics: AnalyticsData;
}> {
  let { data: profileRow, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle<DbProfileRow>();

  if (profileError) {
    throw new Error(`Failed to fetch profile: ${profileError.message}`);
  }

  // Ensure initial profile exists if admin logs in before running seed migration
  if (!profileRow) {
    const { data: insertedProfile, error: insertError } = await supabase
      .from("profiles")
      .insert({
        shop_name: "Janta Accessories",
        username: "jantaaccessories",
        tagline: "Mobile Accessories | Gadgets | Best Service",
        description:
          "Your one-stop destination in Phaltan for premium mobile cases, tempered glass, fast chargers, smartwatches, earbuds & expert accessory support.",
        address:
          "Lakdi Chowk, Ring Rd, Near Juice Farm, Hadco Colony, Phaltan, Maharashtra 415523, India.",
        profile_image: "/images/janta-avatar.svg",
        cover_image: "/images/janta-cover.svg",
        show_cover_image: true,
        phone: "+91 98765 43210",
        whatsapp_number: "+91 98765 43210",
        email: "contact@jantaaccessories.in",
        instagram_username: "jantaaccessories",
        business_hours: "Mon – Sun: 10:00 AM – 9:30 PM",
        category: "Mobile Accessories & Gadgets",
        verified_badge: true,
        is_published: true,
      })
      .select("*")
      .single<DbProfileRow>();

    if (insertError || !insertedProfile) {
      throw new Error(
        `Failed to initialize shop profile: ${insertError?.message ?? "Unknown error"}`
      );
    }
    profileRow = insertedProfile;
  }

  const [{ data: linkRows, error: linksError }, { data: appearanceRow, error: appError }] =
    await Promise.all([
      supabase
        .from("links")
        .select("*")
        .eq("profile_id", profileRow.id)
        .order("display_order", { ascending: true })
        .returns<DbLinkRow[]>(),
      supabase
        .from("appearance")
        .select("*")
        .eq("profile_id", profileRow.id)
        .maybeSingle<DbAppearanceRow>(),
    ]);

  if (linksError) {
    throw new Error(`Failed to fetch links: ${linksError.message}`);
  }
  if (appError) {
    throw new Error(`Failed to fetch appearance: ${appError.message}`);
  }

  let ensuredAppearanceRow = appearanceRow;
  if (!ensuredAppearanceRow) {
    const { data: createdApp, error: createAppError } = await supabase
      .from("appearance")
      .insert({
        profile_id: profileRow.id,
        theme: DEFAULT_THEME.themeId,
        background_type: DEFAULT_THEME.backgroundType,
        background_color: DEFAULT_THEME.backgroundColor,
        background_gradient: DEFAULT_THEME.backgroundGradient,
        background_image: DEFAULT_THEME.backgroundImage,
        background_overlay_opacity: DEFAULT_THEME.backgroundOverlayOpacity,
        button_color: DEFAULT_THEME.buttonBgColor,
        button_text_color: DEFAULT_THEME.buttonTextColor,
        button_border_color: DEFAULT_THEME.buttonBorderColor,
        text_color: DEFAULT_THEME.textColor,
        muted_text_color: DEFAULT_THEME.mutedTextColor,
        accent_color: DEFAULT_THEME.accentColor,
        card_bg_color: DEFAULT_THEME.cardBgColor,
        button_style: DEFAULT_THEME.buttonRadius,
        button_radius: DEFAULT_THEME.buttonRadius,
        button_shadow: DEFAULT_THEME.buttonShadow,
        font_style: DEFAULT_THEME.fontStyle,
        profile_shape: DEFAULT_THEME.profileShape,
        animation_style: DEFAULT_THEME.animationStyle,
      })
      .select("*")
      .single<DbAppearanceRow>();

    if (!createAppError && createdApp) {
      ensuredAppearanceRow = createdApp;
    }
  }

  const links = (linkRows ?? []).map(mapLink);
  const linkIds = links.map((l) => l.id);
  const linkLookup = new Map(links.map((l) => [l.id, l]));

  let analytics: AnalyticsData = {
    totalClicks: 0,
    clicksByLink: {},
    history: [],
  };

  if (linkIds.length > 0) {
    const [{ data: allClickRows, error: clicksError }] = await Promise.all([
      supabase
        .from("link_clicks")
        .select("id, link_id, clicked_at")
        .in("link_id", linkIds)
        .order("clicked_at", { ascending: false })
        .limit(5000)
        .returns<DbClickRow[]>(),
    ]);

    if (clicksError) {
      throw new Error(`Failed to load click analytics: ${clicksError.message}`);
    }

    const rows = allClickRows ?? [];
    const clicksByLink: Record<string, number> = {};
    for (const r of rows) {
      clicksByLink[r.link_id] = (clicksByLink[r.link_id] ?? 0) + 1;
    }

    const history: ClickEvent[] = rows.slice(0, 50).map((r) => {
      const link = linkLookup.get(r.link_id);
      return {
        id: r.id,
        linkId: r.link_id,
        linkTitle: link?.title ?? "Link",
        platform: link?.platform ?? "custom",
        timestamp: r.clicked_at,
      };
    });

    analytics = {
      totalClicks: rows.length,
      clicksByLink,
      history,
    };
  }

  return {
    profile: mapProfile(profileRow),
    links,
    appearance: mapAppearance(ensuredAppearanceRow, profileRow.id),
    analytics,
  };
}
