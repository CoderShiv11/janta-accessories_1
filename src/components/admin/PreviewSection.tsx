"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ExternalLink, Monitor, Smartphone } from "lucide-react";
import { AppearanceSettings, LinkItem, ShopProfile } from "@/types";
import { PublicLandingView } from "@/components/public/PublicLandingView";

interface PreviewSectionProps {
  profile: ShopProfile;
  links: LinkItem[];
  appearance: AppearanceSettings;
}

export function PreviewSection({
  profile,
  links,
  appearance,
}: PreviewSectionProps) {
  const [viewport, setViewport] = useState<"mobile" | "desktop">("mobile");

  const publicPath = profile.username ? `/${profile.username}` : "/";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Interactive Public Page Preview
          </h2>
          <p className="text-xs text-slate-500">
            This renders the exact public landing page design with your current
            shop configuration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewport === "mobile"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewport === "desktop"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Desktop</span>
            </button>
          </div>

          <Link
            href={publicPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <span>Open Public Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="flex justify-center">
        {viewport === "mobile" ? (
          <div className="w-full max-w-[390px] rounded-[2.75rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
            <div className="mx-auto my-2 h-1.5 w-20 rounded-full bg-slate-700" />
            <div className="h-[700px] w-full overflow-y-auto overflow-x-hidden rounded-[2.1rem]">
              <PublicLandingView
                profile={profile}
                links={links}
                appearance={appearance}
                isPreview
              />
            </div>
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-2xl border border-slate-300 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-rose-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <div className="mx-auto rounded-md bg-white px-4 py-1 text-xs text-slate-500 border border-slate-200">
                otosolutions.in{publicPath}
              </div>
            </div>
            <div className="max-h-[760px] overflow-y-auto">
              <PublicLandingView
                profile={profile}
                links={links}
                appearance={appearance}
                isPreview
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
