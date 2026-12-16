"use client";

import React, { useCallback } from "react";
import { AppearanceSettings, LinkItem, ShopProfile } from "@/types";
import { PublicLandingView } from "./PublicLandingView";

interface PublicPageClientProps {
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
}

export function PublicPageClient({
  profile,
  links,
  appearance,
}: PublicPageClientProps) {
  const handleLinkClick = useCallback((linkId: string) => {
    try {
      void fetch("/api/clicks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkId }),
        keepalive: true,
      });
    } catch {
      // Never block external link navigation if tracking request fails
    }
  }, []);

  return (
    <PublicLandingView
      profile={profile}
      links={links}
      appearance={appearance}
      onLinkClick={handleLinkClick}
    />
  );
}
