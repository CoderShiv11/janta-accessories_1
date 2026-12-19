"use client";

import React from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Clock,
  Instagram,
  MapPin,
  Phone,
} from "lucide-react";
import {
  AppearanceSettings,
  LinkItem,
  ShopProfile,
} from "@/types";
import { PlatformIcon, getPlatformMeta } from "@/lib/platforms";
import {
  getButtonRadiusClass,
  getFontFamilyClass,
} from "@/lib/themes";
import {
  getSafeExternalHref,
  isHttpProtocol,
  isSafeImageSource,
  validateLinkUrl,
} from "@/lib/url";
import { PLATFORM_BRANDING } from "@/lib/branding";
import { SafeImage } from "@/components/ui/SafeImage";

interface PublicLandingViewProps {
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
  onLinkClick?: (linkId: string) => void;
  isPreview?: boolean;
}

export function PublicLandingView({
  profile,
  links,
  appearance,
  onLinkClick,
  isPreview = false,
}: PublicLandingViewProps) {
  const activeLinks = links
    .filter((link) => link.enabled && validateLinkUrl(link.url).valid)
    .sort((a, b) => a.order - b.order);

  const fontClass = getFontFamilyClass(appearance.fontStyle);
  const radiusClass = getButtonRadiusClass(appearance.buttonRadius);

  const containerBg = appearance.backgroundColor || "#FAFAFA";
  const textColor = appearance.textColor || "#18181B";
  const mutedColor = appearance.mutedTextColor || "#71717A";
  const accentColor = appearance.accentColor || "#09090B";

  const hasCoverBanner =
    Boolean(profile.showCoverImage) && isSafeImageSource(profile.coverImage);

  return (
    <div
      className={`relative w-full ${
        isPreview
          ? "min-h-full p-2.5 sm:p-3 bg-slate-100"
          : "min-h-screen py-6 px-3 sm:py-10 sm:px-4 bg-slate-100"
      } ${fontClass} antialiased flex flex-col items-center justify-center selection:bg-slate-200`}
    >
      {/* Framed Shop Card */}
      <div
        className={`w-full max-w-md mx-auto flex flex-col overflow-hidden border border-slate-200/90 shadow-xl shadow-slate-900/5 ${
          isPreview ? "rounded-2xl min-h-full" : "rounded-3xl"
        }`}
        style={{
          backgroundColor: containerBg,
          color: textColor,
        }}
      >
        {/* Auto-Sizing Cover Banner (flush to top of frame) */}
        {hasCoverBanner && (
          <div className="w-full aspect-[3/1] sm:aspect-[16/5] overflow-hidden bg-slate-100 border-b border-slate-200/70">
            <SafeImage
              src={profile.coverImage}
              alt={`${profile.shopName || "Shop"} banner`}
              className="h-full w-full object-cover object-center"
              fallbackText={profile.shopName || "SH"}
            />
          </div>
        )}

        {/* Inner Frame Body */}
        <div
          className={`px-5 sm:px-7 ${
            hasCoverBanner ? "pb-7 pt-0" : "py-8 sm:py-9"
          } flex flex-col items-center flex-1`}
        >
          {/* Profile / Store Header Section */}
          <header className="w-full flex flex-col items-center text-center space-y-4 mb-8">
            {/* Avatar / Store Logo */}
            <div className={`relative ${hasCoverBanner ? "-mt-12 sm:-mt-14" : ""}`}>
              <div
                className={`h-24 w-24 sm:h-28 sm:w-28 overflow-hidden bg-slate-100 shadow-md ${
                  hasCoverBanner
                    ? "ring-4 ring-white border border-slate-200/80"
                    : "border border-slate-200/80 shadow-sm"
                } ${
                  appearance.profileShape === "circle"
                    ? "rounded-full"
                    : appearance.profileShape === "square"
                    ? "rounded-md"
                    : "rounded-2xl"
                }`}
              >
                <SafeImage
                  src={
                    profile.profileImage || PLATFORM_BRANDING.defaultShopImagePath
                  }
                  alt={profile.shopName || "Shop"}
                  className="h-full w-full object-cover"
                  fallbackText={profile.shopName || "SH"}
                />
              </div>
            </div>

          {/* Business Info */}
          <div className="space-y-1.5 max-w-xs sm:max-w-sm">
            <div className="flex items-center justify-center gap-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {profile.shopName || "Untitled Shop"}
              </h1>
              {profile.verifiedBadge && (
                <BadgeCheck
                  className="h-5 w-5 shrink-0"
                  style={{ color: accentColor }}
                  aria-label="Verified Store"
                />
              )}
            </div>

            {profile.tagline?.trim() && (
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                {profile.tagline}
              </p>
            )}

            {profile.category?.trim() && (
              <div className="pt-1">
                <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase text-slate-600 bg-slate-100 border border-slate-200/60 rounded">
                  {profile.category}
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          {profile.description?.trim() && (
            <p
              className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xs sm:max-w-sm"
              style={{ color: mutedColor }}
            >
              {profile.description}
            </p>
          )}

          {/* Location & Quick Contact Pills */}
          <div className="w-full pt-2 flex flex-col items-center space-y-2 text-xs text-slate-600">
            {profile.address?.trim() && (
              <div className="flex items-start justify-center gap-1.5 max-w-xs text-center leading-snug">
                <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>{profile.address}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {profile.phone?.trim() && (
                <a
                  href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300 transition-colors"
                >
                  <Phone className="h-3 w-3 text-slate-500" />
                  <span>{profile.phone}</span>
                </a>
              )}

              {profile.instagramUsername?.trim() && (
                <a
                  href={`https://instagram.com/${profile.instagramUsername.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300 transition-colors"
                >
                  <Instagram className="h-3 w-3 text-slate-500" />
                  <span>@{profile.instagramUsername.replace(/^@/, "")}</span>
                </a>
              )}

              {profile.businessHours?.trim() && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200/60 text-slate-600">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>{profile.businessHours}</span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Links Navigation */}
        <main className="w-full space-y-2.5 flex-1">
          {activeLinks.length === 0 ? (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-lg text-xs text-slate-500">
              No active store links available at the moment.
            </div>
          ) : (
            activeLinks.map((link) => {
              const meta = getPlatformMeta(link.platform);
              const safeHref = getSafeExternalHref(link.url);
              const external = isHttpProtocol(safeHref);

              return (
                <a
                  key={link.id}
                  href={safeHref}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  onClick={() => onLinkClick?.(link.id)}
                  className={`group flex items-center justify-between p-3.5 bg-white border border-slate-200/90 text-slate-900 transition-all duration-150 hover:border-slate-400 hover:bg-slate-50/50 ${radiusClass}`}
                  style={{
                    backgroundColor: link.customBgColor || undefined,
                    color: link.customTextColor || undefined,
                  }}
                >
                  {/* Left: Icon & Text */}
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-100"
                      style={{
                        backgroundColor: meta.brandBg,
                        color: meta.brandColor,
                      }}
                    >
                      <PlatformIcon platform={link.platform} className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm tracking-tight truncate">
                          {link.title}
                        </span>
                        {link.featured && (
                          <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-slate-900 text-white rounded">
                            Popular
                          </span>
                        )}
                      </div>
                      {link.description?.trim() && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {link.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Subtle Action Arrow */}
                  <ArrowUpRight className="h-4 w-4 text-slate-400 shrink-0 group-hover:text-slate-700 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
              );
            })
          )}
        </main>

          {/* Shop & Platform Attribution Footer */}
          <footer className="w-full mt-10 pt-5 border-t border-slate-200/60 flex flex-col items-center space-y-1.5 text-center">
            <p className="text-xs font-medium text-slate-500">
              © {new Date().getFullYear()} {profile.shopName || "Shop"}. All rights reserved.
            </p>
            <a
              href={PLATFORM_BRANDING.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-slate-400 hover:text-slate-700 transition-colors"
            >
              Powered by {PLATFORM_BRANDING.name} · {PLATFORM_BRANDING.identity}
            </a>
          </footer>
        </div>
      </div>
    </div>
  );
}
