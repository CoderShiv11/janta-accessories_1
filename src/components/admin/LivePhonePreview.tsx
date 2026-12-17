"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Smartphone } from "lucide-react";
import { AppearanceSettings, LinkItem, ShopProfile } from "@/types";
import { PublicLandingView } from "@/components/public/PublicLandingView";

interface LivePhonePreviewProps {
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
  onTrackClick?: (linkId: string) => void;
}

export function LivePhonePreview({
  profile,
  links,
  appearance,
  onTrackClick,
}: LivePhonePreviewProps) {
  const publicPath = profile.username ? `/${profile.username}` : "/";

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 flex w-full max-w-[360px] items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
          <span>Live Public Preview</span>
        </div>
        <Link
          href={publicPath}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <span>Open {publicPath}</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Phone Bezel */}
      <div className="relative w-full max-w-[360px] rounded-[2.5rem] border-[8px] border-slate-900 bg-slate-900 shadow-2xl">
        {/* Top Speaker Notch */}
        <div className="mx-auto my-1.5 h-1.5 w-16 rounded-full bg-slate-700" />

        {/* Screen */}
        <div className="h-[620px] w-full overflow-y-auto overflow-x-hidden rounded-[2rem] bg-slate-950">
          <PublicLandingView
            profile={profile}
            links={links}
            appearance={appearance}
            onLinkClick={onTrackClick}
            isPreview
          />
        </div>
      </div>
    </div>
  );
}
