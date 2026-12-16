"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AdminAuthError, requireAdminUser } from "@/lib/auth-server";
import { isSafeImageSource, validateLinkUrl } from "@/lib/url";
import {
  AppearanceSettings,
  LinkInput,
  LinkItem,
  PlatformType,
  ShopProfile,
} from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; unauthorized?: boolean };

function handleAuthOrError(err: unknown): {
  ok: false;
  error: string;
  unauthorized?: boolean;
} {
  if (err instanceof AdminAuthError) {
    return { ok: false, error: err.message, unauthorized: true };
  }
  return {
    ok: false,
    error: err instanceof Error ? err.message : "Operation failed.",
  };
}

export async function updateProfileAction(
  profileId: string,
  partial: Partial<ShopProfile>
): Promise<ActionResult<ShopProfile>> {
  try {
    if (!UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid profile identifier." };
    }

    const { supabase } = await requireAdminUser();

    const updatePayload: Record<string, unknown> = {};

    if (partial.shopName !== undefined) {
      const name = partial.shopName.trim();
      if (!name) return { ok: false, error: "Shop name cannot be empty." };
      if (name.length > 120)
        return { ok: false, error: "Shop name must be 120 characters or fewer." };
      updatePayload.shop_name = name;
    }

    if (partial.username !== undefined) {
      const uname = partial.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
      if (!uname) return { ok: false, error: "Username cannot be empty." };
      updatePayload.username = uname;
    }

    if (partial.tagline !== undefined) {
      updatePayload.tagline = partial.tagline.trim().slice(0, 180);
    }
    if (partial.description !== undefined) {
      updatePayload.description = partial.description.trim().slice(0, 600);
    }
    if (partial.address !== undefined) {
      updatePayload.address = partial.address.trim().slice(0, 400);
    }
    if (partial.profileImage !== undefined) {
      const img = partial.profileImage.trim();
      if (img && !isSafeImageSource(img)) {
        return { ok: false, error: "Invalid profile image URL." };
      }
      updatePayload.profile_image = img;
    }
    if (partial.coverImage !== undefined) {
      const img = partial.coverImage.trim();
      if (img && !isSafeImageSource(img)) {
        return { ok: false, error: "Invalid cover image URL." };
      }
      updatePayload.cover_image = img;
    }
    if (partial.showCoverImage !== undefined) {
      updatePayload.show_cover_image = Boolean(partial.showCoverImage);
    }
    if (partial.phone !== undefined) {
      updatePayload.phone = partial.phone.trim().slice(0, 40);
    }
    if (partial.whatsappNumber !== undefined) {
      updatePayload.whatsapp_number = partial.whatsappNumber.trim().slice(0, 40);
    }
    if (partial.email !== undefined) {
      const em = partial.email.trim();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        return { ok: false, error: "Please enter a valid contact email." };
      }
      updatePayload.email = em;
    }
    if (partial.instagramUsername !== undefined) {
      updatePayload.instagram_username = partial.instagramUsername
        .trim()
        .replace(/^@/, "")
        .slice(0, 80);
    }
    if (partial.businessHours !== undefined) {
      updatePayload.business_hours = partial.businessHours.trim().slice(0, 120);
    }
    if (partial.category !== undefined) {
      updatePayload.category = partial.category.trim().slice(0, 100);
    }
    if (partial.verifiedBadge !== undefined) {
      updatePayload.verified_badge = Boolean(partial.verifiedBadge);
    }
    if (partial.isPublished !== undefined) {
      updatePayload.is_published = Boolean(partial.isPublished);
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", profileId)
      .select("*")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? "Could not update shop profile.",
      };
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return {
      ok: true,
      data: {
        id: data.id,
        shopName: data.shop_name,
        username: data.username,
        tagline: data.tagline,
        description: data.description,
        address: data.address,
        profileImage: data.profile_image,
        coverImage: data.cover_image,
        showCoverImage: data.show_cover_image,
        phone: data.phone,
        whatsappNumber: data.whatsapp_number,
        email: data.email,
        instagramUsername: data.instagram_username,
        businessHours: data.business_hours,
        category: data.category,
        verifiedBadge: data.verified_badge,
        isPublished: data.is_published,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function createLinkAction(
  profileId: string,
  input: LinkInput
): Promise<ActionResult<LinkItem>> {
  try {
    if (!UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid profile identifier." };
    }

    const { supabase } = await requireAdminUser();

    const title = input.title.trim();
    if (!title) {
      return { ok: false, error: "Link title is required." };
    }
    if (title.length > 100) {
      return { ok: false, error: "Link title must be 100 characters or fewer." };
    }

    const urlCheck = validateLinkUrl(input.url);
    if (!urlCheck.valid) {
      return { ok: false, error: urlCheck.error ?? "Invalid destination URL." };
    }

    const platform = VALID_PLATFORMS.has(input.platform)
      ? input.platform
      : "custom";

    // Determine next display_order
    const { data: existingLinks, error: fetchErr } = await supabase
      .from("links")
      .select("id, title, display_order")
      .eq("profile_id", profileId);

    if (fetchErr) {
      return { ok: false, error: fetchErr.message };
    }

    const duplicate = (existingLinks ?? []).some(
      (l) => l.title.trim().toLowerCase() === title.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        error: `A link named "${title}" already exists. Each link must have a unique name.`,
      };
    }

    const maxOrder = (existingLinks ?? []).reduce(
      (max, row) => Math.max(max, row.display_order),
      -1
    );

    const { data, error } = await supabase
      .from("links")
      .insert({
        profile_id: profileId,
        title,
        url: urlCheck.normalized,
        description: input.description.trim().slice(0, 160),
        platform,
        icon: platform,
        is_active: Boolean(input.enabled),
        display_order: maxOrder + 1,
        featured: Boolean(input.featured),
        custom_bg_color: input.customBgColor?.trim() || null,
        custom_text_color: input.customTextColor?.trim() || null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Failed to create link." };
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return {
      ok: true,
      data: {
        id: data.id,
        profileId: data.profile_id,
        title: data.title,
        url: data.url,
        platform: data.platform as PlatformType,
        icon: data.icon,
        description: data.description ?? "",
        enabled: data.is_active,
        order: data.display_order,
        featured: data.featured,
        customBgColor: data.custom_bg_color ?? undefined,
        customTextColor: data.custom_text_color ?? undefined,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function updateLinkAction(
  linkId: string,
  profileId: string,
  input: Partial<LinkInput>
): Promise<ActionResult<LinkItem>> {
  try {
    if (!UUID_REGEX.test(linkId) || !UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid link or profile identifier." };
    }

    const { supabase } = await requireAdminUser();

    const payload: Record<string, unknown> = {};

    if (input.title !== undefined) {
      const title = input.title.trim();
      if (!title) {
        return { ok: false, error: "Link title is required." };
      }

      const { data: siblings } = await supabase
        .from("links")
        .select("id, title")
        .eq("profile_id", profileId);

      const duplicate = (siblings ?? []).some(
        (l) =>
          l.id !== linkId && l.title.trim().toLowerCase() === title.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `A link named "${title}" already exists. Each link must have a unique name.`,
        };
      }

      payload.title = title;
    }

    if (input.url !== undefined) {
      const urlCheck = validateLinkUrl(input.url);
      if (!urlCheck.valid) {
        return { ok: false, error: urlCheck.error ?? "Invalid destination URL." };
      }
      payload.url = urlCheck.normalized;
    }

    if (input.platform !== undefined) {
      const platform = VALID_PLATFORMS.has(input.platform)
        ? input.platform
        : "custom";
      payload.platform = platform;
      payload.icon = platform;
    }

    if (input.description !== undefined) {
      payload.description = input.description.trim().slice(0, 160);
    }
    if (input.enabled !== undefined) {
      payload.is_active = Boolean(input.enabled);
    }
    if (input.featured !== undefined) {
      payload.featured = Boolean(input.featured);
    }
    if ("customBgColor" in input) {
      payload.custom_bg_color = input.customBgColor?.trim() || null;
    }
    if ("customTextColor" in input) {
      payload.custom_text_color = input.customTextColor?.trim() || null;
    }

    const { data, error } = await supabase
      .from("links")
      .update(payload)
      .eq("id", linkId)
      .eq("profile_id", profileId)
      .select("*")
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message ?? "Failed to update link." };
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return {
      ok: true,
      data: {
        id: data.id,
        profileId: data.profile_id,
        title: data.title,
        url: data.url,
        platform: data.platform as PlatformType,
        icon: data.icon,
        description: data.description ?? "",
        enabled: data.is_active,
        order: data.display_order,
        featured: data.featured,
        customBgColor: data.custom_bg_color ?? undefined,
        customTextColor: data.custom_text_color ?? undefined,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
    };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function toggleLinkAction(
  linkId: string,
  profileId: string,
  isActive: boolean
): Promise<ActionResult> {
  try {
    if (!UUID_REGEX.test(linkId) || !UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid identifier." };
    }

    const { supabase } = await requireAdminUser();
    const { error } = await supabase
      .from("links")
      .update({ is_active: Boolean(isActive) })
      .eq("id", linkId)
      .eq("profile_id", profileId);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function deleteLinkAction(
  linkId: string,
  profileId: string
): Promise<ActionResult> {
  try {
    if (!UUID_REGEX.test(linkId) || !UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid identifier." };
    }

    const { supabase } = await requireAdminUser();
    const { error } = await supabase
      .from("links")
      .delete()
      .eq("id", linkId)
      .eq("profile_id", profileId);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function reorderLinksAction(
  profileId: string,
  orderedIds: string[]
): Promise<ActionResult> {
  try {
    if (!UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid profile identifier." };
    }
    if (orderedIds.some((id) => !UUID_REGEX.test(id))) {
      return { ok: false, error: "Invalid link ID in reorder list." };
    }

    const { supabase } = await requireAdminUser();

    const updates = orderedIds.map((id, idx) =>
      supabase
        .from("links")
        .update({ display_order: idx })
        .eq("id", id)
        .eq("profile_id", profileId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      return { ok: false, error: failed.error.message };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function updateAppearanceAction(
  profileId: string,
  settings: AppearanceSettings
): Promise<ActionResult> {
  try {
    if (!UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid profile identifier." };
    }

    const { supabase } = await requireAdminUser();

    if (settings.backgroundImage && !isSafeImageSource(settings.backgroundImage)) {
      return { ok: false, error: "Invalid background image URL." };
    }

    const { error } = await supabase
      .from("appearance")
      .upsert(
        {
          profile_id: profileId,
          theme: settings.themeId,
          background_type: settings.backgroundType,
          background_color: settings.backgroundColor,
          background_gradient: settings.backgroundGradient,
          background_image: settings.backgroundImage,
          background_overlay_opacity: Math.min(
            0.95,
            Math.max(0, Number(settings.backgroundOverlayOpacity) || 0)
          ),
          button_color: settings.buttonBgColor,
          button_text_color: settings.buttonTextColor,
          button_border_color: settings.buttonBorderColor,
          text_color: settings.textColor,
          muted_text_color: settings.mutedTextColor,
          accent_color: settings.accentColor,
          card_bg_color: settings.cardBgColor,
          button_style: settings.buttonRadius,
          button_radius: settings.buttonRadius,
          button_shadow: settings.buttonShadow,
          font_style: settings.fontStyle,
          profile_shape: settings.profileShape,
          animation_style: settings.animationStyle,
        },
        { onConflict: "profile_id" }
      );

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function resetAnalyticsAction(
  profileId: string
): Promise<ActionResult> {
  try {
    if (!UUID_REGEX.test(profileId)) {
      return { ok: false, error: "Invalid profile identifier." };
    }

    const { supabase } = await requireAdminUser();
    const { data: linkRows, error: linkErr } = await supabase
      .from("links")
      .select("id")
      .eq("profile_id", profileId);

    if (linkErr) {
      return { ok: false, error: linkErr.message };
    }

    const ids = (linkRows ?? []).map((r) => r.id);
    if (ids.length > 0) {
      const { error: delErr } = await supabase
        .from("link_clicks")
        .delete()
        .in("link_id", ids);

      if (delErr) {
        return { ok: false, error: delErr.message };
      }
    }

    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return handleAuthOrError(err);
  }
}

export async function logoutAction() {
  const { supabase } = await requireAdminUser().catch(async () => {
    const { createClient } = await import("@/utils/supabase/server");
    return { supabase: await createClient() };
  });
  await supabase.auth.signOut();
  redirect("/admin/login");
}
